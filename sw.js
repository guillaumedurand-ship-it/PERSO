// Chemins relatifs à l'emplacement de sw.js : le site fonctionne hors ligne
// qu'il soit servi à la racine ou sous un sous-dossier (GitHub Pages).
const CACHE_NAME = 'gevraisiere-v13';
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
  './img/icons.svg',
  './img/cadastre-1838.jpg',
  './img/cadastre-1838-gevresiere.jpg',
  './rando.html',
  './rando.js',
  './rando-data.js',
  './rando/boucle-gevraisiere.gpx',
  './vendor/leaflet/leaflet.js',
  './vendor/leaflet/leaflet.css',
  './vendor/leaflet/images/layers.png',
  './vendor/leaflet/images/layers-2x.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      // cache: 'reload' : on télécharge depuis le serveur, jamais depuis le cache
      // du navigateur (qui pourrait encore contenir l'ancienne version).
      .then((cache) => cache.addAll(ASSETS_TO_CACHE.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      // On garde le cache des tuiles de carte (enregistré depuis la page Balade)
      .then((names) => Promise.all(names.filter((n) => n !== CACHE_NAME && n !== TILE_CACHE).map((n) => caches.delete(n))))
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
const TILE_CACHE = 'gevraisiere-tiles-v1';
const TILE_HOST = 'data.geopf.fr';

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Tuiles de carte IGN : depuis le cache si elles y sont (carte hors ligne),
  // sinon depuis le réseau, en les gardant pour la prochaine fois.
  if (url.hostname === TILE_HOST) {
    event.respondWith(caches.open(TILE_CACHE).then((cache) => cache.match(request.url).then((hit) => hit || fetch(request).then((res) => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(request.url, res.clone());
      return res;
    }))));
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Le fichier d'icônes (SVG) évolue avec le site : il suit la règle « réseau d'abord ».
  const isImage = /\.(png|jpe?g|webp|ico)$/i.test(url.pathname);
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
