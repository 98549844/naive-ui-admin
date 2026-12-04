/**
 * 旧页 newIssue / detail 用的 Editor.md 编辑器。
 * 资源来自 npm 依赖 `editor.md`（见 build/vite/plugin/editorMd.ts），
 * 通过 /editor-assets/ 前缀直出；jQuery 仍是旧站的 2.1.4 静态文件（editormd 依赖全局 jQuery）。
 */
type AnyFn = (...args: unknown[]) => unknown;

declare global {
  interface Window {
    editormd?: AnyFn;
    jQuery?: unknown;
    $?: unknown;
    imageUploadedId?: string[];
  }
}

const ASSETS = {
  css: '/editor-assets/css/editormd.min.css',
  editormd: '/editor-assets/editormd.min.js',
};

let loader: Promise<void> | null = null;

/** 与 utils/http/alova 一致：token 存在 localStorage/sessionStorage 的 ACCESS-TOKEN 里，请求头键名为 satoken */
export function getAuthToken(): string {
  for (const store of [window.localStorage, window.sessionStorage]) {
    const raw = store.getItem('ACCESS-TOKEN');
    if (!raw) {
      continue;
    }
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.value) {
        return parsed.value;
      }
    } catch {
      return raw;
    }
  }
  return '';
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src;
    el.onload = () => resolve();
    el.onerror = () => reject(new Error('加载脚本失败: ' + src));
    document.head.appendChild(el);
  });
}

function loadStyle(href: string): Promise<void> {
  return new Promise((resolve) => {
    if (document.querySelector(`link[href="${href}"]`)) {
      resolve();
      return;
    }
    const el = document.createElement('link');
    el.rel = 'stylesheet';
    el.href = href;
    el.onload = () => resolve();
    el.onerror = () => resolve();
    document.head.appendChild(el);
  });
}

/**
 * editor.md 依赖全局 jQuery（它自己往 $.fn 上挂插件）。
 * jquery 走 npm 依赖（2.1.4，与旧站同版本），不再手抄 min.js：
 * 动态 import 后挂到 window.jQuery / window.$，再加载 editormd。
 */
async function ensureJQuery(): Promise<void> {
  if (window.jQuery) {
    return;
  }
  const mod: any = await import('jquery');
  const jq = mod?.default ?? mod;
  window.jQuery = jq;
  window.$ = jq;
}

export function loadEditormd(): Promise<void> {
  if (window.editormd) {
    return Promise.resolve();
  }
  if (loader) {
    return loader;
  }
  loader = (async () => {
    await loadStyle(ASSETS.css);
    await ensureJQuery();
    // editor.md 的图片上传走它内部的 jQuery.ajax，SPA 没有 HttpSession，
    // 必须把 sa-token 请求头挂到 jQuery 的默认头上，否则后端取不到登录用户。
    const $ = window.jQuery as { ajaxSetup?: (opts: Record<string, unknown>) => void } | undefined;
    const token = getAuthToken();
    if ($?.ajaxSetup && token) {
      $.ajaxSetup({ headers: { satoken: token } });
    }
    if (!window.editormd) {
      await loadScript(ASSETS.editormd);
    }
  })();
  return loader;
}
