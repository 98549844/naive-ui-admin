import { RouteRecordRaw } from 'vue-router';
import { Layout } from '@/router/constant';
import { HomeOutline, PersonOutline, LeafOutline } from '@vicons/ionicons5';
import { renderIcon } from '@/utils/index';

/**
 * 旧 Ace Admin 外壳的三级首页菜单（对应 ace/index.html、ace/introduction.html、ace/modules/features/index.html）。
 * <p>
 * isRoot: true 让每个路由在菜单里只显示一个平铺项，与旧侧边栏的三条独立菜单一致；
 * 其余 demo 菜单保持原样，便于对比 review。
 */
const routes: Array<RouteRecordRaw> = [
  {
    path: '/index',
    name: 'ace_index',
    component: Layout,
    meta: {
      title: 'route.ace_index',
      isRoot: true,
      activeMenu: 'ace_index_page',
      icon: renderIcon(HomeOutline),
      permissions: ['ace_index'],
      sort: -12,
    },
    children: [
      {
        path: '',
        name: 'ace_index_page',
        meta: {
          title: 'route.ace_index',
          activeMenu: 'ace_index_page',
          permissions: ['ace_index'],
        },
        component: () => import('@/views/ace/index.vue'),
      },
    ],
  },
  {
    path: '/introduction',
    name: 'ace_introduction',
    component: Layout,
    meta: {
      title: 'route.ace_introduction',
      isRoot: true,
      activeMenu: 'ace_introduction_page',
      icon: renderIcon(PersonOutline),
      permissions: ['ace_introduction'],
      sort: -11,
    },
    children: [
      {
        path: '',
        name: 'ace_introduction_page',
        meta: {
          title: 'route.ace_introduction',
          activeMenu: 'ace_introduction_page',
          permissions: ['ace_introduction'],
        },
        component: () => import('@/views/ace/introduction.vue'),
      },
    ],
  },
  {
    path: '/features',
    name: 'ace_features',
    component: Layout,
    meta: {
      title: 'route.ace_features',
      isRoot: true,
      activeMenu: 'ace_features_page',
      icon: renderIcon(LeafOutline),
      permissions: ['ace_features'],
      sort: -10,
    },
    children: [
      {
        path: '',
        name: 'ace_features_page',
        meta: {
          title: 'route.ace_features',
          activeMenu: 'ace_features_page',
          permissions: ['ace_features'],
        },
        component: () => import('@/views/ace/features.vue'),
      },
    ],
  },
];

export default routes;
