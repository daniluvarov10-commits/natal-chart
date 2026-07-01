const ASPECT_COLORS = {
  'Соединение': '#c9a227',
  'Секстиль': '#27ae60',
  'Квадрат': '#e74c3c',
  'Трин': '#3498db',
  'Оппозиция': '#9b59b6',
};

function drawNatalWheel(svg, chart, planets, cusps, aspects) {
  const cx = 250, cy = 250;
  const R_OUTER = 240, R_ZODIAC = 210, R_HOUSES = 170, R_PLANETS = 140, R_INNER = 100;

  svg.innerHTML = '';
  const ns = 'http://www.w3.org/2000/svg';

  function el(tag, attrs) {
    const e = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  }

  function lonToAngle(lon) {
    return deg2rad(180 - lon + chart.asc);
  }

  function point(r, lon) {
    const a = lonToAngle(lon);
    return { x: cx + r * Math.cos(a), y: cy - r * Math.sin(a) };
  }

  svg.appendChild(el('circle', { cx, cy, r: R_OUTER, fill: '#0d0d20', stroke: '#c9a227', 'stroke-width': 2 }));

  const elementColors = ['#e74c3c','#27ae60','#f39c12','#3498db','#e74c3c','#27ae60','#f39c12','#3498db','#e74c3c','#27ae60','#f39c12','#3498db'];

  for (let i = 0; i < 12; i++) {
    const a1 = lonToAngle(i * 30);
    const x1 = cx + R_ZODIAC * Math.cos(a1), y1 = cy - R_ZODIAC * Math.sin(a1);
    const x2 = cx + R_OUTER * Math.cos(a1), y2 = cy - R_OUTER * Math.sin(a1);
    svg.appendChild(el('line', { x1, y1, x2, y2, stroke: elementColors[i], 'stroke-width': 1, opacity: 0.4 }));

    const midA = lonToAngle(i * 30 + 15);
    const tx = cx + (R_ZODIAC + 15) * Math.cos(midA);
    const ty = cy - (R_ZODIAC + 15) * Math.sin(midA);
    const t = el('text', { x: tx, y: ty, fill: elementColors[i], 'font-size': 16, 'text-anchor': 'middle', 'dominant-baseline': 'middle' });
    t.textContent = ZODIAC_SYMBOLS[i];
    svg.appendChild(t);

    const tn = el('text', { x: tx, y: ty + 14, fill: elementColors[i], 'font-size': 7, 'text-anchor': 'middle', opacity: 0.7 });
    tn.textContent = ZODIAC[i].slice(0, 3);
    svg.appendChild(tn);
  }

  for (let i = 0; i < 12; i++) {
    const p = point(R_HOUSES, cusps[i]);
    const p2 = point(R_OUTER - 5, cusps[i]);
    svg.appendChild(el('line', { x1: p.x, y1: p.y, x2: p2.x, y2: p2.y, stroke: '#6b5ce7', 'stroke-width': 1, opacity: 0.6 }));
    const labelP = point(R_HOUSES - 12, norm360(cusps[i] + 8));
    const lt = el('text', { x: labelP.x, y: labelP.y, fill: '#8888aa', 'font-size': 10, 'text-anchor': 'middle' });
    lt.textContent = String(i + 1);
    svg.appendChild(lt);
  }

  const planetPos = {};
  const offsets = {};
  const drawPlanets = planets.filter(p => p.id !== 'southnode');

  drawPlanets.forEach(p => {
    let lon = p.longitude;
    const key = Math.round(lon);
    if (offsets[key]) { lon += offsets[key] * 5; offsets[key]++; }
    else offsets[key] = 1;
    planetPos[p.id] = point(R_PLANETS, lon);
  });

  const aspectGroup = el('g', { opacity: 0.35 });
  const topAspects = (aspects || []).slice(0, 12);
  topAspects.forEach(a => {
    const p1 = planetPos[a.p1id];
    const p2 = planetPos[a.p2id];
    if (!p1 || !p2) return;
    aspectGroup.appendChild(el('line', {
      x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
      stroke: ASPECT_COLORS[a.aspect] || '#666',
      'stroke-width': 1.2,
      'stroke-dasharray': a.aspect === 'Секстиль' || a.aspect === 'Трин' ? '4,3' : 'none',
    }));
  });
  svg.appendChild(aspectGroup);

  [['ASC', chart.asc], ['MC', chart.mc], ['DC', norm360(chart.asc + 180)], ['IC', norm360(chart.mc + 180)]].forEach(([label, lon]) => {
    const pt = point(R_OUTER + 8, lon);
    const t = el('text', { x: pt.x, y: pt.y, fill: '#c9a227', 'font-size': 10, 'font-weight': 'bold', 'text-anchor': 'middle', 'dominant-baseline': 'middle' });
    t.textContent = label;
    svg.appendChild(t);
  });

  drawPlanets.forEach(p => {
    const pt = planetPos[p.id];
    const color = p.id === 'fortune' ? '#2ecc71' : '#c9a227';
    svg.appendChild(el('circle', { cx: pt.x, cy: pt.y, r: 12, fill: '#1a1a3a', stroke: color, 'stroke-width': 1 }));
    const sym = el('text', { x: pt.x, y: pt.y, fill: '#fff', 'font-size': 12, 'text-anchor': 'middle', 'dominant-baseline': 'middle' });
    sym.textContent = p.symbol;
    svg.appendChild(sym);
    if (p.retrograde && p.id !== 'northnode') {
      const rEl = el('text', { x: pt.x + 10, y: pt.y - 8, fill: '#e74c3c', 'font-size': 8, 'text-anchor': 'middle' });
      rEl.textContent = 'R';
      svg.appendChild(rEl);
    }
  });

  svg.appendChild(el('circle', { cx, cy, r: R_INNER, fill: 'none', stroke: '#2a2a5a', 'stroke-width': 1 }));
}
