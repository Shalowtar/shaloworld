import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const pagePath = path.join(dist, 'game', 'minesweeper', 'index.html');
const outputPath = path.join(dist, 'offline', 'saomo.html');
const origin = 'https://shaloworld.pages.dev';

const MIME = {
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif'
};

async function readAsset(pathname) {
  const clean = decodeURIComponent(pathname).replace(/^\/+/, '');
  const file = path.join(dist, clean);
  if (!file.startsWith(dist + path.sep)) throw new Error('Invalid asset path: ' + pathname);
  return fs.readFile(file);
}

function mimeFor(pathname) {
  return MIME[path.extname(pathname).toLowerCase()] || 'application/octet-stream';
}

async function dataUri(pathname) {
  const bytes = await readAsset(pathname);
  return 'data:' + mimeFor(pathname) + ';base64,' + bytes.toString('base64');
}

async function inlineCssUrls(css, cssPath) {
  const refs = new Set();
  const re = /url\(([^)]+)\)/g;
  for (const match of css.matchAll(re)) {
    const ref = match[1].trim().replace(/^['"]|['"]$/g, '');
    if (!ref || ref.startsWith('#') || ref.startsWith('data:') || ref.startsWith('http:') || ref.startsWith('https:')) continue;
    refs.add(ref);
  }

  const resolved = new Map();
  await Promise.all(Array.from(refs).map(async (ref) => {
    const absolute = new URL(ref, origin + cssPath);
    if (absolute.origin !== origin) return;
    resolved.set(ref, await dataUri(absolute.pathname));
  }));

  return css.replace(re, function (full, raw) {
    const ref = raw.trim().replace(/^['"]|['"]$/g, '');
    const data = resolved.get(ref);
    return data ? 'url("' + data + '")' : full;
  });
}

async function inlineStylesheets(html) {
  const linkRe = /<link\b[^>]*rel=["']stylesheet["'][^>]*>/g;
  const matches = Array.from(html.matchAll(linkRe));
  for (const match of matches) {
    const hrefMatch = match[0].match(/href=["']([^"']+)["']/);
    if (!hrefMatch) continue;
    const href = hrefMatch[1];
    if (href.startsWith('http:') || href.startsWith('https:') || href.startsWith('//')) continue;
    const absolute = new URL(href, origin + '/game/minesweeper/');
    if (absolute.origin !== origin) continue;
    const css = await fs.readFile(path.join(dist, decodeURIComponent(absolute.pathname).replace(/^\/+/, '')), 'utf8');
    const inlined = await inlineCssUrls(css, absolute.pathname);
    html = html.replace(match[0], '<style data-portable-source="' + href + '">' + inlined + '</style>');
  }
  return html;
}

async function inlineImages(html) {
  const re = /<img\b[^>]*src=["']([^"']+)["'][^>]*>/g;
  const matches = Array.from(html.matchAll(re));
  for (const match of matches) {
    const src = match[1];
    if (src.startsWith('data:') || src.startsWith('http:') || src.startsWith('https:')) continue;
    const absolute = new URL(src, origin + '/game/minesweeper/');
    if (absolute.origin !== origin) continue;
    const data = await dataUri(absolute.pathname);
    html = html.replace(match[0], match[0].replace(src, data));
  }
  return html;
}

let html = await fs.readFile(pagePath, 'utf8');

html = html.replace(/<link\b[^>]*rel=["']preload["'][^>]*as=["']font["'][^>]*>/g, '');
html = await inlineStylesheets(html);
html = await inlineImages(html);
html = html.replace(
  /<span class="mode-note"[^>]*>离线：.*?<\/span>/,
  '<span class="mode-note">离线单文件：已内置样式和全部字体，复制到其他浏览器也能直接打开。</span>'
);

const iconMatch = html.match(/<link\b[^>]*rel=["']icon["'][^>]*>/);
if (iconMatch) {
  const hrefMatch = iconMatch[0].match(/href=["']([^"']+)["']/);
  if (hrefMatch) {
    const absolute = new URL(hrefMatch[1], origin + '/game/minesweeper/');
    if (absolute.origin === origin) {
      const data = await dataUri(absolute.pathname);
      html = html.replace(iconMatch[0], iconMatch[0].replace(hrefMatch[1], data));
    }
  }
}

html = html.replace('</head>', '<meta name="offline-build" content="Shaloworld portable offline"></head>');
html = html.replace(/href="\/[^"]*"/g, 'href="#"');

await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, html);
console.log('portable offline page:', path.relative(root, outputPath), (html.length / 1024 / 1024).toFixed(2) + ' MB');
