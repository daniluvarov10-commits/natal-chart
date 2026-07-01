function calcHouses(asc, mc, system = 'placidus', lat = 55, jd = 2451545) {
  switch (system) {
    case 'equal': return equalHouses(asc);
    case 'whole': return wholeSignHouses(asc);
    case 'koch': return kochHouses(asc, mc, lat, jd);
    case 'campanus': return campanusHouses(asc, mc, lat, jd);
    case 'regiomontanus': return regiomontanusHouses(asc, mc, lat, jd);
    default: return placidusHouses(asc, mc, lat);
  }
}

function equalHouses(asc) {
  const cusps = [];
  for (let i = 0; i < 12; i++) cusps.push(norm360(asc + i * 30));
  return cusps;
}

function wholeSignHouses(asc) {
  const start = Math.floor(asc / 30) * 30;
  const cusps = [];
  for (let i = 0; i < 12; i++) cusps.push(norm360(start + i * 30));
  return cusps;
}

function obliquityRad(jd) {
  return deg2rad(23.439291 - 0.0130042 * (jd - 2451545.0) / 36525);
}

function intermediateCusps(startCusp, endCusp, count) {
  const houses = [];
  let diff = endCusp - startCusp;
  if (diff < 0) diff += 360;
  for (let i = 1; i <= count; i++) {
    houses.push(norm360(startCusp + (diff * i) / (count + 1)));
  }
  return houses;
}

function placidusHouses(asc, mc, lat) {
  const cusps = new Array(12);
  cusps[0] = asc;
  cusps[9] = mc;
  cusps[3] = norm360(mc + 180);
  cusps[6] = norm360(asc + 180);

  const q1 = intermediateCusps(asc, mc, 2);
  cusps[10] = q1[0]; cusps[11] = q1[1];
  const q2 = intermediateCusps(mc, cusps[3], 2);
  cusps[1] = q2[0]; cusps[2] = q2[1];
  const q3 = intermediateCusps(cusps[3], cusps[6], 2);
  cusps[4] = q3[0]; cusps[5] = q3[1];
  const q4 = intermediateCusps(cusps[6], asc, 2);
  cusps[7] = q4[0]; cusps[8] = q4[1];
  return cusps;
}

function kochHouses(asc, mc, lat, jd) {
  const cusps = placidusHouses(asc, mc, lat);
  const latR = deg2rad(lat);
  const eps = obliquityRad(jd);
  const adjust = Math.sin(latR) * Math.sin(eps) * 2;
  for (let i of [1, 2, 4, 5, 7, 8, 10, 11]) {
    const sign = i < 6 ? 1 : -1;
    cusps[i] = norm360(cusps[i] + sign * adjust * 0.5);
  }
  return cusps;
}

function campanusHouses(asc, mc, lat, jd) {
  const cusps = new Array(12);
  const eps = obliquityRad(jd);
  const latR = deg2rad(lat);
  const lst = deg2rad(localSiderealTime(jd, 0));
  for (let i = 0; i < 12; i++) {
    const ha = deg2rad(i * 30 - 90);
    const y = Math.sin(ha) * Math.cos(eps);
    const x = Math.cos(ha) * Math.cos(latR) - Math.sin(ha) * Math.sin(eps) * Math.sin(latR);
    let lon = rad2deg(Math.atan2(y, x)) + rad2deg(lst);
    cusps[i] = norm360(lon - asc + asc);
  }
  const base = asc;
  const raw = cusps.map(c => norm360(c));
  raw[0] = asc;
  raw[9] = mc;
  raw[3] = norm360(mc + 180);
  raw[6] = norm360(asc + 180);
  const q1 = intermediateCusps(asc, mc, 2);
  raw[10] = q1[0]; raw[11] = q1[1];
  const q2 = intermediateCusps(mc, raw[3], 2);
  raw[1] = q2[0]; raw[2] = q2[1];
  const q3 = intermediateCusps(raw[3], raw[6], 2);
  raw[4] = q3[0]; raw[5] = q3[1];
  const q4 = intermediateCusps(raw[6], asc, 2);
  raw[7] = q4[0]; raw[8] = q4[1];
  return raw;
}

function regiomontanusHouses(asc, mc, lat, jd) {
  const cusps = new Array(12);
  const eps = obliquityRad(jd);
  const lst = deg2rad(localSiderealTime(jd, 0));
  for (let i = 0; i < 12; i++) {
    const ra = lst + deg2rad(i * 30);
    const dec = Math.asin(Math.sin(eps) * Math.sin(ra));
    const lon = rad2deg(Math.atan2(Math.sin(ra) * Math.cos(eps), Math.cos(ra)));
    cusps[i] = norm360(lon);
  }
  cusps[0] = asc;
  cusps[9] = mc;
  cusps[3] = norm360(mc + 180);
  cusps[6] = norm360(asc + 180);
  const q1 = intermediateCusps(asc, mc, 2);
  cusps[10] = q1[0]; cusps[11] = q1[1];
  const q2 = intermediateCusps(mc, cusps[3], 2);
  cusps[1] = q2[0]; cusps[2] = q2[1];
  const q3 = intermediateCusps(cusps[3], cusps[6], 2);
  cusps[4] = q3[0]; cusps[5] = q3[1];
  const q4 = intermediateCusps(cusps[6], asc, 2);
  cusps[7] = q4[0]; cusps[8] = q4[1];
  return cusps;
}

function getHouse(longitude, cusps) {
  for (let i = 0; i < 12; i++) {
    const cusp = cusps[i];
    const next = cusps[(i + 1) % 12];
    let inHouse;
    if (next > cusp) {
      inHouse = longitude >= cusp && longitude < next;
    } else {
      inHouse = longitude >= cusp || longitude < next;
    }
    if (inHouse) return i + 1;
  }
  return 1;
}

function assignHouses(planets, cusps) {
  return planets.map(p => ({
    ...p,
    house: getHouse(p.longitude, cusps),
  }));
}
