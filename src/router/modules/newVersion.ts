import { RouteRecordRaw } from 'vue-router';
import { Layout } from '@/router/constant';
import { aceIcon } from '@/utils/aceIcon';

const routes: Array<RouteRecordRaw> = [
  {
    path: '/newversion',
    name: 'https://www.naiveadmin.com',
    component: Layout,
    meta: {
      title: 'route.newVersion',
      icon: aceIcon('\uf005'),
      sort: 12,
    },
  },
];

export default routes;
