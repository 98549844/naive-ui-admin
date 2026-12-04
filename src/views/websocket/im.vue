<template>
  <div class="im-page">
    <div class="page-header">
      <h1>
        <a href="javascript:void(0)">Ace即时通讯</a>
        <small>
          <i class="ace-fa">&#xf105;</i>
          <span class="im-unread-total" :class="{ 'im-hidden': unreadTotal <= 0 }">
            <i class="bi bi-chat-dots-fill"></i>
            <span>{{ unreadTotal }}</span>
          </span>
          <span class="im-conn" :class="connClass">
            <i class="bi bi-circle-fill im-conn-dot"></i>
            <span>{{ connText }}</span>
          </span>
        </small>
      </h1>
    </div>

    <div ref="appRef" class="im-app" :style="{ height: appHeight + 'px' }">
      <!-- ============ 左侧: 在线用户 + 好友列表 ============ -->
      <aside class="im-side">
        <div class="im-side-head">
          <div class="im-search">
            <i class="bi bi-search"></i>
            <input v-model="state.keyword" type="text" placeholder="搜索用户" autocomplete="off" />
          </div>
          <button type="button" class="im-icon-btn" title="刷新在线用户" @click="refresh">
            <i class="bi bi-arrow-clockwise"></i>
          </button>
        </div>

        <div class="im-side-body">
          <!-- 在线用户 -->
          <section class="im-group" :class="groupClass('online', onlineUsers.length)">
            <header class="im-group-head" @click="toggleGroup('online', onlineUsers.length)">
              <span class="im-group-title">
                <i class="bi bi-broadcast"></i> 在线用户
              </span>
              <span class="im-group-tail">
                <span class="im-badge">{{ onlineUsers.length }}</span>
                <i class="bi bi-chevron-down im-group-caret"></i>
              </span>
            </header>
            <ul v-show="!isCollapsed('online', onlineUsers.length)" class="im-list">
              <li v-for="user in onlineUsers" :key="user.userId">
                <div
                  class="im-item"
                  :class="{ 'im-item-active': isActive(user.userId) }"
                  @click="selectPeer(user.userId)"
                >
                  <span class="im-item-avatar">
                    <span class="im-avatar">{{ initial(user) }}</span>
                    <i class="bi bi-circle-fill im-item-dot"></i>
                  </span>
                  <div class="im-item-body">
                    <div
                      v-if="!isEditingAlias(user.userId, false)"
                      class="im-item-name"
                      :title="nameTitle(user)"
                      @dblclick.stop="beginAliasEdit(user.userId, false)"
                    >
                      {{ displayName(user) }}
                    </div>
                    <input
                      v-else
                      v-model="aliasValue"
                      class="im-alias-input"
                      type="text"
                      maxlength="32"
                      :placeholder="rawName(user) || '备注名'"
                      title="留空则显示对方原名"
                      @keydown.enter.prevent="commitAlias"
                      @keydown.esc.prevent="cancelAlias"
                      @blur="commitAlias"
                    />
                    <div class="im-item-sub">{{ lastMessagePreview(user.userId) }}</div>
                  </div>
                  <span v-if="unreadOf(user.userId) > 0" class="im-unread">
                    {{ unreadText(user.userId) }}
                  </span>
                  <button
                    v-if="!isFriend(user.userId)"
                    type="button"
                    class="im-icon-btn im-item-action"
                    title="加为好友"
                    @click.stop="requestFriend(user.userId)"
                  >
                    <i class="bi bi-person-plus-fill"></i>
                  </button>
                </div>
              </li>
            </ul>
            <div v-show="onlineUsers.length === 0" class="im-empty">当前没有其他在线用户</div>
            <button
              v-if="isCollapsed('online', onlineUsers.length) && onlineUsers.length > 0"
              type="button"
              class="im-group-more"
              @click="toggleGroup('online', onlineUsers.length)"
            >
              展开（共 {{ onlineUsers.length }} 个）
            </button>
          </section>

          <!-- 好友申请 -->
          <section class="im-group" :class="groupClass('request', requestEntries.length)">
            <header class="im-group-head" @click="toggleGroup('request', requestEntries.length)">
              <span class="im-group-title">
                <i class="bi bi-person-check-fill"></i> 好友申请
              </span>
              <span class="im-group-tail">
                <span class="im-badge">{{ requestEntries.length }}</span>
                <i class="bi bi-chevron-down im-group-caret"></i>
              </span>
            </header>
            <ul v-show="!isCollapsed('request', requestEntries.length)" class="im-list">
              <li v-for="entry in requestEntries" :key="entry.request.id">
                <div class="im-request">
                  <span class="im-avatar">{{ initial(entry.user) }}</span>
                  <div class="im-request-body">
                    <div class="im-request-name">
                      {{
                        entry.incoming
                          ? displayName(entry.user) + ' 请求加你为好友'
                          : '已申请 ' + displayName(entry.user) + ', 等待对方处理'
                      }}
                    </div>
                    <div v-if="entry.request.message" class="im-request-msg">
                      {{ entry.request.message }}
                    </div>
                  </div>
                  <div v-if="entry.incoming" class="im-request-actions">
                    <button
                      type="button"
                      class="im-request-btn im-request-ok"
                      @click.stop="answerFriendRequest(entry.request.id, true)"
                    >
                      同意
                    </button>
                    <button
                      type="button"
                      class="im-request-btn"
                      @click.stop="answerFriendRequest(entry.request.id, false)"
                    >
                      拒绝
                    </button>
                  </div>
                </div>
              </li>
            </ul>
            <div v-show="requestEntries.length === 0" class="im-empty">暂无好友申请</div>
            <button
              v-if="isCollapsed('request', requestEntries.length) && requestEntries.length > 0"
              type="button"
              class="im-group-more"
              @click="toggleGroup('request', requestEntries.length)"
            >
              展开（共 {{ requestEntries.length }} 个）
            </button>
          </section>

          <!-- 最近会话 -->
          <section class="im-group" :class="groupClass('recent', recentEntries.length)">
            <header class="im-group-head" @click="toggleGroup('recent', recentEntries.length)">
              <span class="im-group-title">
                <i class="bi bi-chat-square-text-fill"></i> 最近会话
              </span>
              <span class="im-group-tail">
                <span class="im-badge">{{ recentEntries.length }}</span>
                <i class="bi bi-chevron-down im-group-caret"></i>
              </span>
            </header>
            <ul v-show="!isCollapsed('recent', recentEntries.length)" class="im-list">
              <li v-for="entry in recentEntries" :key="entry.item.peerId">
                <div
                  class="im-item"
                  :class="{ 'im-item-active': isActive(entry.user.userId) }"
                  @click="selectPeer(entry.user.userId)"
                >
                  <span class="im-item-avatar">
                    <span class="im-avatar">{{ initial(entry.user) }}</span>
                    <i
                      class="bi bi-circle-fill im-item-dot"
                      :class="{ 'im-dot-offline': !entry.item.online }"
                    ></i>
                  </span>
                  <div class="im-item-body">
                    <div class="im-item-name" :title="nameTitle(entry.user)">
                      {{ displayName(entry.user) }}
                    </div>
                    <div class="im-item-sub">
                      {{ (entry.item.lastFromMe ? '我: ' : '') + (entry.item.lastContent || '') }}
                    </div>
                  </div>
                  <span v-if="entry.item.unread > 0" class="im-unread">
                    {{ entry.item.unread > 99 ? '99+' : entry.item.unread }}
                  </span>
                  <span class="im-item-time">{{ formatChatTime(entry.item.lastTime) }}</span>
                </div>
              </li>
            </ul>
            <div v-show="recentEntries.length === 0" class="im-empty">还没有聊天记录</div>
            <button
              v-if="isCollapsed('recent', recentEntries.length) && recentEntries.length > 0"
              type="button"
              class="im-group-more"
              @click="toggleGroup('recent', recentEntries.length)"
            >
              展开（共 {{ recentEntries.length }} 个）
            </button>
          </section>

          <!-- 好友 -->
          <section class="im-group" :class="groupClass('friend', friendUsers.length)">
            <header class="im-group-head" @click="toggleGroup('friend', friendUsers.length)">
              <span class="im-group-title">
                <i class="bi bi-people-fill"></i> 好友
              </span>
              <span class="im-group-tail">
                <span class="im-badge">{{ friendUsers.length }}</span>
                <i class="bi bi-chevron-down im-group-caret"></i>
              </span>
            </header>
            <ul v-show="!isCollapsed('friend', friendUsers.length)" class="im-list">
              <li v-for="user in friendUsers" :key="user.userId">
                <div
                  class="im-item"
                  :class="{ 'im-item-active': isActive(user.userId) }"
                  @click="selectPeer(user.userId)"
                >
                  <span class="im-item-avatar">
                    <span class="im-avatar">{{ initial(user) }}</span>
                  </span>
                  <div class="im-item-body">
                    <div
                      v-if="!isEditingAlias(user.userId, false)"
                      class="im-item-name"
                      :title="nameTitle(user)"
                      @dblclick.stop="beginAliasEdit(user.userId, false)"
                    >
                      {{ displayName(user) }}
                    </div>
                    <input
                      v-else
                      v-model="aliasValue"
                      class="im-alias-input"
                      type="text"
                      maxlength="32"
                      :placeholder="rawName(user) || '备注名'"
                      title="留空则显示对方原名"
                      @keydown.enter.prevent="commitAlias"
                      @keydown.esc.prevent="cancelAlias"
                      @blur="commitAlias"
                    />
                    <div class="im-item-sub">{{ lastMessagePreview(user.userId) }}</div>
                  </div>
                  <span v-if="unreadOf(user.userId) > 0" class="im-unread">
                    {{ unreadText(user.userId) }}
                  </span>
                  <button
                    type="button"
                    class="im-icon-btn im-item-action"
                    title="改我给他起的名字"
                    @click.stop="beginAliasEdit(user.userId, false)"
                  >
                    <i class="bi bi-pencil-fill"></i>
                  </button>
                  <button
                    type="button"
                    class="im-icon-btn im-item-action"
                    title="移除好友"
                    @click.stop="doRemoveFriend(user.userId)"
                  >
                    <i class="bi bi-x-lg"></i>
                  </button>
                </div>
              </li>
            </ul>
            <div v-show="friendUsers.length === 0" class="im-empty">
              还没有好友, 点上面的「在线用户」加一个吧
            </div>
            <button
              v-if="isCollapsed('friend', friendUsers.length) && friendUsers.length > 0"
              type="button"
              class="im-group-more"
              @click="toggleGroup('friend', friendUsers.length)"
            >
              展开（共 {{ friendUsers.length }} 个）
            </button>
          </section>
        </div>

        <div class="im-side-foot">
          <button type="button" class="im-btn im-btn-block" @click="addFriendHint">
            <i class="bi bi-person-plus-fill"></i> 添加好友
          </button>
        </div>
      </aside>

      <!-- ============ 右侧: 聊天区 ============ -->
      <section class="im-main">
        <header class="im-chat-head">
          <div class="im-chat-title">
            <span class="im-avatar im-avatar-lg">{{ state.peer ? initial(state.peer) : '?' }}</span>
            <div class="im-chat-meta">
              <div
                v-if="!isEditingAlias(state.peer?.userId || '', true)"
                class="im-peer-name"
                :title="state.peer ? nameTitle(state.peer) : ''"
              >
                {{ state.peer ? displayName(state.peer) : '未选择聊天对象' }}
              </div>
              <input
                v-else
                v-model="aliasValue"
                class="im-alias-input"
                type="text"
                maxlength="32"
                :placeholder="state.peer ? rawName(state.peer) : '备注名'"
                title="留空则显示对方原名"
                @keydown.enter.prevent="commitAlias"
                @keydown.esc.prevent="cancelAlias"
                @blur="commitAlias"
              />
              <div class="im-peer-status">{{ peerStatus }}</div>
            </div>
          </div>
          <div class="im-chat-actions">
            <button
              type="button"
              class="im-icon-btn"
              :title="aliasTitle"
              :disabled="!state.peer || !isFriend(state.peer.userId)"
              @click="editPeerAlias"
            >
              <i class="bi bi-pencil-fill"></i>
            </button>
            <button
              type="button"
              class="im-icon-btn"
              :title="state.peer && isFriend(state.peer.userId) ? '已是好友' : '加为好友'"
              :disabled="!state.peer || isFriend(state.peer.userId)"
              @click="addPeerAsFriend"
            >
              <i class="bi bi-person-plus-fill"></i>
            </button>
            <button
              type="button"
              class="im-icon-btn"
              title="清空当前会话"
              @click="clearCurrentConversation"
            >
              <i class="bi bi-trash3"></i>
            </button>
          </div>
        </header>

        <div ref="messagesRef" class="im-messages">
          <template v-if="currentMessages.length > 0">
            <div
              v-for="message in currentMessages"
              :key="message.key"
              class="im-msg"
              :class="{ 'im-msg-mine': message.mine }"
            >
              <div class="im-bubble">
                <div class="im-bubble-text">{{ message.content }}</div>
                <div class="im-bubble-meta">
                  {{ message.mine ? '我' : message.fromName || '对方' }} ·
                  {{ formatTime(message.time) }}
                </div>
              </div>
            </div>
          </template>
          <div v-if="currentMessages.length === 0 && systemLines.length === 0" class="im-empty-chat">
            <i class="bi bi-chat-dots-fill"></i>
            <p>还没有消息, 说点什么吧</p>
          </div>
          <div v-for="(line, index) in systemLines" :key="'system-' + index" class="im-system">
            <span>{{ line }}</span>
          </div>
        </div>

        <div class="im-composer">
          <textarea
            v-model="draft"
            rows="3"
            placeholder="说点什么吧... (Enter 发送 / Shift+Enter 换行)"
            @keydown.enter="onComposerEnter"
          ></textarea>
          <div class="im-composer-actions">
            <span class="im-tip">Enter 发送 / Shift+Enter 换行</span>
            <button
              type="button"
              class="im-btn im-btn-primary"
              :disabled="!state.connected || !state.peer"
              @click="sendMessage"
            >
              <i class="bi bi-send-fill"></i> 发送
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
  import 'bootstrap-icons/font/bootstrap-icons.css';
  import { useUserStore } from '@/store/modules/user';
  import {
    clearConversation as apiClearConversation,
    getConversations,
    getFriendRequests,
    getFriends,
    getMessages,
    getOnlineUsers,
    handleFriendRequest,
    markConversationRead,
    removeFriend,
    sendFriendRequest,
    updateFriendAlias,
  } from '@/api/im';
  import type {
    ImChatMessage,
    ImConversation,
    ImFriend,
    ImFriendRequest,
    ImUnreadSummary,
  } from '@/api/im';
  import './im.less';

  /** 列表里能出现的最小用户信息（在线用户 / 好友 / 最近会话兜底都用它） */
  interface ImUser {
    userId: string;
    userName: string;
    userAccount: string;
  }

  /** 聊天区里的一条消息（mine 表示是不是我发的） */
  interface ChatItem {
    key: string;
    msgId: number;
    from: string;
    fromName: string;
    content: string;
    time: number;
    mine: boolean;
  }

  interface AliasEdit {
    userId: string;
    inHead: boolean;
  }

  type GroupKey = 'online' | 'request' | 'recent' | 'friend';

  const userStore = useUserStore();
  const currentUser = userStore.getUserInfo || {};

  const state = reactive({
    connected: false,
    manualClose: false,
    useUrlToken: true,
    retryDelay: 1000,
    attempts: 0,
    userId: String(currentUser.userId || ''),
    userName: currentUser.username || '',
    userAccount: currentUser.userAccount || '',
    peer: null as ImUser | null,
    peerPinned: false,
    online: [] as ImUser[],
    profile: {} as Record<string, { userName: string; userAccount: string }>,
    friends: [] as ImFriend[],
    aliases: {} as Record<string, string>,
    requests: { incoming: [] as ImFriendRequest[], outgoing: [] as ImFriendRequest[] },
    recentList: [] as ImConversation[],
    conversations: {} as Record<string, ChatItem[]>,
    unread: {} as Record<string, number>,
    unreadTotal: 0,
    keyword: '',
  });

  /** 手动展开/收起记录: null = 没动过（超过 10 条自动折叠） */
  const collapseState = reactive<Record<GroupKey, boolean | null>>({
    online: null,
    request: null,
    recent: null,
    friend: null,
  });

  const COLLAPSE_THRESHOLD = 10;
  const MAX_RETRY_DELAY = 15000;
  const RETRY_DELAY_STEP = 1000;
  const HISTORY_PAGE_SIZE = 50;
  const STABLE_CONNECTION_MS = 8000;
  const MAX_HANDSHAKE_ATTEMPTS = 5;

  const appRef = ref<HTMLElement | null>(null);
  const messagesRef = ref<HTMLElement | null>(null);
  const appHeight = ref(0);
  const draft = ref('');
  const systemLines = ref<string[]>([]);
  const aliasEdit = ref<AliasEdit | null>(null);
  const aliasValue = ref('');
  const connStatus = ref<'connecting' | 'online' | 'offline' | 'error' | 'stopped'>('connecting');

  const connText = computed(() => {
    if (connStatus.value === 'online') return '已连接';
    if (connStatus.value === 'connecting') return '连接中...';
    if (connStatus.value === 'stopped') return '连接已停止, 请刷新页面';
    return '已断开';
  });
  const connClass = computed(() => {
    if (connStatus.value === 'online') return 'im-conn-online';
    if (['offline', 'error', 'stopped'].includes(connStatus.value)) return 'im-conn-offline';
    return '';
  });
  const unreadTotal = computed(() => state.unreadTotal);
  const peerStatus = computed(() => {
    if (!state.peer) return '从左侧选择一位在线用户开始聊天';
    return isOnline(state.peer.userId) ? '在线' : '离线';
  });
  const aliasTitle = computed(() => {
    if (state.peer && isFriend(state.peer.userId)) return '改我给他起的名字';
    return '只有好友才能改名字';
  });
  const currentMessages = computed<ChatItem[]>(() =>
    state.peer ? state.conversations[state.peer.userId] || [] : []
  );

  /* ---------------- 小工具 ---------------- */

  function isBlank(text: string | null | undefined): boolean {
    return !text || text.trim().length === 0;
  }

  function rawName(user: ImUser | null | undefined): string {
    if (!user) return '未知用户';
    if (!isBlank(user.userName)) return user.userName;
    if (!isBlank(user.userAccount)) return user.userAccount;
    return user.userId || '未知用户';
  }

  function displayName(user: ImUser | null | undefined): string {
    if (!user) return '未知用户';
    const alias = state.aliases[user.userId];
    return !isBlank(alias) ? alias : rawName(user);
  }

  function nameTitle(user: ImUser | null | undefined): string {
    const alias = user ? state.aliases[user.userId] : '';
    return !isBlank(alias) ? '原名: ' + rawName(user) : '';
  }

  function initial(user: ImUser | null | undefined): string {
    const name = displayName(user);
    return name ? name.substring(0, 1).toUpperCase() : '?';
  }

  function pad(value: number): string {
    return value < 10 ? '0' + value : String(value);
  }

  function formatTime(timestamp: number): string {
    const date = new Date(timestamp);
    return pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds());
  }

  function formatChatTime(timestamp: number): string {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const sameYear = date.getFullYear() === now.getFullYear();
    const sameDay =
      sameYear && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
    if (sameDay) return pad(date.getHours()) + ':' + pad(date.getMinutes());
    if (sameYear) return pad(date.getMonth() + 1) + '-' + pad(date.getDate());
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function matchKeyword(user: ImUser): boolean {
    if (isBlank(state.keyword)) return true;
    const needle = state.keyword.trim().toLowerCase();
    const haystack = (
      displayName(user) +
      ' ' +
      (user.userAccount || '') +
      ' ' +
      (user.userId || '')
    ).toLowerCase();
    return haystack.indexOf(needle) >= 0;
  }

  function findUser(userId: string): ImUser {
    const online = state.online.find((item) => item.userId === userId);
    if (online) return online;
    const cached = state.profile[userId];
    return {
      userId,
      userName: cached ? cached.userName : '',
      userAccount: cached ? cached.userAccount : '',
    };
  }

  function isOnline(userId: string): boolean {
    return state.online.some((item) => item.userId === userId);
  }

  function isFriend(userId: string): boolean {
    return state.friends.some((item) => item.friendId === userId);
  }

  function isActive(userId: string): boolean {
    return !!state.peer && state.peer.userId === userId;
  }

  function unreadOf(userId: string): number {
    return state.unread[userId] || 0;
  }

  function unreadText(userId: string): string {
    const count = unreadOf(userId);
    return count > 99 ? '99+' : String(count);
  }

  function lastMessagePreview(peerId: string): string {
    const list = state.conversations[peerId];
    if (list && list.length > 0) {
      const last = list[list.length - 1];
      return last.mine ? '我: ' + last.content : (last.fromName || '对方') + ': ' + last.content;
    }
    const user = findUser(peerId);
    if (user && user.userAccount) return user.userAccount;
    return '';
  }

  /* ---------------- 左侧分组 ---------------- */

  function isCollapsed(key: GroupKey, total: number): boolean {
    if (total <= 0) return false;
    const manual = collapseState[key];
    if (manual === null || manual === undefined) return total > COLLAPSE_THRESHOLD;
    return manual;
  }

  function toggleGroup(key: GroupKey, total: number): void {
    if (!total) return;
    collapseState[key] = !isCollapsed(key, total);
  }

  function groupClass(key: GroupKey, total: number): string {
    let classes = 'im-group';
    if (total > 0) classes += ' im-group-collapsible';
    if (isCollapsed(key, total)) classes += ' im-group-collapsed';
    return classes;
  }

  const onlineUsers = computed<ImUser[]>(() =>
    state.online.filter((user) => matchKeyword(user))
  );

  const friendUsers = computed<ImUser[]>(() =>
    state.friends
      .map((friend) => {
        const user = findUser(friend.friendId);
        if (friend.userName) user.userName = friend.userName;
        if (friend.userAccount) user.userAccount = friend.userAccount;
        return user;
      })
      .filter((user) => matchKeyword(user))
  );

  const recentEntries = computed<{ item: ImConversation; user: ImUser }[]>(() =>
    state.recentList
      .map((item) => {
        const user = findUser(item.peerId);
        if (!user.userName && item.peerName) user.userName = item.peerName;
        if (!user.userAccount && item.peerAccount) user.userAccount = item.peerAccount;
        return { item, user };
      })
      .filter((entry) => matchKeyword(entry.user))
  );

  const requestEntries = computed<
    { request: ImFriendRequest; user: ImUser; incoming: boolean }[]
  >(() => {
    const entries: { request: ImFriendRequest; user: ImUser; incoming: boolean }[] = [];
    state.requests.incoming.forEach((request) => {
      const user = findUser(request.fromId);
      if (request.fromName) user.userName = request.fromName;
      if (request.fromAccount) user.userAccount = request.fromAccount;
      if (matchKeyword(user)) entries.push({ request, user, incoming: true });
    });
    state.requests.outgoing.forEach((request) => {
      const user = findUser(request.toId);
      if (matchKeyword(user)) entries.push({ request, user, incoming: false });
    });
    return entries;
  });

  /* ---------------- 数据加载 ---------------- */

  function applyOnlineUsers(users: ImUser[]): void {
    const list = users && users.length > 0 ? users : [];
    list.forEach((user) => {
      state.profile[user.userId] = {
        userName: user.userName,
        userAccount: user.userAccount,
      };
    });
    // 自己不用出现在「在线用户」里
    state.online = list.filter((user) => user.userId !== state.userId);
    // 最近会话的在线状态要跟着变
    state.recentList.forEach((item) => {
      item.online = isOnline(item.peerId);
    });
    refreshPeer();
  }

  async function refreshOnlineUsers(): Promise<void> {
    try {
      const users = await getOnlineUsers();
      if (users) applyOnlineUsers(users);
    } catch {
      // 取不到就等 WebSocket 推送, 不打扰用户
    }
  }

  async function loadFriends(): Promise<void> {
    try {
      const friends = await getFriends();
      if (!friends) return;
      state.friends = friends;
      friends.forEach((friend) => {
        state.profile[friend.friendId] = {
          userName: friend.userName || '',
          userAccount: friend.userAccount || '',
        };
        if (friend.aliasName) state.aliases[friend.friendId] = friend.aliasName;
      });
      refreshPeer();
    } catch {
      // 拉不到就维持原样
    }
  }

  async function loadFriendRequests(): Promise<void> {
    try {
      const result = await getFriendRequests();
      if (!result) return;
      state.requests = {
        incoming: result.incoming || [],
        outgoing: result.outgoing || [],
      };
    } catch {
      // 拉不到就维持原样
    }
  }

  async function loadRecent(): Promise<void> {
    try {
      const list = await getConversations();
      if (!list) return;
      state.recentList = list;
      list.forEach((item) => {
        const cached = state.profile[item.peerId];
        if (!cached || !cached.userName) {
          state.profile[item.peerId] = {
            userName: item.peerName || '',
            userAccount: item.peerAccount || '',
          };
        }
      });
    } catch {
      // 拉不到就维持原样
    }
  }

  function refreshPeer(): void {
    if (state.peer) {
      state.peer = findUser(state.peer.userId);
    }
  }

  /* ---------------- 好友操作 ---------------- */

  async function requestFriend(userId: string): Promise<void> {
    if (!userId) return;
    try {
      await sendFriendRequest(userId, '');
      appendSystem('已发送好友申请, 等对方同意');
      loadFriendRequests();
    } catch (error: any) {
      appendSystem(error?.message || '发送好友申请失败');
    }
  }

  async function answerFriendRequest(requestId: number, agree: boolean): Promise<void> {
    try {
      await handleFriendRequest(requestId, agree);
      appendSystem(agree ? '已同意好友申请' : '已拒绝好友申请');
      loadFriendRequests();
      loadFriends();
    } catch (error: any) {
      appendSystem(error?.message || '处理好友申请失败');
    }
  }

  async function doRemoveFriend(userId: string): Promise<void> {
    if (!userId) return;
    try {
      await removeFriend(userId);
      appendSystem('已移除好友 ' + displayName(findUser(userId)));
      loadFriends();
      loadFriendRequests();
    } catch (error: any) {
      appendSystem(error?.message || '移除好友失败');
    }
  }

  function addFriendHint(): void {
    appendSystem('在上面的「在线用户」里点右侧的 + 按钮, 就能给对方发好友申请');
  }

  function addPeerAsFriend(): void {
    if (state.peer && !isFriend(state.peer.userId)) {
      requestFriend(state.peer.userId);
    }
  }

  /* ---------------- 备注名 (别名) ---------------- */

  function isEditingAlias(userId: string, inHead: boolean): boolean {
    return !!aliasEdit.value && aliasEdit.value.userId === userId && aliasEdit.value.inHead === inHead;
  }

  function beginAliasEdit(userId: string, inHead: boolean): void {
    if (!userId) return;
    aliasValue.value = state.aliases[userId] || '';
    aliasEdit.value = { userId, inHead };
    nextTick(() => {
      const input = document.querySelector<HTMLInputElement>('.im-page input.im-alias-input');
      if (input) {
        input.focus();
        input.select();
      }
    });
  }

  function cancelAlias(): void {
    aliasEdit.value = null;
  }

  async function commitAlias(): Promise<void> {
    const editing = aliasEdit.value;
    if (!editing) return;
    aliasEdit.value = null;
    await saveAlias(editing.userId, aliasValue.value);
  }

  async function saveAlias(userId: string, value: string): Promise<void> {
    const text = (value || '').trim();
    try {
      await updateFriendAlias(userId, text);
      if (text) {
        state.aliases[userId] = text;
      } else {
        delete state.aliases[userId];
      }
      appendSystem(text ? '已把名字改成「' + text + '」' : '已清除名字, 恢复显示原名');
    } catch (error: any) {
      appendSystem(error?.message || '修改备注失败');
    }
  }

  function editPeerAlias(): void {
    if (state.peer && isFriend(state.peer.userId)) {
      beginAliasEdit(state.peer.userId, true);
    }
  }

  /* ---------------- 消息 ---------------- */

  let messageSeed = 0;

  function makeKey(msgId: number): string {
    messageSeed += 1;
    return (msgId || 0) + '-' + messageSeed;
  }

  function appendSystem(content: string): void {
    if (isBlank(content)) return;
    systemLines.value.push(content);
  }

  function scrollToBottom(): void {
    nextTick(() => {
      const box = messagesRef.value;
      if (box) box.scrollTop = box.scrollHeight;
    });
  }

  function appendMessage(message: ImChatMessage, fromOffline: boolean): void {
    const from = message.from || '';
    const peerId = from === state.userId ? message.to || '' : from;
    if (!peerId) return;
    let list = state.conversations[peerId];
    if (!list) {
      list = [];
      state.conversations[peerId] = list;
    }
    const mine = from === state.userId;
    if (!mine && from) {
      state.profile[from] = {
        userName: message.fromName || state.profile[from]?.userName || '',
        userAccount: state.profile[from]?.userAccount || '',
      };
    }
    list.push({
      key: makeKey(message.msgId || 0),
      msgId: message.msgId || 0,
      from,
      fromName: message.fromName || '',
      content: message.content || '',
      time: message.time || Date.now(),
      mine,
    });
    touchRecent(peerId, message.content || '', mine, message.time || Date.now());

    if (mine) {
      if (state.peer && state.peer.userId === peerId) scrollToBottom();
    } else {
      const viewing = state.peer && state.peer.userId === peerId;
      if (viewing) {
        scrollToBottom();
        markRead(peerId);
      } else if (!fromOffline && !state.peerPinned) {
        // 还没跟这个人聊过 -> 直接切过去; 上线补推的离线消息不切
        selectPeer(peerId);
        return;
      } else {
        state.unread[peerId] = (state.unread[peerId] || 0) + 1;
      }
    }
  }

  function touchRecent(peerId: string, content: string, fromMe: boolean, time: number): void {
    if (!peerId) return;
    let item = state.recentList.find((entry) => entry.peerId === peerId);
    if (!item) {
      item = {
        peerId,
        peerName: '',
        peerAccount: '',
        lastContent: '',
        lastFromMe: false,
        lastTime: 0,
        unread: 0,
        online: isOnline(peerId),
      };
      state.recentList.unshift(item);
    }
    item.lastContent = content;
    item.lastFromMe = fromMe;
    item.lastTime = time;
    const index = state.recentList.indexOf(item);
    if (index > 0) {
      state.recentList.splice(index, 1);
      state.recentList.unshift(item);
    }
  }

  function applyUnread(summary: ImUnreadSummary | null | undefined): void {
    if (!summary) return;
    state.unread = { ...(summary.conversations || {}) };
    state.unreadTotal = summary.total || 0;
    state.recentList.forEach((item) => {
      item.unread = state.unread[item.peerId] || 0;
    });
  }

  async function loadHistory(userId: string): Promise<void> {
    try {
      const data = await getMessages(userId, HISTORY_PAGE_SIZE);
      if (!data) return;
      const items: ChatItem[] = data.map((message) => ({
        key: makeKey(message.msgId || 0),
        msgId: message.msgId || 0,
        from: message.from || '',
        fromName: message.fromName || '',
        content: message.content || '',
        time: message.time || 0,
        mine: message.from === state.userId,
      }));
      mergeHistory(userId, items);
      if (state.peer && state.peer.userId === userId) scrollToBottom();
    } catch {
      // 拉不到历史就还是用内存里的, 不打扰用户
    }
  }

  function mergeHistory(userId: string, items: ChatItem[]): void {
    const existing = state.conversations[userId] || [];
    const known = new Set<number>();
    existing.forEach((item) => {
      if (item.msgId) known.add(item.msgId);
    });
    items.forEach((item) => {
      if (!item.msgId || !known.has(item.msgId)) existing.push(item);
    });
    existing.sort((a, b) => (a.time || 0) - (b.time || 0));
    state.conversations[userId] = existing;
  }

  async function markRead(userId: string): Promise<void> {
    if (!userId) return;
    try {
      const summary = await markConversationRead(userId);
      applyUnread(summary);
    } catch {
      // 标已读失败不影响聊天
    }
  }

  function selectPeer(userId: string): void {
    if (!userId) return;
    state.peer = findUser(userId);
    state.peerPinned = true;
    delete state.unread[userId];
    systemLines.value = [];
    aliasEdit.value = null;
    scrollToBottom();
    loadHistory(userId);
    markRead(userId);
  }

  function onComposerEnter(event: KeyboardEvent): void {
    if (event.shiftKey) return;
    event.preventDefault();
    sendMessage();
  }

  function sendRaw(payload: Record<string, unknown>): boolean {
    if (!socket || socket.readyState !== WebSocket.OPEN) return false;
    try {
      socket.send(JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  function sendMessage(): void {
    const text = draft.value;
    if (isBlank(text)) return;
    if (!state.peer) {
      appendSystem('请先在左侧选择一位聊天对象');
      return;
    }
    if (!state.connected) {
      appendSystem('WebSocket 还没连上, 正在重连...');
      return;
    }
    if (sendRaw({ type: 'chat', to: state.peer.userId, content: text })) {
      draft.value = '';
    }
  }

  async function clearCurrentConversation(): Promise<void> {
    if (!state.peer) return;
    const peerId = state.peer.userId;
    try {
      await apiClearConversation(peerId);
      state.conversations[peerId] = [];
      // 「最近会话」是从接口拿的一份快照, 删完要同步摘掉, 否则左侧还留着最后一条预览
      state.recentList = state.recentList.filter((item) => item.peerId !== peerId);
      systemLines.value = [];
    } catch {
      // 删除失败就维持原样
    }
  }

  /* ---------------- WebSocket ---------------- */

  let socket: WebSocket | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let stableTimer: ReturnType<typeof setTimeout> | null = null;

  /** 登录 token（localStorage / sessionStorage 都可能有，和 alova 同源） */
  function tokenValue(): string {
    const raw =
      localStorage.getItem('ACCESS-TOKEN') || sessionStorage.getItem('ACCESS-TOKEN') || '';
    if (!raw) return '';
    try {
      const parsed = JSON.parse(raw);
      return typeof parsed === 'string' ? parsed : parsed?.value || '';
    } catch {
      return '';
    }
  }

  function wsUrl(): string {
    const protocol = window.location.protocol === 'https:' ? 'wss://' : 'ws://';
    let url = protocol + window.location.host + '/ace/im';
    const token = state.useUrlToken ? tokenValue() : '';
    if (token) url += '?satoken=' + encodeURIComponent(token);
    return url;
  }

  function setConnState(status: typeof connStatus.value): void {
    connStatus.value = status;
  }

  function scheduleReconnect(): void {
    if (retryTimer) clearTimeout(retryTimer);
    const delay = state.retryDelay;
    state.retryDelay = Math.min(state.retryDelay + RETRY_DELAY_STEP, MAX_RETRY_DELAY);
    retryTimer = setTimeout(() => {
      retryTimer = null;
      connect();
    }, delay);
  }

  function handleHandshakeFailure(): void {
    state.attempts = (state.attempts || 0) + 1;
    // URL 上的 token 失效时，退回 cookie 再试一次
    if (state.useUrlToken && !!tokenValue()) {
      state.useUrlToken = false;
      state.attempts = 0;
      return;
    }
    if (state.attempts >= MAX_HANDSHAKE_ATTEMPTS) {
      state.manualClose = true;
      setConnState('stopped');
      appendSystem('无法连接到消息服务器: 登录状态可能已失效, 请刷新页面或重新登录');
    }
  }

  function connect(): void {
    if (typeof WebSocket === 'undefined') {
      setConnState('error');
      return;
    }
    if (state.manualClose) return;
    if (socket && (socket.readyState === WebSocket.CONNECTING || socket.readyState === WebSocket.OPEN)) {
      return;
    }
    setConnState('connecting');
    let opened = false;
    let current: WebSocket;
    try {
      current = new WebSocket(wsUrl());
    } catch {
      setConnState('error');
      scheduleReconnect();
      return;
    }
    socket = current;

    current.onopen = () => {
      opened = true;
      state.connected = true;
      state.attempts = 0;
      setConnState('online');
      // 只有稳定连住一段时间才把退避重置回 1s，避免两个标签页互顶的死循环
      if (stableTimer) clearTimeout(stableTimer);
      stableTimer = setTimeout(() => {
        stableTimer = null;
        state.retryDelay = RETRY_DELAY_STEP;
      }, STABLE_CONNECTION_MS);
    };
    current.onmessage = (event) => handleMessage(event.data);
    current.onclose = () => {
      state.connected = false;
      if (stableTimer) {
        clearTimeout(stableTimer);
        stableTimer = null;
      }
      if (socket === current) socket = null;
      if (state.manualClose) {
        setConnState('offline');
        return;
      }
      if (!opened) {
        handleHandshakeFailure();
        if (state.manualClose) return;
      }
      setConnState('offline');
      scheduleReconnect();
    };
    current.onerror = () => {
      // 错误之后一定会跟一个 close，状态在那里统一处理
    };
  }

  function resetConnection(): void {
    state.manualClose = false;
    state.attempts = 0;
    state.retryDelay = RETRY_DELAY_STEP;
    state.useUrlToken = !!tokenValue();
  }

  function handleMessage(raw: string): void {
    let message: any;
    try {
      message = JSON.parse(raw);
    } catch {
      return;
    }
    if (!message || !message.type) return;

    if (message.type === 'ready') {
      if (message.from) state.userId = message.from;
      if (message.fromName) state.userName = message.fromName;
      if (message.fromAccount) state.userAccount = message.fromAccount;
      applyOnlineUsers(message.users || []);
    } else if (message.type === 'online') {
      applyOnlineUsers(message.users || []);
    } else if (message.type === 'chat') {
      appendMessage(message, false);
    } else if (message.type === 'offline') {
      appendMessage(message, true);
    } else if (message.type === 'unread') {
      applyUnread(message.unread);
    } else if (message.type === 'friend_request') {
      appendSystem((message.fromName || '有人') + ' 请求加你为好友');
      loadFriendRequests();
    } else if (message.type === 'friend_result') {
      if (message.content) appendSystem('好友申请已' + message.content);
      loadFriendRequests();
      loadFriends();
    } else if (message.type === 'friend_list') {
      loadFriends();
    } else if (message.type === 'system' || message.type === 'error') {
      appendSystem(message.content);
    } else if (message.type === 'ping') {
      sendRaw({ type: 'pong' });
    }
  }

  function refresh(): void {
    resetConnection();
    refreshOnlineUsers();
    connect();
  }

  /* ---------------- 布局 ---------------- */

  function layout(): void {
    const element = appRef.value;
    if (!element) return;
    const top = element.getBoundingClientRect().top;
    let height = window.innerHeight - top - 16;
    if (height < 380) height = 380;
    appHeight.value = height;
  }

  watch(
    () => [currentMessages.value.length, systemLines.value.length],
    () => scrollToBottom()
  );

  onMounted(() => {
    layout();
    window.setTimeout(layout, 250);
    window.addEventListener('resize', layout);
    loadFriends();
    loadFriendRequests();
    loadRecent();
    connect();
    refreshOnlineUsers();
  });

  onBeforeUnmount(() => {
    state.manualClose = true;
    if (socket) socket.close();
    if (retryTimer) clearTimeout(retryTimer);
    if (stableTimer) clearTimeout(stableTimer);
    window.removeEventListener('resize', layout);
  });
</script>

