// Астрономические расчёты положений планет (эклиптические долготы)
const ZODIAC = [
  'Овен','Телец','Близнецы','Рак','Лев','Дева',
  'Весы','Скорпион','Стрелец','Козерог','Водолей','Рыбы'
];

const ZODIAC_SYMBOLS = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'];

const PLANETS = [
  { id: 'sun',     name: 'Солнце',    symbol: '☉',  point: true },
  { id: 'moon',    name: 'Луна',      symbol: '☽',  point: true },
  { id: 'mercury', name: 'Меркурий',  symbol: '☿',  point: true },
  { id: 'venus',   name: 'Венера',    symbol: '♀',  point: true },
  { id: 'mars',    name: 'Марс',      symbol: '♂',  point: true },
  { id: 'jupiter', name: 'Юпитер',    symbol: '♃',  point: true },
  { id: 'saturn',  name: 'Сатурн',    symbol: '♄',  point: true },
  { id: 'uranus',  name: 'Уран',      symbol: '♅',  point: true },
  { id: 'neptune', name: 'Нептун',    symbol: '♆',  point: true },
  { id: 'pluto',   name: 'Плутон',    symbol: '♇',  point: true },
  { id: 'northnode', name: 'Сев. узел', symbol: '☊', point: true },
  { id: 'fortune', name: 'Парс Фортуны', symbol: '⊕', point: false },
];

const SIGN_RULERS = {
  'Овен': 'Марс', 'Телец': 'Венера', 'Близнецы': 'Меркурий', 'Рак': 'Луна',
  'Лев': 'Солнце', 'Дева': 'Меркурий', 'Весы': 'Венера', 'Скорпион': 'Марс',
  'Стрелец': 'Юпитер', 'Козерог': 'Сатурн', 'Водолей': 'Сатурн', 'Рыбы': 'Юпитер',
};

const ASPECTS = [
  { name: 'Соединение', angle: 0,   orb: 8, symbol: '☌' },
  { name: 'Секстиль',   angle: 60,  orb: 6, symbol: '⚹' },
  { name: 'Квадрат',    angle: 90,  orb: 7, symbol: '□' },
  { name: 'Трин',       angle: 120, orb: 8, symbol: '△' },
  { name: 'Оппозиция',  angle: 180, orb: 8, symbol: '☍' },
];

function deg2rad(d) { return d * Math.PI / 180; }
function rad2deg(r) { return r * 180 / Math.PI; }
function norm360(a) { return ((a % 360) + 360) % 360; }

function julianDay(year, month, day, hour = 0, minute = 0, second = 0) {
  if (month <= 2) { year--; month += 12; }
  const A = Math.floor(year / 100);
  const B = 2 - A + Math.floor(A / 4);
  const jd = Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + B - 1524.5;
  return jd + (hour + minute / 60 + second / 3600) / 24;
}

function sunLongitude(jd) {
  const T = (jd - 2451545.0) / 36525;
  const L0 = norm360(280.46646 + 36000.76983 * T);
  const M = deg2rad(norm360(357.52911 + 35999.05029 * T));
  const C = (1.914602 - 0.004817 * T) * Math.sin(M)
    + (0.019993 - 0.000101 * T) * Math.sin(2 * M)
    + 0.000289 * Math.sin(3 * M);
  return norm360(L0 + C);
}

function moonLongitude(jd) {
  const T = (jd - 2451545.0) / 36525;
  const Lp = deg2rad(norm360(218.3164477 + 481267.88123421 * T));
  const D  = deg2rad(norm360(297.8501921 + 445267.1114034 * T));
  const M  = deg2rad(norm360(357.5291092 + 35999.0502909 * T));
  const Mp = deg2rad(norm360(134.9633964 + 477198.8675055 * T));
  const F  = deg2rad(norm360(93.2720950 + 483202.0175233 * T));
  let lon = 218.3164477 + 481267.88123421 * T
    + 6.288774 * Math.sin(Mp)
    + 1.274027 * Math.sin(2 * D - Mp)
    + 0.658314 * Math.sin(2 * D)
    + 0.213618 * Math.sin(2 * Mp)
    - 0.185116 * Math.sin(M)
    - 0.114332 * Math.sin(2 * F);
  return norm360(lon);
}

