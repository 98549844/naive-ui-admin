import { RouteRecordRaw } from 'vue-router';
import { Layout } from '@/router/constant';
import { aceIcon } from '@/utils/aceIcon';

/**
 * 旧 Ace 的 PDF 菜单（/ace/pdf.html）：页面上只有一行 "PDF tools" 标题，
 * 正文 col-xs-12 为空（旧 PdfController 的 /ace/pdf/getPdf.html 是独立下载出口，菜单里没入口）。
 * 迁移版照旧只保留标题，等真有 PDF 需求再补内容。
 */
const routes: Array<RouteRecordRaw> = [
  {
    path: '/pdf',
    name: 'pdf',
    component: Layout,
    meta: {
      title: 'route.pdf',
      isRoot: true,
      activeMenu: 'pdf_page',
      icon: aceIcon('\uf1c1'),
      permissions: ['pdf'],
      sort: -3,
    },
    children: [
      {
        path: '',
        name: 'pdf_page',
        meta: {
          title: 'route.pdf',
          activeMenu: 'pdf_page',
          permissions: ['pdf'],
        },
        component: () => import('@/views/pdf/index.vue'),
      },
    ],
  },
];

export default routes;
