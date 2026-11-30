# La Gevraisière · Compagnon

Petite application web (PWA) pour la maison de campagne familiale :
infos pratiques, météo du jardin, guide touristique, histoire du lieu
et rituel de départ. Elle s'installe sur l'écran d'accueil d'un téléphone
et fonctionne hors ligne.

Site statique, sans framework ni étape de build : il suffit de servir le dossier
(GitHub Pages, ou `python3 -m http.server` en local).

## Pages

| Fichier | Contenu |
|---|---|
| `index.html` | Accueil : aquarelle, accès, météo & jardin, liens |
| `checkout-options.html` | Choix du mode pour le rituel de départ |
| `gevraisiere.html` | Checklist complète (OK / KO / N/A par pièce) |
| `checkout-quizz.html` | Mode guidé, une question à la fois |
| `chat-mode.html` | Mode assistant, façon conversation |
| `tourism.html` | Guide touristique (~50 km autour) |
| `histoire.html` | Origines et étymologie du lieu |
| `rando.html` | Balade autour de la maison : carte IGN, position GPS, profil, carte hors ligne, GPX |

## Fichiers partagés

- `checklist-data.js` : **la liste unique des points du départ**. Pour ajouter,
  modifier ou supprimer un point, c'est le seul fichier à changer.
- `garden-weather.js` : météo (Open-Meteo), alerte gel à 72 h et conseil du mois.
- `brand.css` : couleurs (thèmes clair et sombre), barre du haut, barre d'onglets.
- `site.js` : bouton mode sombre (choix mémorisé sur l'appareil, sinon réglage
  du téléphone) et enregistrement du service worker.
- `img/icons.svg` : pictogrammes partagés.
- `sw.js` : cache hors ligne. Les pages, scripts et styles sont chargés depuis
  le réseau en priorité : une modification publiée s'affiche dès la première
  ouverture (GitHub Pages peut mettre jusqu'à ~10 min à servir la nouvelle version).
  Sans réseau, ou s'il ne répond pas en 4 s, la copie enregistrée est affichée.
  **Pour un nouveau fichier**, l'ajouter à `ASSETS_TO_CACHE` et incrémenter
  `CACHE_NAME` (ex. `gevraisiere-v8`) pour qu'il soit disponible hors ligne.
- `manifest.webmanifest` + `img/` : nom, icônes et visuels de l'application.
- `rando-data.js` : tracé de la balade et **points d'intérêt**. Pour ajouter un repère
  (point de vue, chapelle…), ajouter une ligne `{ lat, lon, title, text }` dans `pois`.
  `rando/boucle-gevraisiere.gpx` : le même tracé à télécharger.
- `vendor/leaflet/` : bibliothèque de carte Leaflet 1.9.4 (licence BSD), copiée dans
  le dépôt pour fonctionner hors ligne. Fonds de carte : IGN (Géoplateforme).

Les réponses aux checklists sont stockées uniquement dans le navigateur
de chaque appareil (`localStorage`).
