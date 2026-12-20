// Local preview: the README in light and dark, side by side, at GitHub's
// README width. Reads README.md, so it shows exactly what will be pushed.
//   node profile/preview.mjs  ->  http://localhost:4173
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { extname, normalize, join } from 'node:path';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const PORT = Number(process.env.PORT) || 4173;

// <picture><source ... srcset="DARK"><img src="LIGHT" ...></picture>
const PICTURE = /<picture><source media="\(prefers-color-scheme: dark\)" srcset="([^"]+)"><img src="([^"]+)"([^>]*)><\/picture>/g;

function page() {
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const light = readme.replace(PICTURE, (_, dark, src, rest) => `<img src="${src}"${rest}>`);
  const dark = readme.replace(PICTURE, (_, darkSrc, src, rest) => `<img src="${darkSrc}"${rest}>`);
  const column = (mode, html) => `
    <section class="${mode}">
      <h2>${mode} mode</h2>
      <div class="readme">${html}</div>
    </section>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Profile README preview</title>
<style>
  body { margin: 0; font: 14px/1.5 -apple-system, "Segoe UI", sans-serif; background: #f6f8fa; }
  header { padding: 14px 24px; display: flex; gap: 16px; align-items: center; border-bottom: 1px solid #d0d7de; background: #fff; }
  header button { font: inherit; padding: 4px 12px; border: 1px solid #d0d7de; border-radius: 6px; background: #f6f8fa; cursor: pointer; }
  main { display: flex; flex-wrap: wrap; gap: 24px; padding: 24px; justify-content: center; }
  section { border-radius: 8px; padding: 16px 24px 24px; border: 1px solid; }
  section h2 { margin: 0 0 12px; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: .05em; }
  .light { background: #ffffff; color: #1f2328; border-color: #d0d7de; }
  .dark { background: #0d1117; color: #e6edf3; border-color: #30363d; }
  /* GitHub's profile README content width */
  .readme { width: 830px; }
  .readme p { margin: 0 0 8px; text-align: center; }
  .readme img { vertical-align: top; }
</style></head>
<body>
<header><strong>Profile README preview</strong><span>Width 830px, like the README on your GitHub profile.</span>
<button onclick="document.querySelectorAll('img').forEach(i=>{const s=i.src.split('?')[0];i.src=s+'?'+Date.now()})">Replay animations</button></header>
<main>${column('light', light)}${column('dark', dark)}</main>
</body></html>`;
}

const TYPES = { '.svg': 'image/svg+xml', '.html': 'text/html; charset=utf-8' };

createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (url === '/') {
    res.writeHead(200, { 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-store' });
    return res.end(page());
  }
  const file = normalize(join(ROOT, url));
  if (!file.startsWith(join(ROOT, 'profile', 'cards')) || !existsSync(file)) {
    res.writeHead(404);
    return res.end('Not found');
  }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(readFileSync(file));
}).listen(PORT, () => console.log(`Preview: http://localhost:${PORT}`));
