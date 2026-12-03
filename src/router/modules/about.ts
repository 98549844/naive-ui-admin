import { RouteRecordRaw } from 'vue-router';
import { Layout } from '@/router/constant';
import { aceIcon } from '@/utils/aceIcon';

const routes: Array<RouteRecordRaw> = [
  {
    path: '/about',
    name: 'about',
    component: Layout,
    meta: {
      sort: 10,
      isRoot: true,
      activeMenu: 'about_index',
      icon: aceIcon('\uf05a'),
    },
    children: [
      {
        path: 'index',
        name: `about_index`,
        meta: {
          title: 'route.about',
          activeMenu: 'about_index',
        },
        component: () => import('@/views/about/index.vue'),
      },
    ],
  },
];

export default routes;
