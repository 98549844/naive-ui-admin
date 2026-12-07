import { RouteRecordRaw } from 'vue-router';
import { Layout } from '@/router/constant';
import { aceIcon } from '@/utils/aceIcon';

/**
 * 旧 Ace 的 Notifications 菜单（nav-list.html #notifications，fa-envelope）：
 * - /ace/polling.html    -> templates/ace/modules/notifications/polling.html
 * - /ace/ssePolling.html -> templates/ace/modules/notifications/ssePolling.html
 * 后端沿用 NotificationRestController / SseEmitterRestController，未改动。
 */
const routes: Array<RouteRecordRaw> = [
  {
    path: '/notifications',
    name: 'notifications',
    component: Layout,
    redirect: '/notifications/polling',
    meta: {
      title: 'route.notifications',
      icon: aceIcon('\uf0e0'),
      permissions: ['notifications'],
      sort: -2,
      // 旧站是 Notifications 父菜单 + 两个子菜单，必须保留这一层
      alwaysShow: true,
    },
    children: [
      {
        path: 'polling',
        name: 'notifications_polling',
        meta: {
          title: 'route.notifications_polling',
          permissions: ['notifications'],
        },
        component: () => import('@/views/notifications/polling.vue'),
      },
      {
        path: 'sse',
        name: 'notifications_sse',
        meta: {
          title: 'route.notifications_sse',
          permissions: ['notifications'],
        },
        component: () => import('@/views/notifications/sse.vue'),
      },
    ],
  },
];

export default routes;
