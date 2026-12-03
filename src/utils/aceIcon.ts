import { h } from 'vue';
import { NIcon } from 'naive-ui';

/**
 * 侧栏菜单图标统一改用旧 Ace Admin 的 FontAwesome 4.5 字体渲染。
 * <p>
 * 旧项目 templates/ace/pb-pages/nav-list.html 的菜单图标都是 fa-* 实心字形（fa-leaf、fa-calendar、
 * fa-folder-open ...），和左侧品牌叶子用的是同一套字体；这里复用同一份字体文件（assets/fonts），
 * 只把字形码点传进来即可。颜色不在这里写死，仍由 naive 的 Menu 主题变量（itemIconColorInverted）控制。
 */
export function aceIcon(glyph: string, size = 18) {
  return () =>
    h(NIcon, { size }, {
      default: () => h('i', { class: 'ace-fa', innerHTML: glyph }),
    });
}
