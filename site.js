// Enregistre le service worker (fonctionnement hors ligne).
// Chemin relatif : fonctionne aussi bien à la racine d'un domaine
// que sous un sous-dossier (ex. GitHub Pages : /PERSO/).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch((error) => {
      console.warn('Service worker non enregistré :', error);
    });
  });
}
