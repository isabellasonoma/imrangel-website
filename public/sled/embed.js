// The mountain on a page of its own size: pick a day and an hour, see the light, weather and snow change. No race, no sled runs.
// Made for an iframe on the portfolio site; web/export_embed.mjs packs it. It plays through a few contrasting days until someone takes over.
{
const $ = id => document.getElementById(id), W = WORLD, { S, M, PLACE, START, FINISH } = W, DAYS = S.calendar, V3 = THREE.Vector3;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOUR = ['2026-01-16', '2026-03-13', '2026-03-19', '2025-10-07'].map(d => DAYS.findIndex(x => x.d === d));      // clear, snowstorm, rain, before the snow
const HOURS_A_SECOND = 1.4, MARGIN = 1.2;      // the tour runs from before sunrise to after sunset
const pick = { day: TOUR[0], hour: 10 };
let env, view, sled, playing = false, stop = 0, seen = true, shownDay = -1, dirty = true, turn = 0, tilt = 0;

// ---------- one day's snow: every third hour in the file, filled in to the 25 hours snow.js reads ----------
const EVERY = 3, STEPS = window.SNOW_STEPS, kept = new Map();
function dayOf(n) {
  if (!kept.has(n)) kept.set(n, read(n).catch(e => { kept.delete(n); throw e; }));
  return kept.get(n);
}
async function read(n) {
  const r = await fetch(`days/${n}.bin`); if (!r.ok) throw new Error(`Could not load day ${n}`);
  const d = new Int16Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const cells = S.snow.nx * S.snow.ny, times = 24 / EVERY + 1, cols = [];
  STEPS.forEach((step, f) => {
    const at = []; for (let h = 0, k = f * times * cells; h < times; h++) { const a = new Float32Array(cells); for (let i = 0; i < cells; i++, k++) a[i] = d[k] * step + (h ? at[h - 1][i] : 0); at.push(a); }
    for (let h = 0; h <= 24; h++) { const i = Math.min(times - 2, h / EVERY | 0), t = h / EVERY - i, a = at[i], b = at[i + 1]; cols.push(t ? a.map((v, k) => v + (b[k] - v) * t) : a); }
  });
  return cols;
}

// ---------- choosing ----------
async function choose(day, hour) {
  day = Math.min(DAYS.length - 1, Math.max(0, day)); hour = Math.min(23.99, Math.max(0, hour));
  const cols = dayOf(day); Object.assign(pick, { day, hour }); show();
  try { const c = await cols; if (pick.day === day) { W.drawSnow(c, pick.hour); shownDay = day; dirty = true; words(); } } catch (e) { console.error(e); }
}
function show() {
  const info = DAYS[pick.day]; env = W.environment(info, pick.hour); W.light(env); dirty = true;
  $('stage').style.background = `linear-gradient(${SKY.css(env.L.top)}, ${SKY.css(env.L.horizon)} 85%)`;
  $('date').textContent = PICKER.day(info.d); $('clock').textContent = PICKER.clockText(pick.hour); words(); selectors();
}
function words() {
  const { w } = env, depth = DAYS[pick.day].depth, falls = SKY.describe(w), surface = ([x, y]) => SNOW.word(W.snowAt('wetness', x, y), W.snowAt('fresh', x, y), W.snowAt('crust', x, y)).replace('crust', 'crusted');
  $('sky').textContent = `${falls}, ${innerWidth > 460 ? `${W.degC(w.high)} at ${PLACE.start}, ` : ''}${W.degC(w.low)} at ${PLACE.finish}`;
  $('ground').textContent = !depth ? `No snow at ${PLACE.finish}` : shownDay === pick.day ? `${depth} cm of ${surface(FINISH)} snow at ${PLACE.finish}` : `${depth} cm at ${PLACE.finish}`;
}
let drawnDay = -1, drawnHour = -1;
function selectors(all = false) {
  if (all || drawnDay !== pick.day) PICKER.season($('season'), DAYS, pick.day, () => PICKER.css('--bar'));
  if (all || drawnDay !== pick.day || Math.abs(drawnHour - pick.hour) > .04) { PICKER.hours($('hours'), DAYS[pick.day].d, pick.day, W.weather, pick.hour, env.sun.el); drawnHour = pick.hour; }
  drawnDay = pick.day;
}

// ---------- the tour ----------
const ICON = { play: 'M5 3v14l12-7z', pause: 'M4 3h4v14H4zM12 3h4v14h-4z' };
function play(on) { playing = on; $('play').innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${on ? ICON.pause : ICON.play}"/></svg>`; $('play').setAttribute('aria-label', on ? 'Pause' : 'Play through a few days'); }
const byHand = (day, hour) => { play(false); choose(day, hour); };
let turning = false;
async function tour(dt) {
  const [rise, set] = SKY.riseSet(DAYS[pick.day].d);
  if (pick.hour < set + MARGIN) { const hour = pick.hour + dt * HOURS_A_SECOND; if (shownDay === pick.day) { pick.hour = hour; W.drawSnow(await dayOf(pick.day), hour); show(); } return; }
  if (turning) return; turning = true;
  stop = (TOUR.indexOf(pick.day) + 1) % TOUR.length; const next = TOUR[stop];
  try { await dayOf(next); if (playing) await choose(next, SKY.riseSet(DAYS[next].d)[0] - MARGIN); } catch { play(false); } finally { turning = false; }
  dayOf(TOUR[(stop + 1) % TOUR.length]).catch(() => {});
}

// ---------- picture ----------
const middle = new V3(M.x0 + (M.nx - 1) * M.cell / 2, M.low + 780, -(M.y0 + (M.ny - 1) * M.cell / 2)), SPAN = 7300;
function camera() {
  const c = view.camera, az = PLACE.azimuth + turn, el = .5 + tilt, half = c.fov * Math.PI / 360, d = SPAN / 2 / Math.tan(half) * Math.max(.88, .98 / c.aspect);
  c.position.set(Math.cos(az) * Math.cos(el), Math.sin(el), -Math.sin(az) * Math.cos(el)).multiplyScalar(d).add(middle); c.near = d * .05; c.far = 60000; c.updateProjectionMatrix(); c.lookAt(middle); return d;
}
function draw(dt) {
  const reach = camera(), w = $('stage').clientWidth, h = $('stage').clientHeight; W.weatherMotion(calm ? 0 : dt, env, middle, reach); W.placeLandmarks(4, 60);
  const [x, y] = S.from, { z } = W.standSled(sled, x, y, Math.atan2(FINISH[1] - y, FINISH[0] - x), reach / 62); W.U.lamps.value[0].set(x, z, -y, 160);
  view.renderer.render(view.scene, view.camera);
  for (const [id, [px, py]] of [['tag-start', START], ['tag-finish', FINISH]]) {
    const v = new V3(px, W.heightAt(px, py) + reach * .06, -py).project(view.camera), el = $(id), half = el.offsetWidth / 2 + 4;
    el.style.transform = `translate(${Math.min(w - half, Math.max(half, (v.x + 1) / 2 * w))}px,${(1 - v.y) / 2 * h}px) translate(-50%,-100%)`;
  }
}
let last = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if (!seen || document.hidden) return;
  if (playing) tour(dt);
  if (dirty || !calm) { dirty = false; draw(dt); }
}

// ---------- start ----------
// Same typeface as the page around it
function borrowFont() {
  try {
    const page = parent.document; if (page === document) return; const family = getComputedStyle(page.body).fontFamily, first = family.split(',')[0].replace(/["']/g, '').trim(), out = [];
    for (const sheet of page.styleSheets) { try { for (const r of sheet.cssRules) if (r instanceof parent.CSSFontFaceRule && r.style.getPropertyValue('font-family').replace(/["']/g, '').trim() === first) out.push(r.cssText); } catch { /* another site's sheet */ } }
    const s = document.createElement('style'); s.textContent = `${out.join('')}body{font-family:${family}}`; document.head.append(s);
  } catch { /* framed by another site: keep the system font */ }
}
async function load() {
  borrowFont(); await W.load(); view = W.build($('view'), { lamps: 1 }); sled = W.buildSled(0xf57c00); view.scene.add(sled);
  $('tag-start').textContent = `Start: ${PLACE.start}`; $('tag-finish').textContent = `Finish: ${PLACE.finish}`; $('season').setAttribute('aria-valuemax', DAYS.length - 1);
  await choose(pick.day, pick.hour);
  const size = () => { const w = $('stage').clientWidth, h = $('stage').clientHeight; if (!w || !h) return; view.renderer.setSize(w, h, false); view.camera.aspect = w / h; selectors(true); draw(0); };
  new ResizeObserver(size).observe($('stage')); size(); document.fonts.ready.then(() => selectors(true));
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe($('stage'));
  PICKER.slide($('season'), f => byHand(Math.floor(f * DAYS.length), pick.hour), d => byHand(pick.day + d, pick.hour), PICKER.DAY_KEYS);
  PICKER.slide($('hours'), f => byHand(pick.day, f * 24), d => byHand(pick.day, pick.hour + d), PICKER.HOUR_KEYS);
  $('play').onclick = () => play(!playing);
  let from = null; const v = $('view'); v.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; v.setPointerCapture(e.pointerId); });
  v.addEventListener('pointermove', e => { if (!from) return; turn -= (e.clientX - from[0]) * .006; if (e.pointerType === 'mouse') tilt = Math.min(.8, Math.max(-.35, tilt + (e.clientY - from[1]) * .005)); from = [e.clientX, e.clientY]; dirty = true; });
  for (const n of ['pointerup', 'pointercancel']) v.addEventListener(n, () => { from = null; });
  play(!calm); dayOf(TOUR[1]).catch(() => {}); requestAnimationFrame(t => { last = t; frame(t); });
  parent.postMessage('sled:ready', location.origin === 'null' ? '*' : location.origin);
}
window.embed = { choose: byHand, play, pick, get shown() { return shownDay; } };
load().catch(e => console.error(e));      // the page around it keeps its still picture
}