function planetLongitude(jd, planet) {
  const T = (jd - 2451545.0) / 36525;
  const data = {
    mercury: { L: 252.250906, rate: 149472.6746358, a: 0.387098, e: 0.205635, i: 7.005, M0: 174.7948 },
    venus:   { L: 181.979801, rate: 58517.8156760,  a: 0.723330, e: 0.006773, i: 3.395, M0: 50.4161 },
    mars:    { L: 355.433000, rate: 19140.2993039,  a: 1.523688, e: 0.093405, i: 1.850, M0: 19.3730 },
    jupiter: { L: 34.351519,  rate: 3034.9056746,   a: 5.20256,  e: 0.048498, i: 1.303, M0: 20.0202 },
    saturn:  { L: 50.077444,  rate: 1222.1137944,   a: 9.55475,  e: 0.055546, i: 2.489, M0: 317.0207 },
    uranus:  { L: 314.055005, rate: 428.4669983,    a: 19.21814, e: 0.046381, i: 0.773, M0: 141.0498 },
    neptune: { L: 304.348665, rate: 218.4862002,    a: 30.11039, e: 0.009456, i: 1.770, M0: 256.2250 },
    pluto:   { L: 238.929038, rate: 145.2078052,    a: 39.482,   e: 0.248807, i: 17.16, M0: 14.8822 },
  };
  const p = data[planet];
  if (!p) return 0;
  const L = norm360(p.L + p.rate * T);
  const M = deg2rad(norm360(L - (p.L - p.M0)));
  const lon = L + (2 * p.e - p.e * p.e * p.e / 4) * rad2deg(Math.sin(M))
    + 1.25 * p.e * p.e * rad2deg(Math.sin(2 * M));
  return norm360(lon);
}

function isRetrograde(jd, planet) {
  const delta = 1 / 24;
  const lon1 = planetLongitude(jd - delta, planet);
  const lon2 = planetLongitude(jd + delta, planet);
  let diff = lon2 - lon1;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return diff < 0;
}

function localSiderealTime(jd, lon) {
  const T = (jd - 2451545.0) / 36525;
  let gmst = 280.46061837 + 360.98564736629 * (jd - 2451545.0)
    + 0.000387933 * T * T - T * T * T / 38710000;
  return norm360(gmst + lon);
}

function ascendant(jd, lat, lon) {
  const lst = deg2rad(localSiderealTime(jd, lon));
  const obliquity = deg2rad(23.439291 - 0.0130042 * (jd - 2451545.0) / 36525);
  const latR = deg2rad(lat);
  const y = -Math.cos(lst);
  const x = Math.sin(obliquity) * Math.tan(latR) + Math.cos(obliquity) * Math.sin(lst);
  return norm360(rad2deg(Math.atan2(y, x)));
}

function midheaven(jd, lon) {
  const lst = deg2rad(localSiderealTime(jd, lon));
  const obliquity = deg2rad(23.439291 - 0.0130042 * (jd - 2451545.0) / 36525);
  return norm360(rad2deg(Math.atan2(Math.sin(lst), Math.cos(lst) * Math.cos(obliquity))));
}

function signIndex(lon) { return Math.floor(lon / 30) % 12; }

function signDegree(lon) {
  const deg = lon % 30;
  const d = Math.floor(deg);
  const m = Math.floor((deg - d) * 60);
  return `${d}°${String(m).padStart(2, '0')}'`;
}

function formatLon(lon) {
  const si = signIndex(lon);
  return `${ZODIAC_SYMBOLS[si]} ${ZODIAC[si]} ${signDegree(lon)}`;
}

function northNodeLongitude(jd) {
  const T = (jd - 2451545.0) / 36525;
  return norm360(125.04452 - 1934.136261 * T + 0.0020708 * T * T);
}

function partOfFortune(asc, sun, moon, sunHouse) {
  const isDay = sunHouse >= 7;
  return isDay ? norm360(asc + moon - sun) : norm360(asc + sun - moon);
}

function calculateChart(birthData) {
  const { year, month, day, hour, minute, lat, lon, tzOffset } = birthData;
  const utcHour = hour - tzOffset;
  const jd = julianDay(year, month, day, utcHour, minute);

  const positions = {};
  positions.sun     = sunLongitude(jd);
  positions.moon    = moonLongitude(jd);
  ['mercury','venus','mars','jupiter','saturn','uranus','neptune','pluto'].forEach(p => {
    positions[p] = planetLongitude(jd, p);
  });
  positions.northnode = northNodeLongitude(jd);

  const asc = ascendant(jd, lat, lon);
  const mc  = midheaven(jd, lon);

  const corePlanets = PLANETS.filter(p => p.id !== 'fortune').map(p => ({
    ...p,
    longitude: positions[p.id],
    sign: signIndex(positions[p.id]),
    signName: ZODIAC[signIndex(positions[p.id])],
    degree: signDegree(positions[p.id]),
    retrograde: !['sun','moon','northnode'].includes(p.id) && isRetrograde(jd, p.id),
  }));

  return { jd, positions, asc, mc, planets: corePlanets, lat, lon, birthData };
}

