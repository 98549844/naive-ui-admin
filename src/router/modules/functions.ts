import { RouteRecordRaw } from 'vue-router';
import { Layout } from '@/router/constant';
import { aceIcon } from '@/utils/aceIcon';

/**
 * 旧 Ace 的 Functions 菜单（nav-list.html #functions，glyphicon-cog）：
 * - /ace/functions/webflux/typeEffect.html -> modules/functions/webflux.html
 * - /ace/functions/rateLimiter.html        -> modules/functions/ratelimiter.html
 * - /ace/functions/echart.html             -> modules/functions/echart.html
 * 后端沿用 WebFluxRestController / RateLimiterRestController / EChartRestController。
 */
const routes: Array<RouteRecordRaw> = [
  {
    path: '/functions',
    name: 'functions',
    component: Layout,
    redirect: '/functions/webflux',
    meta: {
      title: 'route.functions',
      icon: aceIcon('\uf013'),
      permissions: ['functions'],
      sort: -1.7,
      // 旧站是 Functions 父菜单 + 三个子菜单，保留这一层
      alwaysShow: true,
    },
    children: [
      {
        path: 'webflux',
        name: 'functions_webflux',
        meta: {
          title: 'route.functions_webflux',
          permissions: ['functions'],
        },
        component: () => import('@/views/functions/webflux.vue'),
      },
      {
        path: 'rate-limiter',
        name: 'functions_rate_limiter',
        meta: {
          title: 'route.functions_rate_limiter',
          permissions: ['functions'],
        },
        component: () => import('@/views/functions/rateLimiter.vue'),
      },
      {
        path: 'echart',
        name: 'functions_echart',
        meta: {
          title: 'route.functions_echart',
          permissions: ['functions'],
        },
        component: () => import('@/views/functions/echart.vue'),
      },
    ],
  },
];

export default routes;
