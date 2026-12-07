import { ref } from 'vue';
import { record } from 'rrweb';
import { getAuthToken } from '@/utils/authToken';

const MAX_CHUNK_BYTES = 1024 * 1024;
const CHUNK_INTERVAL = 30 * 1000;
/** 失败重试期间允许积压的最大事件量，超过后停止录制并提示，避免把浏览器内存吃满 */
const MAX_PENDING_BYTES = 8 * 1024 * 1024;
const SAVE_TIMEOUT = 60 * 1000;

interface StartOptions {
  /** 系统自动录影（Surveillance 里 record=true），不显示手动录影弹窗 */
  auto?: boolean;
  /** 写入 Playback List 的“记录人”；自动录影为 system，手动录影为当前账号 */
  recorder?: string;
}

interface RecorderSession {
  uuid: string;
  serial: number;
  events: any[];
  pendingBytes: number;
  saving: boolean;
  flushAgain: boolean;
  stopped: boolean;
  auto: boolean;
  recorder: string;
  stopFn?: () => void;
  timer: ReturnType<typeof setInterval> | null;
  retryTimer: ReturnType<typeof setTimeout> | null;
  retryDelay: number;
  failures: number;
}

const recording = ref(false);
const autoRecording = ref(false);
const error = ref('');
const encoder = new TextEncoder();

/**
 * 录制会话放到模块级单例：侧栏、抽屉、自动录影如果各自 new 一个 hook，
 * 会出现多个 rrweb.record 同时跑、按钮状态互相看不到的问题。
 */
let session: RecorderSession | null = null;
let beforeUnloadBound = false;

function byteLength(events: any[]): number {
  let bytes = 0;
  for (const event of events) {
    bytes += encoder.encode(JSON.stringify(event)).length + 1;
  }
  return bytes;
}

function beforeUnload(event: BeforeUnloadEvent) {
  if (!recording.value) return;
  event.preventDefault();
  event.returnValue = '';
}

function bindBeforeUnload() {
  if (beforeUnloadBound) return;
  window.addEventListener('beforeunload', beforeUnload);
  beforeUnloadBound = true;
}

function scheduleRetry(target: RecorderSession) {
  if (target.retryTimer) return;

  if (target.pendingBytes > MAX_PENDING_BYTES) {
    error.value = '录影缓存超过 8MB，已停止录制，请检查网络后重试';
    if (!target.stopped) {
      target.stopped = true;
      target.stopFn?.();
      target.stopFn = undefined;
      if (target.timer) {
        clearInterval(target.timer);
        target.timer = null;
      }
      if (session === target) {
        session = null;
        recording.value = false;
        autoRecording.value = false;
      }
    }
    // 已经放弃这段录影，不能再排重试，否则失败尾巴会无限重试
    return;
  }

  // 手动停止后只给尾巴有限次重试机会，避免用户已经停止、后台还在无限重试
  if (target.stopped && target.failures >= 3) {
    error.value = '录影保存失败，已停止重试';
    return;
  }

  const delay = target.retryDelay ? Math.min(target.retryDelay * 2, 30 * 1000) : 2 * 1000;
  target.retryDelay = delay;
  target.retryTimer = setTimeout(() => {
    target.retryTimer = null;
    void save(target);
  }, delay);
}

async function save(target: RecorderSession) {
  if (target.saving) {
    target.flushAgain = true;
    return;
  }
  if (target.events.length === 0) return;
  // 退避期间不要因为 emit 再次触发保存，等定时器到点统一重试
  if (target.retryTimer) return;

  const batch = target.events;
  target.events = [];
  target.pendingBytes = 0;
  target.saving = true;

  try {
    const form = new FormData();
    form.append('eventData', JSON.stringify(batch));
    form.append('uuid', target.uuid);
    form.append('serial', String(target.serial));
    form.append('recorder', target.recorder);

    const token = getAuthToken();
    const response = await fetch('/rest/rrweb/save.html', {
      method: 'POST',
      credentials: 'same-origin',
      // FormData 由浏览器自动带 multipart boundary；比 urlencoded 少一次百分号编码膨胀，
      // 避免 1MB 原始 JSON 编码后超过 Tomcat 的表单体积上限。
      headers: token ? { satoken: token } : undefined,
      body: form,
      signal: AbortSignal.timeout(SAVE_TIMEOUT),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const body = await response.json().catch(() => null);
    if (body && body.ok === false) {
      throw new Error(body.message || '录影分片保存失败');
    }
    target.serial += 1;
    target.failures = 0;
    target.retryDelay = 0;
    error.value = '';
  } catch (err) {
    // 保存失败把这一批放回队头，交给退避定时器重试
    target.events = batch.concat(target.events);
    target.pendingBytes += byteLength(batch);
    target.failures += 1;
    if (target.failures === 3) {
      error.value = '录影保存失败，正在自动重试…';
    }
    console.error('rrweb save failed', err);
    scheduleRetry(target);
  } finally {
    target.saving = false;
    if (!target.retryTimer) {
      if (target.flushAgain) {
        target.flushAgain = false;
        void save(target);
      } else if (!target.stopped && target.pendingBytes >= MAX_CHUNK_BYTES) {
        void save(target);
      }
    }
  }
}

function start(options: StartOptions = {}) {
  if (recording.value || session) return false;

  const target: RecorderSession = {
    uuid: Math.random().toString(36).slice(2, 10),
    serial: 1,
    events: [],
    pendingBytes: 0,
    saving: false,
    flushAgain: false,
    stopped: false,
    auto: Boolean(options.auto),
    recorder: options.recorder || 'system',
    timer: null,
    retryTimer: null,
    retryDelay: 0,
    failures: 0,
  };
  session = target;
  error.value = '';
  autoRecording.value = target.auto;
  recording.value = true;

  target.stopFn = record({
    emit(event) {
      if (target.stopped) return;
      target.events.push(event);
      target.pendingBytes += encoder.encode(JSON.stringify(event)).length + 1;
      if (target.pendingBytes >= MAX_CHUNK_BYTES) {
        void save(target);
      }
    },
  });
  target.timer = setInterval(() => void save(target), CHUNK_INTERVAL);
  bindBeforeUnload();
  return true;
}

function stop() {
  const target = session;
  if (!target) return;

  session = null;
  recording.value = false;
  autoRecording.value = false;
  target.stopped = true;
  target.stopFn?.();
  target.stopFn = undefined;
  if (target.timer) {
    clearInterval(target.timer);
    target.timer = null;
  }
  // 停止时把正在退避的尾巴立即再试一次
  if (target.retryTimer) {
    clearTimeout(target.retryTimer);
    target.retryTimer = null;
  }
  void save(target);
}

/** 布局卸载/退出登录时调用：停止录制并移除 beforeunload 监听 */
function dispose() {
  stop();
  if (beforeUnloadBound) {
    window.removeEventListener('beforeunload', beforeUnload);
    beforeUnloadBound = false;
  }
}

export function useRrwebRecorder() {
  return { recording, autoRecording, error, start, stop, dispose };
}
