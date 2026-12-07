import { RouteRecordRaw } from 'vue-router';
import { Layout } from '@/router/constant';
import { aceIcon } from '@/utils/aceIcon';

/**
 * 旧 Ace 的 WebSocket 菜单（nav-list.html #websocket，fa-comments）：
 * Ace IM /ace/webSocket.html —— 页面 templates/ace/modules/websocket/im.html，
 * 脚本 assets/js/im/im-chat.js，样式 assets/css/im/im-chat.css。
 * 迁移版按原页 1:1 重写为 Vue 组件，接口仍走后端既有的 /rest/ace/im/*。
 */
const routes: Array<RouteRecordRaw> = [
  {
    path: '/websocket',
    name: 'websocket',
    component: Layout,
    meta: {
      title: 'route.websocket',
      isRoot: true,
      activeMenu: 'websocket_im',
      icon: aceIcon('\uf086'),
      permissions: ['websocket'],
      sort: -2.2,
      // 旧站是 WebSocket 父菜单 + Ace IM 子菜单，强制保留这一层（否则单子路由会被扁平化成一个 Ace IM）
      alwaysShow: true,
    },
    children: [
      {
        path: '',
        name: 'websocket_im',
        meta: {
          title: 'route.websocket_im',
          activeMenu: 'websocket_im',
          permissions: ['websocket'],
        },
        component: () => import('@/views/websocket/im.vue'),
      },
    ],
  },
];

export default routes;
