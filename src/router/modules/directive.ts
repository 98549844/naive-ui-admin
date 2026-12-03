import { RouteRecordRaw } from 'vue-router';
import { Layout } from '@/router/constant';
import { aceIcon } from '@/utils/aceIcon';

const routes: Array<RouteRecordRaw> = [
  {
    path: '/directive',
    name: 'directive',
    component: Layout,
    meta: {
      sort: 9,
      isRoot: true,
      activeMenu: 'directive_index',
      icon: aceIcon('\uf121'),
    },
    children: [
      {
        path: 'index',
        name: `directive_index`,
        meta: {
          title: 'route.directive',
          activeMenu: 'directive_index',
        },
        component: () => import('@/views/directive/index.vue'),
      },
    ],
  },
];

export default routes;
