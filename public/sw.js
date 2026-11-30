const CACHE_PREFIX = 'shaloworld-offline-';
const CACHE_NAME = CACHE_PREFIX + 'v3-2026-12-01';
const GAME_PAGE = '/game/minesweeper/';
const GAME_HOME = '/game/';
const FONT_CSS = '/fonts/wenkai/lxgwwenkai-regular.css';
const EXTRA_ASSETS = ['/icon.svg', '/images/games/minesweeper.svg'];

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

function absolutePath(path) {
  return new URL(path, self.location.origin).href;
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
  return urls;
}

function extractFontUrls(cssText, cssUrl) {
  const urls = new Set();
  for (const match of cssText.matchAll(/url\(([^)]+)\)/g)) {
    let raw = match[1].trim().replace(/^['"]|['"]$/g, '');
    if (!raw || raw.startsWith('data:')) continue;
    try {
      const url = new URL(raw, cssUrl);
      if (url.origin === self.location.origin) urls.add(url.href);
    } catch {
      // 忽略解析不了的字体地址
    }
  }
  return urls;
}

async function collectGameAssets(cache) {
  const pageUrl = absolutePath(GAME_PAGE);
  const pageResponse = await fetch(new Request(pageUrl, { cache: 'reload' }));
  if (!pageResponse.ok) throw new Error('游戏页面下载失败');
  const pageHtml = await pageResponse.clone().text();
  await cache.put(new Request(pageUrl), pageResponse);

  const urls = extractAssetUrls(pageHtml, pageUrl);

  // 游戏列表页也顺手存一份，返回游戏页时不用联网
  try {
    const homeUrl = absolutePath(GAME_HOME);
    const homeResponse = await fetch(new Request(homeUrl, { cache: 'reload' }));
    if (homeResponse.ok) {
      const homeHtml = await homeResponse.clone().text();
      await cache.put(new Request(homeUrl), homeResponse);
      for (const url of extractAssetUrls(homeHtml, homeUrl)) urls.add(url);
    }
  } catch {
    // 游戏列表页失败不影响游戏页离线
  }

  const fontCssUrl = absolutePath(FONT_CSS);
  const fontCssResponse = await fetch(new Request(fontCssUrl, { cache: 'reload' }));
  if (fontCssResponse.ok) {
    const fontCssText = await fontCssResponse.clone().text();
    await cache.put(new Request(fontCssUrl), fontCssResponse);
    for (const url of extractFontUrls(fontCssText, fontCssUrl)) urls.add(url);
  }

  for (const path of EXTRA_ASSETS) urls.add(absolutePath(path));

  return { pageUrl, urls: Array.from(urls) };
}

function report(port, payload) {
  if (!port) return;
  try {
    port.postMessage(payload);
  } catch {
    // 页面已经关掉，不用管
  }
}

async function cacheGame(port) {
  report(port, { type: 'progress', phase: 'prepare' });
  const cache = await caches.open(CACHE_NAME);
  const { pageUrl, urls } = await collectGameAssets(cache);
  const total = urls.length;
  let done = 0;
  let index = 0;

  report(port, { type: 'progress', phase: 'download', done, total });

  async function worker() {
    while (true) {
      const position = index;
      index += 1;
      if (position >= urls.length) return;
      try {
        await putUrl(cache, urls[position]);
      } catch {
        // 单个字体/资源失败不阻断整个离线包
      }
      done += 1;
      report(port, { type: 'progress', phase: 'download', done, total });
    }
  }

  const workers = [];
  for (let i = 0; i < Math.min(6, urls.length); i += 1) {
    workers.push(worker());
  }
  await Promise.all(workers);

  const pageCached = await cache.match(pageUrl);
  const keys = await cache.keys();
  const hasCss = keys.some((key) => key.url.includes('/_astro/'));
  if (!pageCached || !hasCss) throw new Error('离线包不完整');
  return { total };
}

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type !== 'CACHE_GAME') return;
  const port = event.ports && event.ports[0];
  if (!port) return;
  event.waitUntil((async () => {
    try {
      const result = await cacheGame(port);
      report(port, { type: 'ready', total: result.total });
    } catch (error) {
      report(port, { type: 'error', message: String(error && error.message ? error.message : error) });
    }
  })());
});

// 页面联网时不用缓存；断网时只读已经明确下载好的离线包
async function networkFirstPage(request, cacheKey) {
  const cache = await caches.open(CACHE_NAME);
  try {
    return await fetch(request);
  } catch {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
    throw new Error('Offline page cache miss');
  }
}

async function cacheFirstAsset(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  return fetch(request);
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    if (isGamePagePath(url.pathname)) {
      event.respondWith(networkFirstPage(request, GAME_PAGE));
      return;
    }
    if (isGameHomePath(url.pathname)) {
      event.respondWith(networkFirstPage(request, GAME_HOME));
    }
    return;
  }

  if (isAssetPath(url.pathname)) {
    event.respondWith(cacheFirstAsset(request));
  }
});
