<<<<<<< HEAD
const CACHE_NAME = 'escala-ponto-v17';
=======
const CACHE_NAME = 'escala-ponto-v11';
>>>>>>> parent of 3813660 (v2.1)
const ASSETS = [
  './index.html',
  './style.css',
  './script.js',
  './manifest.json',
  './imagem_ponto.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      return cachedResponse || fetch(event.request);
    })
  );
});