// Page « Balade » : carte du tracé, position GPS, profil, carte hors ligne, météo.
// Données dans rando-data.js (RANDO). Carte : Leaflet (vendor/leaflet), fonds IGN.
(function () {
  const track = RANDO.track;
  const latlngs = track.map(([lat, lon]) => [lat, lon]);
  const start = latlngs[0];

  // ---------- Calculs sur le tracé ----------
  const R = 6371000;
  const rad = (d) => d * Math.PI / 180;
  function dist(a, b) {
    const dLat = rad(b[0] - a[0]);
    const dLon = rad(b[1] - a[1]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  const cumul = [0];
  for (let i = 1; i < track.length; i++) cumul.push(cumul[i - 1] + dist(track[i - 1], track[i]));
  const total = cumul[cumul.length - 1];
  let climb = 0;
  for (let i = 1; i < track.length; i++) climb += Math.max(0, track[i][2] - track[i - 1][2]);
  const minutes = Math.round(total / 1000 / 4 * 60 / 5) * 5; // 4 km/h, arrondi à 5 min

  const fmtKm = (m) => (m / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' km';
  const fmtDuration = (min) => (min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}` : `${min} min`);
  const fmtDist = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : fmtKm(m));

  document.getElementById('stat-km').textContent = fmtKm(total);
  document.getElementById('stat-time').textContent = '~' + fmtDuration(minutes);
  document.getElementById('stat-climb').textContent = `+${Math.round(climb)} m`;

  // ---------- Carte ----------
  const IGN = (layer, format) => 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0'
    + `&LAYER=${layer}&STYLE=normal&TILEMATRIXSET=PM&FORMAT=${format}`
    + '&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}';
  const plan = L.tileLayer(IGN('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', 'image/png'), {
    maxZoom: 19, maxNativeZoom: 18, attribution: '© <a href="https://www.ign.fr/">IGN</a>'
  });
  const photo = L.tileLayer(IGN('ORTHOIMAGERY.ORTHOPHOTOS', 'image/jpeg'), {
    maxZoom: 19, maxNativeZoom: 19, attribution: '© <a href="https://www.ign.fr/">IGN</a>'
  });

  const map = L.map('map', { layers: [plan], zoomSnap: 0.5, tap: true, attributionControl: true });
  L.control.layers({ 'Plan': plan, 'Photo aérienne': photo }, null, { position: 'topright' }).addTo(map);
  map.attributionControl.setPrefix(false);

  // Liseré blanc dessiné d'abord, tracé terre cuite par-dessus
  L.polyline(latlngs, { color: '#fff', weight: 9, opacity: .55, interactive: false }).addTo(map);
  const line = L.polyline(latlngs, { color: '#c0602f', weight: 5, opacity: .92, lineJoin: 'round' }).addTo(map);
  map.fitBounds(line.getBounds(), { padding: [24, 24] });

  // Flèches de sens de marche
  const ARROW_EVERY = 600; // m
  for (let target = ARROW_EVERY; target < total - 200; target += ARROW_EVERY) {
    const i = cumul.findIndex((c) => c >= target);
    if (i < 1) continue;
    const a = track[i - 1];
    const b = track[i];
    const angle = Math.atan2((b[1] - a[1]) * Math.cos(rad(a[0])), b[0] - a[0]) * 180 / Math.PI;
    L.marker([b[0], b[1]], {
      interactive: false,
      keyboard: false,
      icon: L.divIcon({ className: 'dir-arrow', html: `<span style="transform:rotate(${angle}deg)">▲</span>`, iconSize: [18, 18] })
    }).addTo(map);
  }

  // Points d'intérêt
  RANDO.pois.forEach((poi, n) => {
    const icon = L.divIcon({ className: 'poi-pin', html: n === 0 ? '🏡' : String(n), iconSize: [34, 34], iconAnchor: [17, 17] });
    L.marker([poi.lat, poi.lon], { icon, title: poi.title })
      .bindPopup(`<strong>${poi.title}</strong>${poi.text ? `<br>${poi.text}` : ''}`)
      .addTo(map);
  });
  const poiList = document.getElementById('poi-list');
  poiList.innerHTML = RANDO.pois.map((poi, n) => `<li><span class="poi-num" aria-hidden="true">${n === 0 ? '🏡' : n}</span>`
    + `<span><strong>${poi.title}</strong>${poi.text ? `<br>${poi.text}` : ''}</span></li>`).join('');

  document.getElementById('btn-fit').addEventListener('click', () => map.fitBounds(line.getBounds(), { padding: [24, 24] }));

  // ---------- Position GPS ----------
  const status = document.getElementById('geo-status');
  const btnLocate = document.getElementById('btn-locate');
  let watchId = null;
  let me = null;
  let meAccuracy = null;
  let firstFix = true;

  function distanceToTrack(p) {
    // Distance approchée au tracé (projection locale en mètres)
    const kx = Math.cos(rad(p[0])) * 111320;
    const ky = 110540;
    let best = Infinity;
    for (let i = 1; i < latlngs.length; i++) {
      const ax = (latlngs[i - 1][1] - p[1]) * kx; const ay = (latlngs[i - 1][0] - p[0]) * ky;
      const bx = (latlngs[i][1] - p[1]) * kx; const by = (latlngs[i][0] - p[0]) * ky;
      const dx = bx - ax; const dy = by - ay;
      const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
    }
    return best;
  }

  function onPosition(pos) {
    const p = [pos.coords.latitude, pos.coords.longitude];
    if (!me) {
      me = L.circleMarker(p, { radius: 8, color: '#fff', weight: 3, fillColor: '#2f7bd8', fillOpacity: 1 }).addTo(map);
      meAccuracy = L.circle(p, { radius: pos.coords.accuracy, color: '#2f7bd8', weight: 1, fillOpacity: .12 }).addTo(map);
    } else {
      me.setLatLng(p);
      meAccuracy.setLatLng(p).setRadius(pos.coords.accuracy);
    }
    if (firstFix) { map.setView(p, Math.max(map.getZoom(), 16)); firstFix = false; }
    const off = distanceToTrack(p);
    const home = dist(p, start);
    status.textContent = off < 40
      ? `Vous êtes sur le chemin. Maison à ${fmtDist(home)} à vol d'oiseau.`
      : `Vous êtes à ${fmtDist(off)} du tracé. Maison à ${fmtDist(home)} à vol d'oiseau.`;
  }

  function onError(err) {
    status.textContent = err.code === 1
      ? 'Localisation refusée. Autorisez-la dans Réglages › Confidentialité › Service de localisation.'
      : 'Position introuvable pour le moment. Réessayez à découvert.';
    stopLocate();
  }

  function stopLocate() {
    if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    watchId = null;
    btnLocate.setAttribute('aria-pressed', 'false');
    btnLocate.querySelector('span').textContent = 'Me situer';
  }

  btnLocate.addEventListener('click', () => {
    if (!('geolocation' in navigator)) { status.textContent = 'La localisation n\'est pas disponible sur cet appareil.'; return; }
    if (watchId !== null) { stopLocate(); status.textContent = ''; return; }
    status.textContent = 'Recherche de votre position…';
    firstFix = true;
    watchId = navigator.geolocation.watchPosition(onPosition, onError, { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 });
    btnLocate.setAttribute('aria-pressed', 'true');
    btnLocate.querySelector('span').textContent = 'Arrêter';
  });

  // ---------- Profil d'altitude ----------
  (function drawProfile() {
    const svg = document.getElementById('profile');
    const W = 340; const H = 110; const P = { l: 40, r: 8, t: 10, b: 22 };
    const eles = track.map((p) => p[2]);
    const lo = Math.floor(Math.min(...eles) - 2); const hi = Math.ceil(Math.max(...eles) + 2);
    const x = (m) => P.l + (m / total) * (W - P.l - P.r);
    const y = (e) => P.t + (1 - (e - lo) / (hi - lo)) * (H - P.t - P.b);
    const pts = track.map((p, i) => `${x(cumul[i]).toFixed(1)},${y(p[2]).toFixed(1)}`).join(' ');
    const base = H - P.b;
    let ticks = '';
    for (let km = 0; km <= total / 1000; km++) {
      ticks += `<text x="${x(km * 1000)}" y="${H - 6}" text-anchor="middle">${km} km</text>`;
    }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `
      <polygon class="area" points="${P.l},${base} ${pts} ${x(total)},${base}"/>
      <polyline class="line" points="${pts}"/>
      <text x="${P.l - 6}" y="${y(hi) + 4}" text-anchor="end">${hi} m</text>
      <text x="${P.l - 6}" y="${y(lo) + 4}" text-anchor="end">${lo} m</text>
      ${ticks}`;
  })();

  // ---------- Carte hors ligne ----------
  const TILE_CACHE = 'gevraisiere-tiles-v1';
  const btnOffline = document.getElementById('btn-offline');
  const offlineStatus = document.getElementById('offline-status');

  function tileList() {
    const b = line.getBounds().pad(0.25);
    const urls = [];
    for (let z = 13; z <= 17; z++) {
      const n = 2 ** z;
      const tx = (lon) => Math.floor((lon + 180) / 360 * n);
      const ty = (lat) => Math.floor((1 - Math.log(Math.tan(rad(lat)) + 1 / Math.cos(rad(lat))) / Math.PI) / 2 * n);
      for (let xx = tx(b.getWest()); xx <= tx(b.getEast()); xx++) {
        for (let yy = ty(b.getNorth()); yy <= ty(b.getSouth()); yy++) {
          urls.push(plan.getTileUrl({ x: xx, y: yy, z }));
        }
      }
    }
    return urls;
  }

  async function storeTile(cache, url) {
    if (await cache.match(url)) return true;
    try {
      const res = await fetch(url, { mode: 'cors' });
      if (res.ok) { await cache.put(url, res); return true; }
    } catch (e) { /* pas de CORS : on retente en mode opaque */ }
    try {
      const res = await fetch(url, { mode: 'no-cors' });
      await cache.put(url, res);
      return true;
    } catch (e) { return false; }
  }

  async function refreshOfflineState() {
    if (!('caches' in window)) { btnOffline.disabled = true; offlineStatus.textContent = 'Non disponible sur ce navigateur.'; return; }
    const cache = await caches.open(TILE_CACHE);
    const urls = tileList();
    let have = 0;
    for (const u of urls) if (await cache.match(u)) have++;
    if (have === urls.length) {
      offlineStatus.textContent = '✓ Carte enregistrée sur cet appareil : elle s\'affichera même sans réseau.';
      btnOffline.querySelector('span').textContent = 'Mettre à jour la carte hors ligne';
    }
  }

  btnOffline.addEventListener('click', async () => {
    if (!navigator.onLine) { offlineStatus.textContent = 'Il faut du réseau pour enregistrer la carte. Réessayez avec une connexion (Wi-Fi de préférence).'; return; }
    btnOffline.disabled = true;
    const cache = await caches.open(TILE_CACHE);
    const urls = tileList();
    let done = 0; let ok = 0;
    const queue = urls.slice();
    async function worker() {
      while (queue.length) {
        const u = queue.shift();
        if (await storeTile(cache, u)) ok++;
        done++;
        offlineStatus.textContent = `Enregistrement de la carte… ${Math.round(done / urls.length * 100)} %`;
      }
    }
    await Promise.all([worker(), worker(), worker(), worker()]);
    btnOffline.disabled = false;
    offlineStatus.textContent = ok === urls.length
      ? '✓ Carte enregistrée sur cet appareil : elle s\'affichera même sans réseau.'
      : `Carte enregistrée en partie (${ok} sur ${urls.length} morceaux). Réessayez avec une meilleure connexion.`;
  });
  refreshOfflineState();

  // ---------- Météo pour marcher ----------
  (async function walkWeather() {
    const box = document.getElementById('walk-weather');
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${start[0]}&longitude=${start[1]}`
      + '&current=temperature_2m,weather_code'
      + '&daily=precipitation_probability_max,sunset&timezone=Europe%2FParis&forecast_days=1';
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(res.status);
      const data = await res.json();
      const [icon, label] = typeof describeWeather === 'function' ? describeWeather(data.current.weather_code) : ['', ''];
      const sunset = data.daily.sunset[0].slice(11, 16).replace(':', ' h ');
      const rain = data.daily.precipitation_probability_max[0];
      box.innerHTML = `<span>${icon} <strong>${Math.round(data.current.temperature_2m)}°</strong> ${label.toLowerCase()}</span>`
        + `<span>🌧️ pluie ${rain} %</span><span>🌇 coucher du soleil ${sunset}</span>`;
      // Prévenir si la nuit tombe avant la fin de la balade (heure locale de la maison)
      const now = new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      const [sh, sm] = data.daily.sunset[0].slice(11, 16).split(':').map(Number);
      const sunsetMin = sh * 60 + sm;
      if (nowMin >= sunsetMin) {
        box.insertAdjacentHTML('beforeend', '<span class="warn">Il fait nuit : prévoyez une lampe frontale.</span>');
      } else if (nowMin + minutes > sunsetMin) {
        box.insertAdjacentHTML('beforeend', '<span class="warn">La nuit tombera avant la fin de la balade : prévoyez une lampe.</span>');
      }
    } catch (e) {
      box.innerHTML = '<span class="muted">Météo indisponible pour le moment.</span>';
    }
  })();
})();
