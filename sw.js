const CACHE = 'comptracker-v65';
const ASSETS = ['./', './index.html', './styles.css', './data-usage.js', './data-source.js', './html-source.js', './app.js', './manifest.webmanifest', './icon.svg', './apple-touch-icon.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  // `reload` skips the browser's HTTP cache so the offline copy is the version just deployed.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))));
  self.clients.claim();
});

// Cache first: the app opens straight from the copy saved at install instead of waiting on the
// network, so a launch shows the splash (or the app) at once even on a slow connection.
// Updates arrive as a new service worker: every change users would notice bumps CACHE, so the
// browser installs the new version in the background and app.js reloads onto it once idle (see
// setupServiceWorker). A change shipped without a bump never reaches installed apps.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request, { ignoreSearch: request.mode === 'navigate' });
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) event.waitUntil(cache.put(request, response.clone()));
      return response;
    }),
  );
});
