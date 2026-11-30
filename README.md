# La Gévraisière · Compagnon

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

## Fichiers partagés

- `checklist-data.js` : **la liste unique des points du départ**. Pour ajouter,
  modifier ou supprimer un point, c'est le seul fichier à changer.
- `garden-weather.js` : météo (Open-Meteo), alerte gel à 72 h et conseil du mois.
- `brand.css` : couleurs et barre de navigation communes.
- `site.js` : enregistrement du service worker.
- `sw.js` : cache hors ligne. **Après une modification, incrémenter `CACHE_NAME`**
  (ex. `gevraisiere-v5`) pour que les téléphones récupèrent la nouvelle version,
  et ajouter à `ASSETS_TO_CACHE` tout nouveau fichier.
- `manifest.webmanifest` + `img/` : nom, icônes et visuels de l'application.

Les réponses aux checklists sont stockées uniquement dans le navigateur
de chaque appareil (`localStorage`).
