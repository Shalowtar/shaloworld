const CACHE_PREFIX = 'shaloworld-offline-';
const CACHE_NAME = CACHE_PREFIX + 'v2-2026-12-01';
const GAME_PAGE = '/game/minesweeper/';
const GAME_HOME = '/game/';
const FONT_CSS = '/fonts/wenkai/lxgwwenkai-regular.css';
const CORE_ASSETS = [
  GAME_HOME,
  GAME_PAGE,
  '/icon.svg',
  '/images/games/minesweeper.svg',
];

function isAssetPath(pathname) {
  return pathname.startsWith('/_astro/')
    || pathname.startsWith('/fonts/')
    || pathname.startsWith('/images/games/')
    || pathname === '/icon.svg';
}

function isGamePagePath(pathname) {
  return pathname === GAME_PAGE
    || pathname === GAME_PAGE.slice(0, -1)
    || pathname === '/game/minesweeper/index.html';
}

function isGameHomePath(pathname) {
  return pathname === GAME_HOME
    || pathname === GAME_HOME.slice(0, -1)
    || pathname === '/game/index.html';
}

async function putUrl(cache, url) {
  const response = await fetch(new Request(url, { cache: 'reload' }));
  if (!response.ok) throw new Error('Cache request failed: ' + url);
  await cache.put(new Request(url), response);
}

function extractAssetUrls(html, baseUrl) {
  const urls = new Set();
  const re = /(?:href|src)="([^"]+)"/g;
  for (const match of html.matchAll(re)) {
    const raw = match[1];
    if (!raw || raw.startsWith('#') || raw.startsWith('data:') || raw.startsWith('mailto:')) continue;
    let url;
    try {
      url = new URL(raw, baseUrl);
    } catch {
      continue;
    }
    if (url.origin !== self.location.origin || !isAssetPath(url.pathname)) continue;
    urls.add(url.href);
  }
  return Array.from(urls);
}

async function cacheHtmlAssets(cache, html, baseUrl) {
  const urls = extractAssetUrls(html, baseUrl);
  await Promise.allSettled(urls.map((url) => putUrl(cache, url).catch(() => null)));
}

async function cacheFontCss(cache) {
  const cssUrl = new URL(FONT_CSS, self.location.origin).href;
  const response = await fetch(new Request(cssUrl, { cache: 'reload' }));
  if (!response.ok) return null;
  const text = await response.clone().text();
  await cache.put(new Request(cssUrl), response);
  return { cssUrl, text };
}

async function cacheFonts(cache) {
  const fontCss = await cacheFontCss(cache);
  if (!fontCss) return;
  const urls = [];
  for (const match of fontCss.text.matchAll(/url\(([^)]+)\)/g)) {
    let raw = match[1].trim().replace(/^['"]|['"]$/g, '');
    if (!raw || raw.startsWith('data:')) continue;
    try {
      const url = new URL(raw, fontCss.cssUrl);
      if (url.origin === self.location.origin) urls.push(url.href);
    } catch {
      // 忽略解析不了的字体地址
    }
  }
  await Promise.allSettled(urls.map((url) => putUrl(cache, url).catch(() => null)));
}

async function cachePage(cache, pagePath) {
  const pageUrl = new URL(pagePath, self.location.origin).href;
  const response = await fetch(new Request(pageUrl, { cache: 'reload' }));
  if (!response.ok) throw new Error('Cache page failed: ' + pagePath);
  const html = await response.clone().text();
  await cache.put(new Request(pageUrl), response);
  await cacheHtmlAssets(cache, html, pageUrl);
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(CORE_ASSETS.map((url) => putUrl(cache, new URL(url, self.location.origin).href).catch(() => null)));
    await Promise.allSettled([
      cachePage(cache, GAME_PAGE),
      cachePage(cache, GAME_HOME),
      cacheFontCss(cache),
    ]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
    const cache = await caches.open(CACHE_NAME);
    await cacheFonts(cache).catch(() => null);
  })());
});

async function networkFirstPage(event, request, cacheKey) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (!response || !response.ok) throw new Error('Page request failed');
    await cache.put(new Request(cacheKey), response.clone());
    if ((response.headers.get('content-type') || '').includes('text/html')) {
      const htmlPromise = response.clone().text()
        .then((html) => cacheHtmlAssets(cache, html, new URL(cacheKey, self.location.origin).href))
        .catch(() => null);
      event.waitUntil(htmlPromise);
    }
    return response;
  } catch {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
    throw new Error('Offline page cache miss');
  }
}

async function cacheFirstAsset(event, request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) {
    event.waitUntil(cache.put(request, response.clone()).catch(() => null));
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    if (isGamePagePath(url.pathname)) {
      event.respondWith(networkFirstPage(event, request, GAME_PAGE));
      return;
    }
    if (isGameHomePath(url.pathname)) {
      event.respondWith(networkFirstPage(event, request, GAME_HOME));
    }
    return;
  }

  if (isAssetPath(url.pathname)) {
    event.respondWith(cacheFirstAsset(event, request));
  }
});
