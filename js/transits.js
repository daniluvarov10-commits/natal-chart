function getTransitPositions(jd) {
  const pos = {
    sun: sunLongitude(jd),
    moon: moonLongitude(jd),
  };
  ['mercury','venus','mars','jupiter','saturn','uranus','neptune','pluto'].forEach(p => {
    pos[p] = planetLongitude(jd, p);
  });
  return pos;
}

const TRANSIT_PLANETS = [
  { id: 'sun', name: 'Солнце', symbol: '☉' },
  { id: 'moon', name: 'Луна', symbol: '☽' },
  { id: 'mercury', name: 'Меркурий', symbol: '☿' },
  { id: 'venus', name: 'Венера', symbol: '♀' },
  { id: 'mars', name: 'Марс', symbol: '♂' },
  { id: 'jupiter', name: 'Юпитер', symbol: '♃' },
  { id: 'saturn', name: 'Сатурн', symbol: '♄' },
];

const NATAL_FOR_TRANSITS = ['sun','moon','mercury','venus','mars','jupiter','saturn'];

function findTransitAspects(transitLon, natalLon) {
  let diff = Math.abs(transitLon - natalLon);
  if (diff > 180) diff = 360 - diff;
  for (const asp of ASPECTS) {
    const orb = Math.abs(diff - asp.angle);
    if (orb <= asp.orb * 0.7) return { ...asp, orb: orb.toFixed(1) };
  }
  return null;
}

function transitCalendarWithEvents(startJd, days, natalPlanets) {
  const natalMap = {};
  natalPlanets.filter(p => NATAL_FOR_TRANSITS.includes(p.id)).forEach(p => {
    natalMap[p.id] = { lon: p.longitude, name: p.name, symbol: p.symbol };
  });

  const rows = [];
  for (let d = 0; d < days; d++) {
    const jd = startJd + d;
    const date = jdToDate(jd);
    const transit = getTransitPositions(jd);
    const row = {
      date: date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', weekday: 'short' }),
      events: [],
    };

    TRANSIT_PLANETS.forEach(tp => {
      row[tp.id] = ZODIAC_SYMBOLS[signIndex(transit[tp.id])];
    });

    TRANSIT_PLANETS.forEach(tp => {
      if (tp.id === 'moon') return;
      for (const [natalId, natal] of Object.entries(natalMap)) {
        const asp = findTransitAspects(transit[tp.id], natal.lon);
        if (asp) {
          row.events.push({
            text: `тр. ${tp.symbol} ${asp.symbol} нат. ${natal.symbol}`,
            aspect: asp.name,
            harmonious: asp.name === 'Трин' || asp.name === 'Секстиль',
          });
        }
      }
    });

    const moonAsp = [];
    for (const [natalId, natal] of Object.entries(natalMap)) {
      const asp = findTransitAspects(transit.moon, natal.lon);
      if (asp) moonAsp.push(`☽${asp.symbol}${natal.symbol}`);
    }
    if (moonAsp.length) row.events.push({ text: moonAsp.join(' '), aspect: 'Луна', harmonious: true });

    rows.push(row);
  }
  return rows;
}

function buildChart(birthData, houseSystem) {
  const chart = calculateChart(birthData);
  const cusps = calcHouses(chart.asc, chart.mc, houseSystem, birthData.lat, chart.jd);
  const { planets, chartRuler, ascSign } = finalizeChart(chart, cusps);
  const aspects = findAspects(planets);
  return { chart, cusps, planets, aspects, chartRuler, ascSign };
}

function findCrossAspects(planetsA, planetsB, labelA, labelB) {
  const found = [];
  const listA = planetsA.filter(p => p.point !== false && !['fortune','southnode'].includes(p.id));
  const listB = planetsB.filter(p => p.point !== false && !['fortune','southnode'].includes(p.id));

  for (const a of listA) {
    for (const b of listB) {
      let diff = Math.abs(a.longitude - b.longitude);
      if (diff > 180) diff = 360 - diff;
      for (const asp of ASPECTS) {
        const orb = Math.abs(diff - asp.angle);
        if (orb <= asp.orb) {
          found.push({
            p1: `${labelA}: ${a.name}`,
            p2: `${labelB}: ${b.name}`,
            aspect: asp.name,
            symbol: asp.symbol,
            orb: orb.toFixed(1),
            harmonious: asp.name === 'Трин' || asp.name === 'Секстиль',
            challenging: asp.name === 'Квадрат' || asp.name === 'Оппозиция',
          });
        }
      }
    }
  }
  return found.sort((a, b) => parseFloat(a.orb) - parseFloat(b.orb));
}

function synastryScore(crossAspects) {
  let harmony = 0, tension = 0;
  crossAspects.forEach(a => {
    if (a.harmonious) harmony++;
    if (a.challenging) tension++;
  });
  const total = crossAspects.length || 1;
  const score = Math.round(50 + (harmony - tension) / total * 30);
  return { score: Math.max(10, Math.min(95, score)), harmony, tension };
}

const SYNASTRY_INTERP = {
  'Солнце-Луна': 'Эмоциональная совместимость и взаимопонимание на глубинном уровне',
  'Венера-Марс': 'Романтическое и сексуальное притяжение',
  'Солнце-Венера': 'Тепло, симпатия и эстетическое восприятие друг друга',
  'Луна-Луна': 'Схожесть эмоциональных потребностей и быта',
  'Меркурий-Меркурий': 'Общение, интеллектуальная связь',
  'Сатурн-Солнце': 'Серьёзность, ответственность, возможные ограничения',
};

function generateSynastryInterp(crossAspects, nameA, nameB, score) {
  const blocks = [];
  blocks.push({
    title: `Общая совместимость: ${score.score}%`,
    text: `Гармоничных аспектов: ${score.harmony}, напряжённых: ${score.tension}. ${
      score.score >= 70 ? 'Высокий потенциал для гармоничных отношений.' :
      score.score >= 50 ? 'Сбалансированная картина — есть и притяжение, и точки роста.' :
      'Много вызовов — отношения потребуют осознанной работы.'}`,
  });

  const key = crossAspects.slice(0, 10);
  if (key.length) {
    blocks.push({
      title: 'Ключевые аспекты синастрии',
      text: key.map(a =>
        `${a.p1} ${a.symbol} ${a.p2} (${a.aspect}, ${a.orb}°)`
      ).join('\n'),
    });
  }

  const venusMars = crossAspects.find(a =>
    (a.p1.includes('Венера') && a.p2.includes('Марс')) ||
    (a.p1.includes('Марс') && a.p2.includes('Венера'))
  );
  if (venusMars) {
    blocks.push({
      title: 'Романтика и притяжение',
      text: `Аспект ${venusMars.aspect} между Венерой и Марсом (${venusMars.orb}°) — ${SYNASTRY_INTERP['Венера-Марс']}.`,
    });
  }

  const sunMoon = crossAspects.find(a =>
    (a.p1.includes('Солнце') && a.p2.includes('Луна')) ||
    (a.p1.includes('Луна') && a.p2.includes('Солнце'))
  );
  if (sunMoon) {
    blocks.push({
      title: 'Солнце и Луна',
      text: `Аспект ${sunMoon.aspect} (${sunMoon.orb}°) — ${SYNASTRY_INTERP['Солнце-Луна']}.`,
    });
  }

  return blocks;
}
