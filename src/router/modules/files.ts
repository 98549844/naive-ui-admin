import { RouteRecordRaw } from 'vue-router';
import { Layout } from '@/router/constant';
import { FolderOpenOutline } from '@vicons/ionicons5';
import { renderIcon } from '@/utils/index';

/**
 * 旧 Ace 的「Files 未开发完」菜单项（nav-list.html: /ace/files.html）。
 * 原页是静态演示：左边一棵假目录树，右边两份列表，没有后端逻辑。
 */
const routes: Array<RouteRecordRaw> = [
  {
    path: '/files',
    name: 'files',
    component: Layout,
    meta: {
      title: 'route.files',
      isRoot: true,
      activeMenu: 'files_page',
      icon: renderIcon(FolderOpenOutline),
      permissions: ['files'],
      sort: -6,
    },
    children: [
      {
        path: '',
        name: 'files_page',
        meta: {
          title: 'route.files',
          activeMenu: 'files_page',
          permissions: ['files'],
        },
        component: () => import('@/views/files/index.vue'),
      },
    ],
  },
];

export default routes;
