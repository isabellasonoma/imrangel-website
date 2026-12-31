// Sun, weather and light for a date and hour. Pure functions: no DOM, no WebGL.
{
const RAD = Math.PI / 180, SITE = { lat: 46.81, lon: -121.73, utc: -8 };      // the page sets these to its mountain; standard time all winter
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const css = c => `rgb(${c.map(v => Math.round(clamp(v) * 255)).join(' ')})`;

// Low-precision solar position (Astronomical Almanac), good to about 0.01 degrees before refraction.
function sunAt(iso, hour) {
  const n = Date.parse(iso + 'T00:00Z') / 864e5 + (hour - SITE.utc) / 24 - 10957.5;      // days since J2000
  const g = (357.528 + .9856003 * n) * RAD, q = 280.46 + .9856474 * n;
  const l = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * RAD, e = (23.439 - 4e-7 * n) * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l));
  const h = (280.46062 + 360.98564737 * n + SITE.lon) * RAD - ra, lat = SITE.lat * RAD;
  let el = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h));
  const az = Math.atan2(-Math.sin(h), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(h));
  const d = el / RAD; if (d > -1) el += 1.02 / Math.tan((d + 10.3 / (d + 5.11)) * RAD) / 60 * RAD;      // refraction
  return { el, az: (az + 2 * Math.PI) % (2 * Math.PI), dir: [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)] };
}
function riseSet(iso) {
  const up = h => sunAt(iso, h).el / RAD + .2667 > 0, find = (a, b) => { for (let k = 0; k < 20; k++) { const m = (a + b) / 2; up(m) === up(a) ? a = m : b = m; } return a; };
  return [find(0, 12), find(12, 24)];
}

// Hourly model weather: columns as packed by build_data.py
const COLS = ['low', 'high', 'dir', 'gust', 'snow', 'rain', 'cloudLow', 'cloudMid', 'cloudHigh'], SCALE = [10, 10, 1, 10, 100, 100, 1, 1, 1];
function weatherAt(cols, dayIndex, hour) {
  const f = clamp(dayIndex * 24 + hour, 0, cols[0].length - 1.001), i = f | 0, a = f - i, w = {};
  COLS.forEach((k, c) => { w[k] = (cols[c][i] + (cols[c][i + 1] - cols[c][i]) * a) / SCALE[c]; });
  const p = cols[2][i], turn = ((cols[2][i + 1] - p + 540) % 360) - 180; w.dir = (p + turn * a + 360) % 360;
  w.cloud = 1 - (1 - w.cloudLow / 100) * (1 - .75 * w.cloudMid / 100) * (1 - .3 * w.cloudHigh / 100);
  return w;
}
function describe(w) {
  if (w.snow >= .05 && w.snow >= w.rain) return w.snow > 1 ? 'Heavy snow' : w.snow > .3 ? 'Snow' : 'Light snow';
  if (w.rain >= .1) return w.rain > 2 ? 'Heavy rain' : 'Rain';
  return w.cloud > .85 ? 'Overcast' : w.cloud > .45 ? 'Broken cloud' : w.cloud > .15 ? 'Some cloud' : 'Clear';
}

// Colours by sun height in degrees: top of the sky, horizon
const KEYS = [[-16, '#050b1c', '#101c3d'], [-8, '#0c1a40', '#2f3b70'], [-3, '#1d3468', '#b0637c'], [1, '#2a5490', '#ee9a6a'], [6, '#2668b0', '#f2cd9e'], [15, '#1d69bb', '#c6e0f5']].map(([e, a, b]) => [e, rgb(a), rgb(b)]);
function light(el, w) {
  const e = el / RAD; let k = 0; while (k < KEYS.length - 2 && e > KEYS[k + 1][0]) k++;
  const t = clamp((e - KEYS[k][0]) / (KEYS[k + 1][0] - KEYS[k][0])), day = smooth(-9, 8, e), grey = w.cloud * .9;
  const top = mix(mix(KEYS[k][1], KEYS[k + 1][1], t), mix([.03, .05, .1], [.29, .37, .45], day), grey);
  const horizon = mix(mix(KEYS[k][2], KEYS[k + 1][2], t), mix([.07, .1, .17], [.7, .76, .81], day), grey);
  const warm = mix(mix([1, .42, .18], [1, .8, .55], smooth(0, 7, e)), [1, .96, .87], smooth(6, 22, e));
  const strength = smooth(-.6, 5, e) * 1.15 / Math.max(.5, Math.sin(Math.max(el, 0)) + .25);      // the eye adapts to low sun
  const ambient = mix([.09, .14, .27], mix([.34, .5, .74], [.62, .68, .75], w.cloud), day);
  return { top, horizon, sun: warm.map(v => v * strength), ambient, day, night: 1 - smooth(-7, 1, e) };
}

// How far each grid point sits above the shadow cast by higher ground towards the sun, in metres.
// One sweep away from the sun, carrying the shadow height along: O(points), about a millisecond.
function shadowSweep(z, nx, ny, cell, sun, out) {
  const [ex, , sz] = sun.dir, no = -sz, rows = Math.abs(no) >= Math.abs(ex), main = rows ? no : ex, side = (rows ? ex : no) / Math.abs(main);
  const nMain = rows ? ny : nx, nSide = rows ? nx : ny, sMain = rows ? nx : 1, sSide = rows ? 1 : nx, step = main > 0 ? 1 : -1;
  const drop = cell * Math.hypot(1, side) * Math.tan(Math.max(sun.el, .001));
  let last = new Float32Array(nSide), next = new Float32Array(nSide);      // shadow or ground height on the row before
  for (let m = 0; m < nMain; m++) {
    const row = step > 0 ? nMain - 1 - m : m;
    for (let i = 0; i < nSide; i++) {
      const k = row * sMain + i * sSide, u = i + side, a = Math.floor(u);
      const s = m === 0 || a < 0 || a >= nSide - 1 ? -1e4 : last[a] + (last[a + 1] - last[a]) * (u - a) - drop;
      out[k] = Math.min(200, z[k] - s); next[i] = Math.max(z[k], s);
    }
    [last, next] = [next, last];
  }
  return out;
}
const SKY = { SITE, sunAt, riseSet, weatherAt, describe, light, shadowSweep, css, clamp, smooth, COLS: COLS.length, RAD };
if (typeof module !== 'undefined') module.exports = SKY; else window.SKY = SKY;
}
