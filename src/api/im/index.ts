import { Alova } from '@/utils/http/alova/index';

/**
 * Ace IM（旧页 templates/ace/modules/websocket/im.html + assets/js/im/im-chat.js）的数据接口。
 * <p>
 * 后端就是旧站原有的 {@code ImRestController} / {@code ImFriendRestController}
 * （前缀 /rest/ace/im），没有另写一套，所以这里只做类型声明与调用封装。
 * sa-token 的登录态由 alova 统一塞 {@code satoken} 请求头，和旧页 cookie 等价。
 */
export interface ImOnlineUser {
  userId: string;
  userAccount: string;
  userName: string;
  connectedAt: number;
  online?: boolean;
}

export interface ImChatMessage {
  msgId: number;
  conversationId?: string;
  from: string;
  fromName: string;
  to: string;
  content: string;
  time: number;
  read?: boolean;
}

export interface ImConversation {
  peerId: string;
  peerName: string;
  peerAccount: string;
  lastContent: string;
  lastFromMe: boolean;
  lastTime: number;
  unread: number;
  online: boolean;
}

export interface ImFriend {
  friendId: string;
  userName: string;
  userAccount: string;
  aliasName: string;
  remark?: string;
  online: boolean;
  unread: number;
}

export interface ImFriendRequest {
  id: number;
  fromId: string;
  fromName: string;
  fromAccount: string;
  toId: string;
  message: string;
  status: string;
  time: number;
  direction: string;
}

export interface ImFriendRequests {
  incoming: ImFriendRequest[];
  outgoing: ImFriendRequest[];
}

export interface ImUnreadSummary {
  total: number;
  conversations: Record<string, number>;
}

const BASE = '/rest/ace/im';

/** 在线用户（页面首屏渲染用；后续变化由 WebSocket 推送） */
export function getOnlineUsers() {
  return Alova.Get<ImOnlineUser[]>(`${BASE}/online-users`, { cacheFor: 0 });
}

/** 最近会话，按最后一条消息时间倒序 */
export function getConversations(limit = 30) {
  return Alova.Get<ImConversation[]>(`${BASE}/conversations`, {
    params: { limit },
    cacheFor: 0,
  });
}

/** 某个会话的历史消息（按时间正序） */
export function getMessages(peer: string, limit = 50) {
  return Alova.Get<ImChatMessage[]>(`${BASE}/messages`, {
    params: { peer, limit },
    cacheFor: 0,
  });
}

/** 标记某个会话已读，返回最新未读汇总 */
export function markConversationRead(peer: string) {
  return Alova.Post<ImUnreadSummary>(
    `${BASE}/messages/read`,
    { peer },
    { meta: { showError: false } }
  );
}

/** 清空某个会话（双方一起删） */
export function clearConversation(peer: string) {
  // DELETE 的 query 必须自己拼在 URL 上：alova 的 config.params 在 DELETE 上不会拼进查询串，
  // 后端 @RequestParam peer 会直接 400（旧页 im-chat.js 也是把 peer 拼在 URL 里的）。
  return Alova.Delete<number>(`${BASE}/messages?peer=${encodeURIComponent(peer)}`, {
    meta: { showError: false },
  });
}

export function getFriends() {
  return Alova.Get<ImFriend[]>(`${BASE}/friends`, { cacheFor: 0 });
}

export function getFriendRequests() {
  return Alova.Get<ImFriendRequests>(`${BASE}/friend/requests`, { cacheFor: 0 });
}

export function sendFriendRequest(toId: string, message = '') {
  return Alova.Post<ImFriendRequest>(
    `${BASE}/friend/requests`,
    { toId, message },
    { meta: { showError: false } }
  );
}

export function handleFriendRequest(requestId: number, agree: boolean) {
  return Alova.Post<string>(
    `${BASE}/friend/requests/${requestId}/${agree ? 'agree' : 'reject'}`,
    {},
    { meta: { showError: false } }
  );
}

export function removeFriend(friendId: string) {
  return Alova.Delete<number>(`${BASE}/friends/${encodeURIComponent(friendId)}`, {
    meta: { showError: false },
  });
}

export function updateFriendAlias(friendId: string, aliasName: string) {
  return Alova.Post<string>(
    `${BASE}/friends/${encodeURIComponent(friendId)}/alias`,
    { aliasName },
    { meta: { showError: false } }
  );
}
