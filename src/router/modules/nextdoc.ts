import { RouteRecordRaw } from 'vue-router';
import { Layout } from '@/router/constant';
import { aceIcon } from '@/utils/aceIcon';

const NextDocView = () => import('@/views/nextdoc/index.vue');

/**
 * NextDoc API 文档。
 * <p>
 * 文档页本身由后端 Sa-Token 保护，登录后浏览器会带 satoken cookie；
 * 这里用 iframe 放进 admin 的 tab 内，避免跳转到独立页面。
 */
const routes: Array<RouteRecordRaw> = [
  {
    path: '/nextdoc',
    name: 'nextdoc',
    component: Layout,
    redirect: '/nextdoc/index',
    meta: {
      title: 'route.nextdoc',
      icon: aceIcon('\uf1c9'),
      // 放在 PDF(-3) 与 Users(-2.8) 之间
      sort: -2.9,
    },
    children: [
      {
        path: 'index',
        name: 'nextdoc_index',
        component: NextDocView,
        meta: {
          title: 'route.nextdoc',
        },
      },
    ],
  },
];

export default routes;
