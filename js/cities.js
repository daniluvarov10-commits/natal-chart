// База городов (офлайн). Формат: [название, страна, широта, долгота, UTC]
const CITIES = [
  ['Москва','Россия',55.7558,37.6173,3],
  ['Санкт-Петербург','Россия',59.9343,30.3351,3],
  ['Новосибирск','Россия',55.0084,82.9357,7],
  ['Екатеринбург','Россия',56.8389,60.6057,5],
  ['Казань','Россия',55.8304,49.0661,3],
  ['Нижний Новгород','Россия',56.2965,43.9361,3],
  ['Киев','Украина',50.4501,30.5234,2],
  ['Минск','Беларусь',53.9045,27.5615,3],
  ['Алматы','Казахстан',43.2220,76.8512,5],
  ['Лондон','Великобритания',51.5074,-0.1278,0],
  ['Париж','Франция',48.8566,2.3522,1],
  ['Берлин','Германия',52.5200,13.4050,1],
  ['Нью-Йорк','США',40.7128,-74.0060,-5],
  ['Токио','Япония',35.6762,139.6503,9],
];

function searchCitiesOffline(query, limit = 6) {
  if (!query || query.length < 2) return [];
  const q = query.toLowerCase();
  return CITIES
    .filter(([name, country]) => name.toLowerCase().includes(q) || country.toLowerCase().includes(q))
    .slice(0, limit)
    .map(([name, country, lat, lon, tz]) => ({ name, country, lat, lon, tz, source: 'offline' }));
}

async function searchCitiesOnline(query, limit = 6) {
  if (!query || query.length < 2) return [];
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=${limit}&language=ru&format=json`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    if (!data.results) return [];
    return data.results.map(r => ({
      name: r.name,
      country: r.country || r.admin1 || '',
      lat: r.latitude,
      lon: r.longitude,
      tz: estimateTz(r.longitude, r.timezone),
      timezone: r.timezone,
      source: 'online',
    }));
  } catch (_) {
    return [];
  }
}

function estimateTz(lon, timezoneName) {
  if (timezoneName) {
    const known = {
      'Europe/Moscow': 3, 'Europe/Kiev': 2, 'Europe/Minsk': 3,
      'Asia/Almaty': 5, 'Europe/London': 0, 'Europe/Paris': 1,
      'America/New_York': -5, 'America/Los_Angeles': -8,
      'Asia/Tokyo': 9, 'Asia/Shanghai': 8,
    };
    if (known[timezoneName] !== undefined) return known[timezoneName];
  }
  return Math.round(lon / 15);
}

async function searchCities(query, limit = 8) {
  const offline = searchCitiesOffline(query, limit);
  const online = await searchCitiesOnline(query, limit);
  const seen = new Set();
  const merged = [];
  for (const c of [...offline, ...online]) {
    const key = `${c.name}|${c.lat.toFixed(2)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(c);
    if (merged.length >= limit) break;
  }
  return merged;
}

function applyCity(c, fields) {
  fields.city.value = c.name;
  if (fields.country) fields.country.value = c.country;
  fields.lat.value = c.lat;
  fields.lon.value = c.lon;
  if (fields.tz) setTimezone(fields.tz, c.tz);
}

function initCitySearch(prefix = '') {
  const cityId = prefix ? `city-${prefix}` : 'city';
  const dropdownId = prefix ? `city-dropdown-${prefix}` : 'city-dropdown';
  const input = document.getElementById(cityId);
  const dropdown = document.getElementById(dropdownId);
  if (!input || !dropdown) return;

  const fields = {
    city: input,
    country: document.getElementById(prefix ? `country-${prefix}` : 'country'),
    lat: document.getElementById(prefix ? `lat-${prefix}` : 'lat'),
    lon: document.getElementById(prefix ? `lon-${prefix}` : 'lon'),
    tz: document.getElementById(prefix ? `tz-${prefix}` : 'tz'),
  };

  let debounce;
  let loading = false;

  input.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(async () => {
      if (input.value.length < 2) { dropdown.classList.add('hidden'); return; }
      dropdown.innerHTML = '<div class="city-loading">Поиск...</div>';
      dropdown.classList.remove('hidden');
      const results = await searchCities(input.value);
      if (!results.length) {
        dropdown.innerHTML = '<div class="city-loading">Город не найден</div>';
        return;
      }
      dropdown.innerHTML = results.map((c, i) =>
        `<button type="button" class="city-option" data-idx="${i}">
          ${c.name}${c.country ? ', ' + c.country : ''}
          <span class="city-src">${c.source === 'online' ? '🌐' : '📍'}</span>
        </button>`
      ).join('');
      dropdown._results = results;
    }, 300);
  });

  dropdown.addEventListener('click', e => {
    const btn = e.target.closest('.city-option');
    if (!btn || !dropdown._results) return;
    applyCity(dropdown._results[parseInt(btn.dataset.idx, 10)], fields);
    dropdown.classList.add('hidden');
  });

  document.addEventListener('click', e => {
    const wrap = input.closest('.city-search-wrap');
    if (wrap && !wrap.contains(e.target)) dropdown.classList.add('hidden');
  });
}

function setTimezone(select, offset) {
  if (!select) return;
  for (const opt of select.options) {
    if (parseFloat(opt.value) === offset) { select.value = opt.value; return; }
  }
}

function buildTimezoneOptions(selectId = 'tz') {
  const offsets = [
    [-12,'GMT -12:00'],[-11,'GMT -11:00'],[-10,'GMT -10:00'],[-9,'GMT -9:00'],
    [-8,'GMT -8:00'],[-7,'GMT -7:00'],[-6,'GMT -6:00'],[-5,'GMT -5:00'],
    [-4,'GMT -4:00'],[-3,'GMT -3:00'],[-2,'GMT -2:00'],[-1,'GMT -1:00'],
    [0,'GMT 0:00 (Greenwich)'],[1,'GMT +1:00'],[2,'GMT +2:00'],[3,'GMT +3:00'],
    [4,'GMT +4:00'],[5,'GMT +5:00'],[5.5,'GMT +5:30'],[6,'GMT +6:00'],
    [7,'GMT +7:00'],[8,'GMT +8:00'],[9,'GMT +9:00'],[10,'GMT +10:00'],
    [11,'GMT +11:00'],[12,'GMT +12:00'],
  ];
  document.querySelectorAll(`[data-tz-select]`).forEach(sel => {
    sel.innerHTML = offsets.map(([v, l]) =>
      `<option value="${v}"${v === 3 ? ' selected' : ''}>${l}</option>`
    ).join('');
  });
}
