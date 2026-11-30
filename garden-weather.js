// Widget « Météo & jardin » : conditions actuelles, prévisions sur 3 jours,
// alerte gel et conseil de jardinage du mois. Données : Open-Meteo (sans clé).
const GARDEN_TASKS = [
  "Surveillez les protections d'hivernage et taillez les arbres à pépins si le temps le permet.",
  "Préparez les semis sous abri et finissez la taille des arbres fruitiers.",
  "Reprenez la tonte doucement. Aérez le gazon et commencez les plantations de printemps.",
  "Désherbez régulièrement. Paillez les massifs pour conserver l'humidité.",
  "Plantez les annuelles après les Saints de Glace. Tondez régulièrement.",
  "Arrosez le soir ou tôt le matin. Paillez les cultures pour limiter l'évaporation.",
  "Récoltez au potager. Surveillez l'arrosage pendant les fortes chaleurs.",
  "Taillez les haies et continuez les récoltes. Préparez les plantations d'automne.",
  "Scarifiez la pelouse, plantez les bulbes de printemps et divisez les vivaces.",
  "Ramassez les feuilles mortes. Rentrez les plantes gélives et purgez le circuit extérieur si nécessaire.",
  "Purge obligatoire du circuit extérieur (robinets). Protégez les plantes sensibles et remisez les outils.",
  "Hivernage complet. Protégez vos plantes avec un voile et laissez reposer le jardin."
];

const LAT = 48.1444;
const LON = 1.0506;
const FROST_THRESHOLD = 1; // °C

// Codes météo WMO -> pictogramme et libellé
function describeWeather(code) {
  if (code === 0) return ['☀️', 'Ensoleillé'];
  if (code <= 2) return ['🌤️', 'Éclaircies'];
  if (code === 3) return ['☁️', 'Couvert'];
  if (code === 45 || code === 48) return ['🌫️', 'Brouillard'];
  if (code >= 51 && code <= 57) return ['🌦️', 'Bruine'];
  if (code >= 61 && code <= 67) return ['🌧️', 'Pluie'];
  if (code >= 71 && code <= 77) return ['🌨️', 'Neige'];
  if (code >= 80 && code <= 82) return ['🌦️', 'Averses'];
  if (code === 85 || code === 86) return ['🌨️', 'Averses de neige'];
  if (code >= 95) return ['⛈️', 'Orage'];
  return ['🌡️', ''];
}

async function fetchWeather() {
  const url = 'https://api.open-meteo.com/v1/forecast'
    + `?latitude=${LAT}&longitude=${LON}`
    + '&current=temperature_2m,weather_code'
    + '&daily=weather_code,temperature_2m_max,temperature_2m_min'
    + '&timezone=Europe%2FParis&forecast_days=3';
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Weather API ' + response.status);
    return await response.json();
  } catch (error) {
    console.warn('Météo indisponible :', error);
    return null;
  }
}

function dayLabel(isoDate, index) {
  if (index === 0) return "Auj.";
  if (index === 1) return 'Demain';
  const label = new Date(isoDate + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short' });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function renderWeatherWidget(container, data) {
  const tip = GARDEN_TASKS[new Date().getMonth()];
  const month = new Date().toLocaleDateString('fr-FR', { month: 'long' });
  let body;

  if (data === undefined) {
    body = '<p class="wx-muted">Chargement de la météo…</p>';
  } else if (data === null) {
    body = '<p class="wx-muted">Météo indisponible pour le moment (hors ligne ?).</p>';
  } else {
    const [icon, label] = describeWeather(data.current.weather_code);
    const temp = Math.round(data.current.temperature_2m);
    const days = data.daily.time.map((date, i) => {
      const [dIcon, dLabel] = describeWeather(data.daily.weather_code[i]);
      const min = Math.round(data.daily.temperature_2m_min[i]);
      const max = Math.round(data.daily.temperature_2m_max[i]);
      return `<li><span class="d">${dayLabel(date, i)}</span><span class="i" role="img" aria-label="${dLabel}">${dIcon}</span>`
        + `<span class="t">${min}° / <b>${max}°</b></span></li>`;
    }).join('');
    const frost = data.daily.temperature_2m_min.some((t) => t <= FROST_THRESHOLD);
    body = `
      <div class="wx-now">
        <span class="wx-icon" aria-hidden="true">${icon}</span>
        <span class="wx-temp">${temp}°</span>
        <span class="wx-desc">${label}<br>en ce moment</span>
      </div>
      <ol class="wx-days" aria-label="Prévisions sur 3 jours">${days}</ol>
      ${frost ? `<div class="wx-alert" role="alert"><span aria-hidden="true">❄️</span>
        <span><strong>Gel possible dans les 72 h.</strong> Rentrez les plantes gélives et purgez les robinets extérieurs.</span></div>` : ''}`;
  }

  container.innerHTML = `
    <div class="wx">
      <div class="wx-head"><h2>Météo &amp; jardin</h2><span class="wx-place">Chapelle-Royale</span></div>
      ${body}
      <div class="wx-tip"><strong>Au jardin en ${month}</strong><p>${tip}</p></div>
    </div>`;
}

document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('weather-widget');
  if (!container) return;
  renderWeatherWidget(container, undefined);
  renderWeatherWidget(container, await fetchWeather());
});
