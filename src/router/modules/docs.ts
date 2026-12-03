import { RouteRecordRaw } from 'vue-router';
import { Layout } from '@/router/constant';
import { aceIcon } from '@/utils/aceIcon';

const routes: Array<RouteRecordRaw> = [
  {
    path: '/external',
    name: 'https://docs.naiveadmin.com',
    component: Layout,
    meta: {
      title: 'route.docs',
      icon: aceIcon('\uf02d'),
      sort: 11,
    },
  },
];

export default routes;
