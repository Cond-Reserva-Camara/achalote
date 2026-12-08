var CACHE = 'portaria-v34';

var ASSETS = [
  './',
  './index.html',
  './data.json',
  './logo-reserva-camara.png',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './fonts/plus-jakarta-sans-latin.woff2'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key !== CACHE;
      }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function isAppRoute(url) {
  var path = new URL(url).pathname.replace(/\/+$/, '') || '/';
  return /\/quadra\/[^/]+$/i.test(path) || /\/quadra\/[^/]+\/lote\/[^/]+$/i.test(path);
}

function appShell() {
  return caches.match('./index.html').then(function (page) {
    if (page) return page;
    return fetch('./index.html', { cache: 'no-store' });
  });
}

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;

  if (event.request.mode === 'navigate' && isAppRoute(event.request.url)) {
    event.respondWith(appShell());
    return;
  }

  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(function (cached) {
      if (cached) return cached;
      return fetch(event.request, { cache: 'no-store' }).then(function (response) {
        if (event.request.mode === 'navigate' && (!response || !response.ok)) {
          return appShell();
        }
        if (response && response.ok && new URL(event.request.url).origin === self.location.origin) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put(event.request, copy);
          });
        }
        return response;
      }).catch(function () {
        if (event.request.mode === 'navigate') return appShell();
      });
    })
  );
});
