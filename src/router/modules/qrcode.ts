import { RouteRecordRaw } from 'vue-router';
import { Layout } from '@/router/constant';
import { aceIcon } from '@/utils/aceIcon';

/**
 * 旧 Ace 的 QRCode 菜单（/ace/qrcode.html）：本地表单 + 两个 REST 出口
 * （/rest/qrcode/generateQR.html、/rest/barcode/generateBarcode.html）返回 base64，
 * 前端直接塞进 <img>。没有新增后端接口，权限只用于控制菜单/路由可见性。
 */
const routes: Array<RouteRecordRaw> = [
  {
    path: '/qrcode',
    name: 'qrcode',
    component: Layout,
    meta: {
      title: 'route.qrcode',
      isRoot: true,
      activeMenu: 'qrcode_page',
      icon: aceIcon('\uf029'),
      permissions: ['qrcode'],
      sort: -1.8,
    },
    children: [
      {
        path: '',
        name: 'qrcode_page',
        meta: {
          title: 'route.qrcode',
          activeMenu: 'qrcode_page',
          permissions: ['qrcode'],
        },
        component: () => import('@/views/qrcode/index.vue'),
      },
    ],
  },
];

export default routes;
