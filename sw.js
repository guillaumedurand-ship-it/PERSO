// Chemins relatifs à l'emplacement de sw.js : le site fonctionne hors ligne
// qu'il soit servi à la racine ou sous un sous-dossier (GitHub Pages).
const CACHE_NAME = 'gevraisiere-v9';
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
  './img/favicon-32.png',
  './img/icons.svg'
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

// Deux stratégies selon le type de fichier :
// - Pages, scripts, styles, manifeste : RÉSEAU D'ABORD. Avec une connexion,
//   on affiche toujours la dernière version publiée (dès la 1re ouverture).
//   Sans réseau, ou si le réseau ne répond pas en 4 s (campagne, une barre),
//   on affiche la copie enregistrée.
// - Images : CACHE D'ABORD (elles changent rarement), mises à jour en fond.
// Les requêtes vers d'autres domaines (API météo, Google Maps) ne passent pas
// par le cache : une météo périmée affichée hors ligne serait trompeuse.
const NETWORK_TIMEOUT_MS = 4000;

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isImage = request.destination === 'image' || /\.(png|jpe?g|webp|svg|ico)$/i.test(url.pathname);
  event.respondWith(isImage ? cacheFirst(request) : networkFirst(request));
});

// Télécharge depuis le réseau en revalidant le cache HTTP du navigateur
// (GitHub Pages le garde 10 min) et enregistre la copie pour le hors ligne.
function fetchAndStore(request) {
  return fetch(request.url, { cache: 'no-cache', credentials: 'same-origin' }).then((response) => {
    if (response && response.ok) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
    }
    return response;
  });
}

function networkFirst(request) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (response) => { if (!settled && response) { settled = true; resolve(response); } };
    const fallback = () => caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      if (request.mode === 'navigate') return caches.match('./index.html');
      return undefined;
    });

    const network = fetchAndStore(request);
    network.then(finish).catch(() => fallback().then((cached) => finish(cached || Response.error())));

    // Réseau trop lent : on montre la copie enregistrée, la nouvelle version
    // continue de se télécharger pour la prochaine ouverture.
    setTimeout(() => {
      if (settled) return;
      fallback().then((cached) => {
        if (cached) finish(cached);
        else network.then(finish).catch(() => finish(Response.error()));
      });
    }, NETWORK_TIMEOUT_MS);
  });
}

function cacheFirst(request) {
  return caches.match(request, { ignoreSearch: true }).then((cached) => {
    const network = fetchAndStore(request).catch(() => cached || Response.error());
    return cached || network;
  });
}
