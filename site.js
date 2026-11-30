// ---------------------------------------------------------------------------
// Thème clair / sombre
// Le thème est déjà posé sur <html data-theme> par le petit script en tête de
// page (pour éviter un flash). Ici : boutons de bascule et suivi du système.
// ---------------------------------------------------------------------------
(function () {
  const KEY = 'gevraisiere-theme';
  const root = document.documentElement;
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const COLORS = { light: '#f3eee2', dark: '#111a16' };

  function stored() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }

  function apply(theme) {
    root.dataset.theme = theme;
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', COLORS[theme]));
    document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
      const dark = theme === 'dark';
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', dark ? 'Passer en mode clair' : 'Passer en mode sombre');
      button.title = button.getAttribute('aria-label');
    });
  }

  apply(root.dataset.theme === 'dark' ? 'dark' : 'light');

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-theme-toggle]');
    if (!button) return;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY, next); } catch (e) { /* stockage indisponible : bascule pour cette page */ }
    apply(next);
  });

  // Tant que l'utilisateur n'a rien choisi, on suit le réglage de l'iPhone.
  media.addEventListener('change', (event) => {
    if (!stored()) apply(event.matches ? 'dark' : 'light');
  });
})();

// ---------------------------------------------------------------------------
// Service worker (fonctionnement hors ligne)
// Chemin relatif : fonctionne à la racine d'un domaine comme sous /PERSO/.
// ---------------------------------------------------------------------------
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch((error) => {
      console.warn('Service worker non enregistré :', error);
    });
  });
}
