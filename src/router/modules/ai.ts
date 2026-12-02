import { RouteRecordRaw } from 'vue-router';
import { Layout } from '@/router/constant';
import { ChatbubblesOutline } from '@vicons/ionicons5';
import { renderIcon } from '@/utils/index';

/**
 * 旧 Ace 侧边栏的 AI 分组（对应 ace/modules/ai/**）。
 * <p>
 * 旧页有三个子菜单 (DeepSeek / Opencode / MiniMax)，MiniMax 完成度最高，
 * 先只迁 MiniMax；其余两项等用户 review 后再补，避免出现点进去是空壳的死链。
 */
const routes: Array<RouteRecordRaw> = [
  {
    path: '/ai',
    name: 'ai',
    component: Layout,
    redirect: '/ai/minimax',
    meta: {
      title: 'route.ai',
      icon: renderIcon(ChatbubblesOutline),
      sort: -9,
      // 强制保留 AI 这一层父菜单(否则只有 MiniMax 一个子路由时会被扁平化)
      alwaysShow: true,
    },
    children: [
      {
        path: 'minimax',
        name: 'ai_minimax',
        meta: {
          title: 'route.ai_minimax',
          permissions: ['ai_minimax'],
        },
        component: () => import('@/views/ai/minimax/index.vue'),
      },
    ],
  },
];

export default routes;
