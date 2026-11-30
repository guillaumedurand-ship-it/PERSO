// Chemins relatifs à l'emplacement de sw.js : le site fonctionne hors ligne
// qu'il soit servi à la racine ou sous un sous-dossier (GitHub Pages).
const CACHE_NAME = 'gevraisiere-v6';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './checkout-options.html',
  './gevraisiere.html',
  './checkout-quizz.html',
  './chat-mode.html',
  './tourism.html',
  './histoire.html',
  './brand.css',
  './site.js',
  './checklist-data.js',
  './garden-weather.js',
  './manifest.webmanifest',
  './img/hero.jpg',
  './img/logo-lockup.png',
  './img/logo-lockup-light.png',
  './img/deer.png',
  './img/deer-light.png',
  './img/icon-192.png',
  './img/icon-512.png',
  './img/icon-maskable-512.png',
  './img/apple-touch-icon.png',
  './img/favicon-32.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// Stale-while-revalidate pour les fichiers du site.
// Les requêtes vers d'autres domaines (API météo, Google Maps) ne passent pas
// par le cache : une météo périmée affichée hors ligne serait trompeuse.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => {
          if (cached) return cached;
          if (request.mode === 'navigate') return caches.match('./index.html');
          return Response.error();
        });
      return cached || network;
    })
  );
});
