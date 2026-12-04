import fs from 'fs';
import path from 'path';
import type { Plugin } from 'vite';

/**
 * Editor.md 资源直出：不从旧站手抄 static 文件，直接用 npm 依赖 `editor.md`（1.5.0）。
 *
 * editormd 是 2015 年的 jQuery 插件，运行时会按 `path` 配置自己去拼 URL 拉
 * `lib/`、`plugins/`、`fonts/`、`images/`、`languages/`、`css/`，不是 ESM，
 * 所以不能 `import` 进 bundle，只能以静态目录形式挂在固定前缀下：
 *  - dev: 用中间件把 /editor-assets/* 映射到 node_modules/editor.md/*
 *  - build: 把这些目录从 node_modules 同步进 dist/editor-assets
 */
const PREFIX = '/editor-assets/';
/** 只同步运行时真正会请求的目录，跳过 docs/tests/src/examples/scss */
const COPY_ENTRIES = [
  'editormd.min.js',
  'editormd.min.css',
  'css',
  'fonts',
  'images',
  'lib',
  'languages',
  'plugins',
];

const MIME: Record<string, string> = {
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
  '.otf': 'font/otf',
  '.map': 'application/json; charset=utf-8',
};

export function editorMdAssets(): Plugin {
  const pkgDir = path.resolve(process.cwd(), 'node_modules/editor.md');

  return {
    name: 'ace:editor-md-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url || '';
        if (!url.startsWith(PREFIX)) {
          next();
          return;
        }
        const rel = decodeURIComponent(url.slice(PREFIX.length).split('?')[0]);
        const file = path.resolve(pkgDir, rel);
        // 防目录穿越
        if (!file.startsWith(pkgDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
          next();
          return;
        }
        res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream');
        res.setHeader('Cache-Control', 'no-cache');
        fs.createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      const outDir = path.resolve(process.cwd(), 'dist/editor-assets');
      fs.mkdirSync(outDir, { recursive: true });
      for (const entry of COPY_ENTRIES) {
        const from = path.join(pkgDir, entry);
        if (fs.existsSync(from)) {
          fs.cpSync(from, path.join(outDir, entry), { recursive: true });
        }
      }
    },
  };
}
