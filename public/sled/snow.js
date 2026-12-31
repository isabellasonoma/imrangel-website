// The snow surface at any hour, from the simulated snowpack. Pure functions: no DOM, no WebGL.
{
// Same numbers and formula as snow/friction.py; tests/test_snow.py keeps the two equal.
const BASE = .04, COLD_GAIN = .3, COLD_POWER = 1.16, WET = .09, WET_PERCENT = 1, FRESH = .05, FRESH_MM = 10, CRUST = .35, MU_MIN = .02, MU_MAX = .25;
function friction(temperature, wetness, fresh, crust) {
  const dry = BASE * (1 + COLD_GAIN * (Math.max(0, -temperature) / 10) ** COLD_POWER) * (1 - CRUST * crust * Math.exp(-3 * wetness));
  return Math.min(MU_MAX, Math.max(MU_MIN, dry + WET * (1 - Math.exp(-wetness / WET_PERCENT)) + FRESH * (1 - Math.exp(-fresh / FRESH_MM))));
}
const SCALE = [10, 100, 10, 100, 200, 1], HOURS = 25, FIELDS = ['temperature', 'wetness', 'fresh', 'crust', 'albedo', 'depth'];      // as packed by build_data.py: 0:00 to 24:00

// cols: one array of cells per field and hour. Fills `out` with each field, plus mu, at a fractional hour.
function surfaceAt(cols, hour, out = {}) {
  const h = Math.min(Math.max(hour, 0), HOURS - 1.001), i = h | 0, a = h - i, n = cols[0].length;
  FIELDS.forEach((name, f) => {
    const p = cols[f * HOURS + i], q = cols[f * HOURS + i + 1], o = out[name] ??= new Float32Array(n);
    for (let k = 0; k < n; k++) o[k] = (p[k] + (q[k] - p[k]) * a) / SCALE[f];
  });
  const mu = out.mu ??= new Float32Array(n); for (let k = 0; k < n; k++) mu[k] = friction(out.temperature[k], out.wetness[k], out.fresh[k], out.crust[k]);
  return out;
}
// Smooth lookup of one field on the snow grid G at a point in metres
function look(G, values, x, y) {
  const u = Math.min(Math.max((x - G.x0) / G.cell, 0), G.nx - 1.001), v = Math.min(Math.max((y - G.y0) / G.cell, 0), G.ny - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * G.nx + i;
  return (values[k] * (1 - f) + values[k + 1] * f) * (1 - g) + (values[k + G.nx] * (1 - f) + values[k + G.nx + 1] * f) * g;
}
// Friction at every point of the terrain mesh, for driving by hand
function onMesh(G, values, M) {
  const out = new Float32Array(M.nx * M.ny); for (let j = 0, k = 0; j < M.ny; j++) for (let i = 0; i < M.nx; i++, k++) out[k] = look(G, values, M.x0 + i * M.cell, M.y0 + j * M.cell); return out;
}
// Friction for a race on any day: where there is too little snow to cover the ground, rock and grass drag instead (assumed)
const THIN = 10, GROUND = .35;      // cm
const raceFriction = s => s.mu.map((m, k) => s.depth[k] < THIN ? GROUND : m);
const word = (wetness, fresh, crust) => wetness > .2 ? 'wet' : fresh > 8 ? 'fresh' : crust > .4 ? 'crust' : 'settled';
const SNOW = { friction, surfaceAt, look, onMesh, raceFriction, word, COLS: FIELDS.length * HOURS };
if (typeof module !== 'undefined') module.exports = SNOW; else window.SNOW = SNOW;
}
