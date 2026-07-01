let lastNatalPlanets = null;

document.addEventListener('DOMContentLoaded', () => {
  buildTimezoneOptions();
  initCitySearch('');
  initCitySearch('a');
  initCitySearch('b');
  initTabs();
  initModeNav();
  loadSavedForm();

  document.getElementById('natal-form').addEventListener('submit', onNatalSubmit);
  document.getElementById('synastry-form').addEventListener('submit', onSynastrySubmit);
  document.getElementById('back-btn').addEventListener('click', () => showForm('natal'));
  document.getElementById('synastry-back-btn').addEventListener('click', () => showForm('synastry'));
  document.getElementById('print-btn').addEventListener('click', () => window.print());
  document.getElementById('synastry-print-btn').addEventListener('click', () => window.print());
});

function initModeNav() {
  document.querySelector('.main-nav').addEventListener('click', e => {
    const btn = e.target.closest('.nav-btn');
    if (!btn) return;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b === btn));
    const mode = btn.dataset.mode;
    document.getElementById('form-section').classList.toggle('hidden', mode !== 'natal');
    document.getElementById('results').classList.add('hidden');
    document.getElementById('synastry-form-section').classList.toggle('hidden', mode !== 'synastry');
    document.getElementById('synastry-results').classList.add('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

function showForm(mode) {
  if (mode === 'natal') {
    document.getElementById('results').classList.add('hidden');
    document.getElementById('form-section').classList.remove('hidden');
  } else {
    document.getElementById('synastry-results').classList.add('hidden');
    document.getElementById('synastry-form-section').classList.remove('hidden');
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function initTabs() {
  document.getElementById('result-tabs').addEventListener('click', e => {
    const btn = e.target.closest('.tab');
    if (btn) switchTab(btn.dataset.tab);
  });
}

function switchTab(id) {
  document.querySelectorAll('#result-tabs .tab').forEach(t => t.classList.toggle('active', t.dataset.tab === id));
  document.querySelectorAll('#results .tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${id}`));
}

function parseBirthForm(prefix = '') {
  const p = prefix ? `-${prefix}` : '';
  const dateStr = document.getElementById(`date${p}`).value;
  const timeStr = document.getElementById(`time${p}`).value;
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hour, minute] = timeStr.split(':').map(Number);
  return {
    name: document.getElementById(`name${p}`).value.trim(),
    year, month, day, hour, minute,
    lat: parseFloat(document.getElementById(`lat${p}`).value),
    lon: parseFloat(document.getElementById(`lon${p}`).value),
    tzOffset: parseFloat(document.getElementById(`tz${p}`).value),
  };
}

function onNatalSubmit(e) {
  e.preventDefault();
  const birthData = parseBirthForm();
  const houseSystem = document.getElementById('house-system').value;
  saveForm();

  const { chart, cusps, planets, aspects, chartRuler, ascSign } = buildChart(birthData, houseSystem);
  lastNatalPlanets = planets;

  showNatalResults(birthData.name, chart, planets, cusps, aspects, chartRuler, ascSign);
  document.getElementById('form-section').classList.add('hidden');
  document.getElementById('results').classList.remove('hidden');
  switchTab('chart');
  document.getElementById('results').scrollIntoView({ behavior: 'smooth' });
}

function onSynastrySubmit(e) {
  e.preventDefault();
  const dataA = parseBirthForm('a');
  const dataB = parseBirthForm('b');
  const houseSystem = 'placidus';

  const resultA = buildChart(dataA, houseSystem);
  const resultB = buildChart(dataB, houseSystem);
  const crossAspects = findCrossAspects(resultA.planets, resultB.planets, dataA.name, dataB.name);
  const score = synastryScore(crossAspects);
  const interp = generateSynastryInterp(crossAspects, dataA.name, dataB.name, score);

  showSynastryResults(dataA, dataB, resultA, resultB, crossAspects, score, interp);
  document.getElementById('synastry-form-section').classList.add('hidden');
  document.getElementById('synastry-results').classList.remove('hidden');
  document.getElementById('synastry-results').scrollIntoView({ behavior: 'smooth' });
}

function showNatalResults(name, chart, planets, cusps, aspects, chartRuler, ascSign) {
  document.getElementById('result-title').textContent = `Натальная карта — ${name}`;
  drawNatalWheel(document.getElementById('natal-wheel'), chart, planets, cusps, aspects);

  const mcSign = ZODIAC[signIndex(chart.mc)];
  const sun = planets.find(p => p.id === 'sun');
  const moon = planets.find(p => p.id === 'moon');
  const fortune = planets.find(p => p.id === 'fortune');
  const north = planets.find(p => p.id === 'northnode');

  document.getElementById('summary').innerHTML = `
    <div class="summary-item"><div class="label">Асцендент</div><div class="value">${ZODIAC_SYMBOLS[signIndex(chart.asc)]} ${ascSign}</div></div>
    <div class="summary-item"><div class="label">Управитель карты</div><div class="value">${chartRuler}</div></div>
    <div class="summary-item"><div class="label">MC</div><div class="value">${ZODIAC_SYMBOLS[signIndex(chart.mc)]} ${mcSign}</div></div>
    <div class="summary-item"><div class="label">Солнце</div><div class="value">${formatLon(sun.longitude)}, ${sun.house} дом</div></div>
    <div class="summary-item"><div class="label">Луна</div><div class="value">${formatLon(moon.longitude)}, ${moon.house} дом</div></div>
    <div class="summary-item"><div class="label">Сев. узел</div><div class="value">${formatLon(north.longitude)}, ${north.house} дом</div></div>
    <div class="summary-item"><div class="label">Парс Фортуны</div><div class="value">${formatLon(fortune.longitude)}, ${fortune.house} дом</div></div>
  `;

  document.querySelector('#planets-table tbody').innerHTML = planets.map(p => `
    <tr><td>${p.symbol} ${p.name}</td><td>${ZODIAC_SYMBOLS[p.sign]} ${p.signName}</td>
    <td>${p.degree}</td><td>${p.house}</td><td>${p.retrograde ? '℞' : '—'}</td></tr>
  `).join('');

  document.getElementById('houses-grid').innerHTML = cusps.map((c, i) =>
    `<div class="house-item"><strong>${i + 1} дом</strong><br>${formatLon(c)}</div>`
  ).join('');

  document.querySelector('#aspects-table tbody').innerHTML = aspects.length
    ? aspects.map(a => `<tr><td>${a.p1}</td><td>${a.symbol} ${a.aspect}</td><td>${a.p2}</td><td>${a.orb}°</td></tr>`).join('')
    : '<tr><td colspan="4">Значимых аспектов не найдено</td></tr>';

  document.getElementById('interpretation').innerHTML = generateInterpretation(chart, planets, cusps, aspects, chartRuler, ascSign)
    .map(b => `<div class="interp-block"><h4>${b.title}</h4><p>${b.text.replace(/\n/g, '<br>')}</p></div>`).join('');

  const today = new Date();
  const todayJd = julianDay(today.getFullYear(), today.getMonth() + 1, today.getDate(), 12, 0);
  const calRows = transitCalendarWithEvents(todayJd, 30, planets);
  document.querySelector('#calendar-table tbody').innerHTML = calRows.map(r => `
    <tr class="${r.events.some(e => !e.harmonious) ? 'day-tense' : r.events.length ? 'day-active' : ''}">
      <td>${r.date}</td>
      <td>${r.sun}</td><td>${r.moon}</td><td>${r.mercury}</td>
      <td>${r.venus}</td><td>${r.mars}</td><td>${r.jupiter}</td><td>${r.saturn}</td>
      <td class="events-cell">${r.events.length
        ? r.events.map(e => `<span class="event-tag ${e.harmonious ? 'harm' : 'tense'}">${e.text}</span>`).join(' ')
        : '—'}</td>
    </tr>
  `).join('');
}

function showSynastryResults(dataA, dataB, resultA, resultB, crossAspects, score, interp) {
  document.getElementById('synastry-title').textContent = `Синастрия: ${dataA.name} & ${dataB.name}`;
  document.getElementById('syn-name-a').textContent = dataA.name;
  document.getElementById('syn-name-b').textContent = dataB.name;

  document.getElementById('synastry-score').innerHTML = `
    <div class="score-value" style="--score:${score.score}">${score.score}%</div>
    <div class="score-label">Совместимость</div>
    <div class="score-detail">✓ ${score.harmony} гармоничных · ⚡ ${score.tension} напряжённых</div>
  `;

  drawNatalWheel(document.getElementById('wheel-a'), resultA.chart, resultA.planets, resultA.cusps, resultA.aspects);
  drawNatalWheel(document.getElementById('wheel-b'), resultB.chart, resultB.planets, resultB.cusps, resultB.aspects);

  document.querySelector('#synastry-aspects-table tbody').innerHTML = crossAspects.length
    ? crossAspects.map(a => `<tr class="${a.harmonious ? 'row-harm' : a.challenging ? 'row-tense' : ''}">
        <td>${a.p1}</td><td>${a.symbol} ${a.aspect}</td><td>${a.p2}</td><td>${a.orb}°</td></tr>`).join('')
    : '<tr><td colspan="4">Аспекты не найдены</td></tr>';

  document.getElementById('synastry-interpretation').innerHTML = interp
    .map(b => `<div class="interp-block"><h4>${b.title}</h4><p>${b.text.replace(/\n/g, '<br>')}</p></div>`).join('');
}

function saveForm() {
  try {
    localStorage.setItem('natal-form', JSON.stringify({
      name: document.getElementById('name').value,
      date: document.getElementById('date').value,
      time: document.getElementById('time').value,
      city: document.getElementById('city').value,
      country: document.getElementById('country').value,
      lat: document.getElementById('lat').value,
      lon: document.getElementById('lon').value,
      tz: document.getElementById('tz').value,
      houseSystem: document.getElementById('house-system').value,
    }));
  } catch (_) {}
}

function loadSavedForm() {
  try {
    const d = JSON.parse(localStorage.getItem('natal-form') || '{}');
    if (d.name) document.getElementById('name').value = d.name;
    if (d.date) document.getElementById('date').value = d.date;
    if (d.time) document.getElementById('time').value = d.time;
    if (d.city) document.getElementById('city').value = d.city;
    if (d.country) document.getElementById('country').value = d.country;
    if (d.lat) document.getElementById('lat').value = d.lat;
    if (d.lon) document.getElementById('lon').value = d.lon;
    if (d.tz) document.getElementById('tz').value = d.tz;
    if (d.houseSystem) document.getElementById('house-system').value = d.houseSystem;
  } catch (_) {}
}
