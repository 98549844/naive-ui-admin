import { RouteRecordRaw } from 'vue-router';
import { Layout } from '@/router/constant';
import { aceIcon } from '@/utils/aceIcon';

/**
 * 旧 Ace 的 Media 菜单（/ace/media.html）：Dropzone 上传视频 + FFmpeg 切 m3u8 + 视频墙，
 * 点缩略图进 /ace/play.html?playId= 播放。迁移版列表走 n-upload，播放页用 hls.js 接管 m3u8。
 */
const routes: Array<RouteRecordRaw> = [
  {
    path: '/media',
    name: 'media',
    component: Layout,
    meta: {
      title: 'route.media',
      isRoot: true,
      activeMenu: 'media_page',
      icon: aceIcon('\uf03d'),
      permissions: ['media'],
      sort: -4,
    },
    children: [
      {
        path: '',
        name: 'media_page',
        meta: {
          title: 'route.media',
          activeMenu: 'media_page',
          permissions: ['media'],
        },
        component: () => import('@/views/media/index.vue'),
      },
      {
        // 旧页 /ace/play.html?playId=...；播放页不占菜单，但面包屑沿用 Media
        path: 'play',
        name: 'media_play',
        meta: {
          title: 'route.media',
          activeMenu: 'media_page',
          permissions: ['media'],
          hidden: true,
          noKeepAlive: true,
        },
        component: () => import('@/views/media/play.vue'),
      },
    ],
  },
];

export default routes;
