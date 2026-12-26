// 승원·유진 자산·가계부 v4.2 — Network-First PWA Service Worker
// Firebase 실시간 동기화 및 주식·환율·코인 실시간 API는 절대 캐시하지 않고 항상 최신 네트워크로 직결합니다.
const CACHE_NAME = 'sw-yj-asset-ledger-pwa-v4.2';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(SHELL_ASSETS).catch(function () {});
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (k) {
          if (k !== CACHE_NAME) return caches.delete(k);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (!req || req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }

  // Strictly bypass all cross-origin APIs (Firebase Realtime DB, Naver/Yahoo/Binance/FX/CORS relays, CDNs with dynamic data)
  if (url.origin !== self.location.origin) {
    return;
  }

  // Network-First for same-origin HTML, manifest, and icons so future GitHub updates reflect immediately without stale cache
  event.respondWith(
    fetch(req).then(function (networkResp) {
      if (networkResp && networkResp.status === 200) {
        const clone = networkResp.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put(req, clone).catch(function () {});
        });
      }
      return networkResp;
    }).catch(function () {
      return caches.match(req).then(function (cached) {
        return cached || caches.match('./index.html');
      });
    })
  );
});
