import { Alova } from '@/utils/http/alova/index';
import { getAuthToken } from '@/utils/authToken';

/**
 * Web Recorder（旧 ace/modules/rrweb/*）数据接口。
 * 列表接口是本次迁移新增的（旧站由 Thymeleaf 服务端渲染），
 * 开关 / 删除 / 回放沿用原有 RRWebRestController。
 */
export interface SurveillanceUser {
  userId: number;
  userAccount: string;
  username: string;
  record: boolean;
}

export interface PlaybackEvent {
  uuid: string;
  userAccount: string;
  userName: string;
  recorder: string;
  createdDate: string;
}

/** 被记录者：所有用户的 record 开关状态 */
export function getSurveillanceUsers() {
  return Alova.Get<SurveillanceUser[]>('/rest/rrweb/surveillance/list', { cacheFor: 0 });
}

/** 回放列表：ADMIN 看全部，普通用户只看自己的 */
export function getPlaybackEvents() {
  return Alova.Get<PlaybackEvent[]>('/rest/rrweb/playback/list', { cacheFor: 0 });
}

/** 当前登录用户是否被管理员设置为自动录影（旧站 ${currentUser.record}） */
export function getMyRecordStatus() {
  return Alova.Get<boolean>('/rest/rrweb/record/status', { cacheFor: 0 });
}

/** 切换某个用户是否开启录屏，返回切换后的状态 */
export function toggleUserRecord(userId: number) {
  return Alova.Get<boolean>('/rest/rrweb/updateIsRecord', { params: { userId }, cacheFor: 0 });
}

/** 删除一段回放 */
export function deletePlayback(uuid: string) {
  return Alova.Get<boolean>(`/rest/rrweb/delete/${uuid}`, { cacheFor: 0 });
}

export interface PlaybackChunk {
  eventId: number;
  serial: number;
}

/** 回放事件流：先取分片清单，再并发拉分片后按顺序拼接，避免逐行 LOB 串行等待 */
export async function fetchPlaybackEvents(
  userAccount: string,
  uuid: string,
  signal?: AbortSignal
): Promise<any[]> {
  const chunks = await Alova.Get<PlaybackChunk[]>(`/rest/rrweb/chunks/${userAccount}/${uuid}`, { cacheFor: 0 });
  if (!chunks || chunks.length === 0) return [];

  const token = getAuthToken();
  const results: any[][] = new Array(chunks.length);
  let cursor = 0;
  const worker = async () => {
    while (cursor < chunks.length) {
      const index = cursor++;
      // 分片请求原来只带 cookie，登录态只走 satoken header 时会 401；这里与 Alova 保持一致。
      const timeout = AbortSignal.timeout(60 * 1000);
      const chunkSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
      const response = await fetch(`/rest/rrweb/chunk/${userAccount}/${uuid}/${chunks[index].serial}`, {
        credentials: 'same-origin',
        headers: token ? { satoken: token } : undefined,
        signal: chunkSignal,
      });
      if (!response.ok) throw new Error(`chunk -> HTTP ${response.status}`);
      results[index] = await response.json();
    }
  };
  const concurrency = Math.min(6, chunks.length);
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return results.flat();
}

