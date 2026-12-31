// The day and time selector: snow-depth bars for the winter, and a strip of sky for the day. Shared by the race and the comparison.
{
const probe = document.body.appendChild(document.createElement('i')); probe.hidden = true;
const css = v => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; };      // resolves light-dark() for canvas
const day = iso => new Date(iso + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const clockText = h => { const m = Math.floor(((h + 24) % 24) * 60 + .01), a = Math.floor(m / 60); return `${a % 12 || 12}:${String(m % 60).padStart(2, '0')} ${a < 12 ? 'AM' : 'PM'}`; };
const canvas = cv => { const w = cv.clientWidth, h = cv.clientHeight, r = Math.min(devicePixelRatio, 2); cv.width = w * r; cv.height = h * r; const g = cv.getContext('2d'); g.scale(r, r); g.font = `13px ${getComputedStyle(cv).fontFamily}`; return { w, h, g }; };

// One bar per day, as tall as the snow. list: calendar days; on: the chosen one's place in it
function season(cv, list, on, colour) {
  if (!cv.clientWidth) return; const { w, h, g } = canvas(cv), bw = w / list.length, top = Math.max(...list.map(d => d.depth));
  list.forEach((d, i) => {
    const bh = Math.max(2, d.depth / top * (h - 24)); g.fillStyle = colour(d, i); g.fillRect(i * bw, h - 20 - bh, bw - .5, bh);
    if (i === on) { g.fillStyle = css('--ink'); g.beginPath(); g.moveTo((i + .5) * bw, h - 19); g.lineTo((i + .5) * bw - 5, h - 12); g.lineTo((i + .5) * bw + 5, h - 12); g.fill(); }
    if (d.d.endsWith('-01')) { g.fillStyle = css('--soft'); g.fillText(new Date(d.d + 'T12:00').toLocaleDateString('en-US', { month: 'short' }), i * bw, h - 2); }
  });
  cv.setAttribute('aria-valuenow', on); cv.setAttribute('aria-valuetext', day(list[on].d));
}
// Sky colours, snowfall, rain and the sun's height through day n of the calendar
function hours(cv, iso, n, weather, hour, el) {
  if (!cv.clientWidth) return; const { w, h, g } = canvas(cv), X = t => t / 24 * w, Y = el => h - 26 - Math.max(0, el / SKY.RAD) / 46 * (h - 34);
  for (let i = 0; i < 144; i++) { const t = i / 6, L = SKY.light(SKY.sunAt(iso, t).el, SKY.weatherAt(weather, n, t)), f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, SKY.css(L.top)); f.addColorStop(1, SKY.css(L.horizon)); g.fillStyle = f; g.fillRect(X(t), 0, w / 144 + 1, h); }
  for (let i = 0; i < 24; i++) { const q = SKY.weatherAt(weather, n, i + .001), snow = Math.min(1, q.snow / 3), rain = q.snow > q.rain ? 0 : Math.min(1, q.rain / 4); g.fillStyle = '#ffffffd0'; g.fillRect(X(i) + 1, h - 20 - snow * (h - 30), w / 24 - 2, snow * (h - 30)); g.fillStyle = '#2b7fe0d0'; g.fillRect(X(i) + 1, h - 20 - rain * (h - 30), w / 24 - 2, rain * (h - 30)); }
  const [rise, set] = SKY.riseSet(iso); g.beginPath(); for (let t = rise; t <= set; t += .1) g.lineTo(X(t), Y(SKY.sunAt(iso, t).el)); g.lineTo(X(set), Y(0));
  g.lineJoin = 'round'; g.strokeStyle = '#10273d'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#ffd84a'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#0f2236'; g.fillRect(0, h - 20, w, 20); g.fillStyle = '#eef5fb'; g.textBaseline = 'middle';
  const put = (t, text) => { const tw = g.measureText(text).width; g.fillText(text, Math.min(w - tw - 6, Math.max(6, X(t) - tw / 2)), h - 9); };
  put(rise, w < 520 ? clockText(rise) : 'Sunrise ' + clockText(rise)); put(set, w < 520 ? clockText(set) : 'Sunset ' + clockText(set)); if (w > 620) put(12, 'Noon');
  const x = X(hour), y = Y(el); g.fillStyle = '#10273d'; g.fillRect(x - 2.5, 0, 5, h - 20); g.fillStyle = '#fff'; g.fillRect(x - 1, 0, 2, h - 20);
  g.beginPath(); g.arc(x, y, 8, 0, 7); g.fillStyle = el > 0 ? '#ffd84a' : '#c9d6ea'; g.fill(); g.strokeStyle = '#10273d'; g.lineWidth = 2; g.stroke();
  cv.setAttribute('aria-valuenow', hour.toFixed(1)); cv.setAttribute('aria-valuetext', clockText(hour));
}
// Drag or use the arrow keys. at(share of the width), move(steps), keys: steps for each key
function slide(cv, at, move, keys) {
  let held = false; const choose = e => { const b = cv.getBoundingClientRect(); at(Math.min(.9999, Math.max(0, (e.clientX - b.left) / b.width))); };
  cv.addEventListener('pointerdown', e => { held = true; cv.setPointerCapture(e.pointerId); choose(e); });
  cv.addEventListener('pointermove', e => held && choose(e));
  for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => held = false);
  cv.addEventListener('keydown', e => { if (keys[e.key]) { e.preventDefault(); move(keys[e.key]); } });
}
const DAY_KEYS = { ArrowRight: 1, ArrowLeft: -1, PageUp: 7, PageDown: -7 }, HOUR_KEYS = { ArrowRight: .25, ArrowUp: .25, ArrowLeft: -.25, ArrowDown: -.25, PageUp: 1, PageDown: -1 };
window.PICKER = { css, season, hours, slide, day, clockText, DAY_KEYS, HOUR_KEYS };
}