function finalizeChart(chart, cusps) {
  const planets = assignHouses(chart.planets, cusps);
  const sun = planets.find(p => p.id === 'sun');
  const moon = planets.find(p => p.id === 'moon');
  const fortuneLon = partOfFortune(chart.asc, sun.longitude, moon.longitude, sun.house);
  const fortune = {
    id: 'fortune', name: 'Парс Фортуны', symbol: '⊕', point: false,
    longitude: fortuneLon,
    sign: signIndex(fortuneLon),
    signName: ZODIAC[signIndex(fortuneLon)],
    degree: signDegree(fortuneLon),
    retrograde: false,
    house: getHouse(fortuneLon, cusps),
  };
  planets.push(fortune);
  const southNode = {
    id: 'southnode', name: 'Юж. узел', symbol: '☋', point: true,
    longitude: norm360(chart.positions.northnode + 180),
    sign: signIndex(chart.positions.northnode + 180),
    signName: ZODIAC[signIndex(chart.positions.northnode + 180)],
    degree: signDegree(chart.positions.northnode + 180),
    retrograde: true,
    house: getHouse(norm360(chart.positions.northnode + 180), cusps),
  };
  planets.push(southNode);
  const ascSign = ZODIAC[signIndex(chart.asc)];
  const chartRuler = SIGN_RULERS[ascSign];
  return { planets, chartRuler, ascSign };
}

function findAspects(planets) {
  const found = [];
  const aspectPlanets = planets.filter(p => p.point !== false);
  for (let i = 0; i < aspectPlanets.length; i++) {
    for (let j = i + 1; j < aspectPlanets.length; j++) {
      let diff = Math.abs(aspectPlanets[i].longitude - aspectPlanets[j].longitude);
      if (diff > 180) diff = 360 - diff;
      for (const asp of ASPECTS) {
        const orb = Math.abs(diff - asp.angle);
        if (orb <= asp.orb) {
          found.push({
            p1: aspectPlanets[i].name, p2: aspectPlanets[j].name,
            p1id: aspectPlanets[i].id, p2id: aspectPlanets[j].id,
            lon1: aspectPlanets[i].longitude, lon2: aspectPlanets[j].longitude,
            aspect: asp.name, symbol: asp.symbol, orb: orb.toFixed(1),
            angle: asp.angle,
          });
        }
      }
    }
  }
  return found.sort((a, b) => parseFloat(a.orb) - parseFloat(b.orb));
}

function transitCalendar(startJd, days, lat, lon) {
  const rows = [];
  for (let d = 0; d < days; d++) {
    const jd = startJd + d;
    const date = jdToDate(jd);
    const row = { date: date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }) };
    row.sun     = ZODIAC_SYMBOLS[signIndex(sunLongitude(jd))];
    row.moon    = ZODIAC_SYMBOLS[signIndex(moonLongitude(jd))];
    ['mercury','venus','mars','jupiter','saturn','uranus','neptune','pluto'].forEach(p => {
      row[p] = ZODIAC_SYMBOLS[signIndex(planetLongitude(jd, p))];
    });
    rows.push(row);
  }
  return rows;
}

function jdToDate(jd) {
  const Z = Math.floor(jd + 0.5);
  const F = jd + 0.5 - Z;
  let A = Z;
  if (Z >= 2299161) {
    const alpha = Math.floor((Z - 1867216.25) / 36524.25);
    A = Z + 1 + alpha - Math.floor(alpha / 4);
  }
  const B = A + 1524;
  const C = Math.floor((B - 122.1) / 365.25);
  const D = Math.floor(365.25 * C);
  const E = Math.floor((B - D) / 30.6001);
  const day = B - D - Math.floor(30.6001 * E) + F;
  const month = E < 14 ? E - 1 : E - 13;
  const year = month > 2 ? C - 4716 : C - 4715;
  return new Date(year, month - 1, Math.floor(day));
}
