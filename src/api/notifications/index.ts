/**
 * Notifications 两个演示页的数据接口，直接沿用旧站后端：
 * <ul>
 *   <li>{@code NotificationRestController} —— /rest/notification/polling.html，返回纯文本</li>
 *   <li>{@code SseEmitterRestController} —— /rest/SseEmitter/*，SseEmitter 事件流</li>
 * </ul>
 * 旧页用 jQuery.ajax / EventSource 调同源地址，这里同样用原生 fetch + EventSource，
 * 避免 alova 的 JSON 拦截器把 text/plain 和 SSE 流拆坏。
 */

const NOTIFICATION_BASE = '/rest/notification';
const SSE_BASE = '/rest/SseEmitter';

/** 旧页 $.ajax 拿到的是 text/plain 字符串，@Async 方法随机 sleep 1~8 秒后才返回 */
export async function fetchPollingMessage(signal?: AbortSignal): Promise<string> {
  const response = await fetch(`${NOTIFICATION_BASE}/polling.html`, {
    method: 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'text/plain' },
    signal,
  });
  if (!response.ok) throw new Error(`polling -> HTTP ${response.status}`);
  return (await response.text()).trim();
}

/** 连上 SSE 前先取该用户未接收的历史消息；取完服务端会删除（旧页行为） */
export async function fetchSseHistory(userId: string): Promise<string[]> {
  const response = await fetch(`${SSE_BASE}/serverSentMessage/${encodeURIComponent(userId)}`, {
    method: 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`serverSentMessage -> HTTP ${response.status}`);
  const payload = await response.json();
  const list = Array.isArray(payload?.data) ? payload.data : [];
  return list.map((item: { message?: string }) => String(item?.message ?? '')).filter(Boolean);
}

/** EventSource 建立连接的地址（同源，走 vite 的 /rest 代理到 8088） */
export function sseConnectUrl(userId: string): string {
  return `${SSE_BASE}/connect/${encodeURIComponent(userId)}`;
}

/** 关闭服务端保存的 SseEmitter（旧页 closeSse() 里的那次 XHR） */
export async function closeSseConnection(userId: string): Promise<void> {
  await fetch(`${SSE_BASE}/close/${encodeURIComponent(userId)}`, {
    method: 'GET',
    credentials: 'same-origin',
    keepalive: true,
  });
}
