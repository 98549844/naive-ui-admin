import { RouteRecordRaw } from 'vue-router';
import { Layout } from '@/router/constant';
import { aceIcon } from '@/utils/aceIcon';

/**
 * 旧 Ace「Calendar 6」页（ace/modules/calendar/calendar.html）。
 * isRoot: true → 侧边栏一条平铺菜单，和旧侧边栏一致。
 */
const routes: Array<RouteRecordRaw> = [
  {
    path: '/calendar',
    name: 'calendar',
    component: Layout,
    meta: {
      title: 'route.calendar',
      isRoot: true,
      activeMenu: 'calendar_page',
      icon: aceIcon('\uf073'),
      permissions: ['calendar'],
      sort: -8,
    },
    children: [
      {
        path: '',
        name: 'calendar_page',
        meta: {
          title: 'route.calendar',
          activeMenu: 'calendar_page',
          permissions: ['calendar'],
        },
        component: () => import('@/views/calendar/index.vue'),
      },
    ],
  },
];

export default routes;
