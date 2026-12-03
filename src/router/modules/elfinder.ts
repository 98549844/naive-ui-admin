import { RouteRecordRaw } from 'vue-router';
import { Layout } from '@/router/constant';
import { FolderOpenOutline } from '@vicons/ionicons5';
import { renderIcon } from '@/utils/index';

/**
 * 旧 Ace 的 Elfinder 菜单项（nav-list.html: /ace/elfinder/index.html）。
 * 原版就没有实现，访问会落到 error.html 的 404 页，所以这里只做一个静态占位页。
 */
const routes: Array<RouteRecordRaw> = [
  {
    path: '/elfinder',
    name: 'elfinder',
    component: Layout,
    meta: {
      title: 'route.elfinder',
      isRoot: true,
      activeMenu: 'elfinder_page',
      icon: renderIcon(FolderOpenOutline),
      permissions: ['elfinder'],
      sort: -7,
    },
    children: [
      {
        path: '',
        name: 'elfinder_page',
        meta: {
          title: 'route.elfinder',
          activeMenu: 'elfinder_page',
          permissions: ['elfinder'],
        },
        component: () => import('@/views/elfinder/index.vue'),
      },
    ],
  },
];

export default routes;
