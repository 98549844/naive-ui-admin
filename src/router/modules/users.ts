import { RouteRecordRaw } from 'vue-router';
import { Layout } from '@/router/constant';
import { aceIcon } from '@/utils/aceIcon';

/**
 * 旧 Ace 的「用户管理」菜单（nav-list.html #userMenu，fa-users，badge 4）：
 * 用户列表 / 角色列表 / 权限列表 / 菜单管理，四个子页都挂在这一组下。
 */
const routes: Array<RouteRecordRaw> = [
  {
    path: '/users',
    name: 'users',
    component: Layout,
    meta: {
      title: 'route.users',
      isRoot: true,
      activeMenu: 'users_list',
      icon: aceIcon('\uf0c0'),
      permissions: ['users'],
      sort: -2.8,
    },
    children: [
      {
        path: '',
        name: 'users_list',
        meta: {
          title: 'route.users_list',
          activeMenu: 'users_list',
          permissions: ['users'],
        },
        component: () => import('@/views/users/index.vue'),
      },
      {
        path: 'roles',
        name: 'roles_list',
        meta: {
          title: 'route.roles_list',
          activeMenu: 'roles_list',
          permissions: ['roles'],
        },
        component: () => import('@/views/roles/index.vue'),
      },
      {
        path: 'permissions',
        name: 'permissions_list',
        meta: {
          title: 'route.permissions_list',
          activeMenu: 'permissions_list',
          permissions: ['permissions'],
        },
        component: () => import('@/views/permissions/index.vue'),
      },
      {
        // 旧站 /ace/users/profile.html/{userId}，列表页铅笔按钮跳这里
        path: 'profile/:userId',
        name: 'users_profile',
        meta: {
          title: 'route.users_profile',
          activeMenu: 'users_list',
          permissions: ['users'],
          hidden: true,
          noKeepAlive: true,
        },
        component: () => import('@/views/users/profile.vue'),
      },
      {
        path: 'menu',
        name: 'menu_list',
        meta: {
          title: 'route.menu_list',
          activeMenu: 'menu_list',
          permissions: ['menu'],
        },
        component: () => import('@/views/menu/index.vue'),
      },
    ],
  },
];

export default routes;
