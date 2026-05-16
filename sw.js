const CACHE_NAME = 'smartfocus-v1';
const ASSETS = [
  './',
  './index.html',
  './app.html',
  './history.html',
  './settings.html',
  './parent.html',
  './css/global.css',
  './css/home.css',
  './css/app.css',
  './css/history.css',
  './css/settings.css',
  './css/parent.css',
  './js/i18n.js',
  './js/storage.js',
  './js/camera.js',
  './js/face-tracker.js',
  './js/pose-tracker.js',
  './js/focus-engine.js',
  './js/pomodoro.js',
  './js/alarm.js',
  './js/battery-saver.js',
  './js/app-core.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Skip non-GET and external requests
  if (event.request.method !== 'GET') return;
  if (event.request.url.includes('cdn.jsdelivr.net') || 
      event.request.url.includes('storage.googleapis.com') ||
      event.request.url.includes('fonts.googleapis.com') ||
      event.request.url.includes('fonts.gstatic.com')) {
    // Network-first for CDN resources (models, fonts)
    event.respondWith(
      fetch(event.request).catch(() => caches.match(event.request))
    );
    return;
  }

  // Cache-first for local assets
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
