import { RouteRecordRaw } from 'vue-router';
import { Layout } from '@/router/constant';
import { aceIcon } from '@/utils/aceIcon';

/**
 * 旧 Ace 的 Web Recorder 菜单（nav-list.html 第 270-300 行，fa-camera-retro）：
 * - /ace/surveillance.html -> templates/ace/modules/rrweb/surveillance.html（仅 ADMIN）
 * - /ace/playbackList.html -> templates/ace/modules/rrweb/list.html
 * 父菜单 + 两个子菜单的层级必须保留，位置在 Notifications 与 QRCode 之间。
 */
const routes: Array<RouteRecordRaw> = [
  {
    path: '/recorder',
    name: 'recorder',
    component: Layout,
    redirect: '/recorder/playback',
    meta: {
      title: 'route.recorder',
      icon: aceIcon('\uf083'),
      permissions: ['recorder'],
      sort: -1.9,
      alwaysShow: true,
    },
    children: [
      {
        path: 'surveillance',
        name: 'recorder_surveillance',
        meta: {
          title: 'route.recorder_surveillance',
          // 旧站这一项只对 ADMIN 渲染
          permissions: ['recorder_surveillance'],
        },
        component: () => import('@/views/recorder/surveillance.vue'),
      },
      {
        path: 'playback',
        name: 'recorder_playback',
        meta: {
          title: 'route.recorder_playback',
          permissions: ['recorder'],
        },
        component: () => import('@/views/recorder/playback.vue'),
      },
    ],
  },
];

export default routes;
