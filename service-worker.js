const CACHE = 'tool-share-v1';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './src/app.js',
  './src/domain/tool.js',
  './src/domain/request.js',
  './src/domain/user.js',
  './src/storage/localStorage.js',
  './src/ui/render.js',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request))
  );
});
