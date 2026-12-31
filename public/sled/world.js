// The mountain in 3D: terrain, snow, light, weather, sleds and landmarks. Shared by the race (race.js) and the comparison (compare.js).
// One world per page. build() makes it; the rest is ready once load() has unpacked the terrain.
{
const S = window.SCENE, M = S.mesh, G = S.snow, PLACE = S.place, START = S.marks[PLACE.start], FINISH = S.marks[PLACE.finish];
Object.assign(SKY.SITE, { lat: PLACE.lat, lon: PLACE.lon, utc: PLACE.utc });
const ground = {};      // the snow surface on screen: temperature, wetness, fresh, crust, albedo, depth, mu
let renderer, scene, camera, terrain, sunLight, skyLight, flakes, heights, weather, anim = 0;
const landmarks = [];

async function unpack(b64, cols) {
  const raw = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const buf = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const d = new Int16Array(buf), n = d.length / cols, out = [];
  for (let c = 0; c < cols; c++) {
    const a = new Int16Array(n);
    for (let i = 0, v = 0; i < n; i++) a[i] = v = v + d[c * n + i];
    out.push(a);
  }
  return out;
}

async function load() {
  heights = Float32Array.from((await unpack(M.z, 1))[0], v => M.low + v * M.scale); weather = await unpack(S.weather, SKY.COLS);
}
// each day is its own file, fetched when first shown
const asked = {};
const dayFile = (i, folder = 'days') => asked[folder + i] ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = `mountains/${window.MOUNTAIN_ID}/${folder}/${i}.js`; s.onload = ok; s.onerror = () => { delete asked[folder + i]; s.remove(); no(new Error(`Could not load day ${i}`)); }; document.head.append(s); });

const heightAt = (x, y) => {
  const u = Math.min(Math.max((x - M.x0) / M.cell, 0), M.nx - 1.001), v = Math.min(Math.max((y - M.y0) / M.cell, 0), M.ny - 1.001);
  const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * M.nx + i;
  // same diagonal as the mesh triangles, so sleds sit on the drawn surface
  const z00 = heights[k], z10 = heights[k + 1], z01 = heights[k + M.nx], z11 = heights[k + M.nx + 1];
  return a + b < 1 ? z00 + a * (z10 - z00) + b * (z01 - z00) : z11 + (1 - a) * (z01 - z11) + (1 - b) * (z10 - z11);
};

// ---------- materials and models ----------
// shared by every shader, so one update moves the whole scene
const U = {
  sunDir: { value: null }, sunCol: { value: null }, ambient: { value: null }, haze: { value: null }, night: { value: 0 },
  cloud: { value: 0 }, drift: { value: null }, fog: { value: 0 }, fogMax: { value: 0 }, lamps: { value: [] }, lampOn: { value: 0 },
  snowA: { value: null }, snowB: { value: null }, grid: { value: null },
};
// Cloud shadows. The lattice hash uses integers: a float hash rounds differently in neighbouring cells on some GPUs, which draws the cells as rectangles.
// Each octave is turned, so no grid direction shows.
const NOISE = `float hash(vec2 p){uvec2 q=uvec2(ivec2(p))*uvec2(1597334673u,3812015801u);uint h=(q.x^q.y)*1597334673u;h^=h>>16;h*=2246822519u;h^=h>>13;return float(h>>8)/16777216.;}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){const mat2 turn=mat2(1.68,1.26,-1.26,1.68);float s=0.,a=.5;p=mat2(.8,.6,-.6,.8)*p;for(int i=0;i<4;i++){s+=a*noise(p);p=turn*p+7.3;a*=i==0?.5:.63;}return s;}
  uniform float cloud;uniform vec2 drift;
  float cover(vec2 p){float edge=mix(.78,.16,cloud);return smoothstep(edge,edge+.16,fbm(p+drift));}`;

function ribbonMaterial(color, opacity) {
  return new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    uniforms: { w: { value: 10 }, c: { value: new THREE.Color(color) }, o: { value: opacity }, fog: U.fog, fogMax: U.fogMax },
    vertexShader: 'attribute vec3 side;uniform float w;varying float d;void main(){vec4 p=modelViewMatrix*vec4(position+side*w+vec3(0.,.15+w*.35,0.),1.);d=length(p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform vec3 c;uniform float o,fog,fogMax;varying float d;void main(){gl_FragColor=vec4(c,o*(1.-min(fogMax,1.-exp(-d*fog))));}',
  });
}
function ribbonGeometry(xs, ys) {
  const n = xs.length, pos = new Float32Array(n * 6), side = new Float32Array(n * 6), idx = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(i - 1, 0), b = Math.min(i + 1, n - 1), dx = xs[b] - xs[a], dy = ys[b] - ys[a], l = Math.hypot(dx, dy) || 1;
    const x = xs[i] / 10, y = ys[i] / 10, z = heightAt(x, y);
    for (const k of [0, 1]) {
      pos.set([x, z, -y], (i * 2 + k) * 3);
      side.set([(k ? 1 : -1) * -dy / l * .5, 0, (k ? 1 : -1) * -dx / l * .5], (i * 2 + k) * 3);
    }
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('side', new THREE.BufferAttribute(side, 3));
  g.setIndex(idx);
  return g;
}

function buildSled(color) {
  const g = new THREE.Group(), paint = new THREE.MeshLambertMaterial({ color }), dark = new THREE.MeshLambertMaterial({ color: 0x1c2733 }), cargo = new THREE.MeshLambertMaterial({ color: 0xf4f1e8 });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  for (const z of [-.25, .25]) {
    const c = new THREE.CatmullRomCurve3([[-.62, .05], [0, .03], [.5, .04], [.72, .16], [.78, .32]].map(p => new THREE.Vector3(p[0], p[1], z)));
    add(new THREE.TubeGeometry(c, 20, .035, 6), dark, 0, 0, 0);
    for (const x of [-.4, .3]) add(new THREE.BoxGeometry(.04, .2, .04), dark, x, .14, z);
  }
  add(new THREE.BoxGeometry(1.15, .06, .56), paint, 0, .26, 0);
  add(new THREE.BoxGeometry(.72, .3, .44), cargo, -.12, .44, 0);
  add(new THREE.BoxGeometry(.1, .31, .46), paint, -.3, .44, 0); add(new THREE.BoxGeometry(.1, .31, .46), paint, .06, .44, 0);
  add(new THREE.BoxGeometry(.2, .16, .3), dark, .42, .37, 0);
  add(new THREE.CylinderGeometry(.012, .012, .7, 6), dark, -.5, .62, 0);
  add(new THREE.SphereGeometry(.05, 10, 8), paint, -.5, .98, 0);
  return g;
}

// Landmarks, not to scale: they keep a readable size at any zoom. Local x points down the route, z to its left-hand side seen from below.
const windows = new THREE.MeshLambertMaterial({ color: 0x24384d, emissive: 0xffb84d, emissiveIntensity: 0 });
function kit() {
  const g = new THREE.Group(), mat = c => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  const box = (w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  // gable roof with its triangle facing down the route
  const roof = (width, rise, depth, m, x, y, z) => {
    const s = new THREE.Shape(); s.moveTo(-width / 2, 0); s.lineTo(width / 2, 0); s.lineTo(0, rise); s.closePath();
    const o = add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), m, x - depth / 2, y, z); o.rotation.y = Math.PI / 2; return o;
  };
  return { g, mat, add, box, roof };
}
function checkers() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#10273d' : '#ffffff'; g.fillRect(i * 16, j * 16, 16, 16); }
  return new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide });
}
// a stone hut, like Camp Muir's, and a flag. The walls run below ground so the hut sits on a slope
function buildStart() {
  const { g, mat, add, box, roof } = kit(), stone = mat(0x7d746b), snow = mat(0xf7f9fc), dark = mat(0x1c2733), flag = mat(0x1769d2);
  box(1.3, 3, 2.2, stone, 0, -.6, 0); roof(2.6, .75, 1.6, snow, 0, .9, 0);
  box(.06, .8, .5, dark, .66, .4, 0); for (const z of [-.72, .72]) box(.06, .36, .4, windows, .66, .5, z);
  add(new THREE.CylinderGeometry(.05, .05, 4, 8), dark, .3, 1.2, 1.6); box(.05, .75, 1.2, flag, .3, 2.8, 2.2);
  return g;
}
// finish: a chequered arch over the route
function buildArch() {
  const { g, mat, add } = kit(), post = mat(0x10273d);
  for (const z of [-1.3, 1.3]) add(new THREE.CylinderGeometry(.09, .09, 4, 8), post, 0, .6, z);
  const b = add(new THREE.PlaneGeometry(2.8, .7), checkers(), 0, 2.4, 0); b.rotation.y = Math.PI / 2;
  return g;
}
// a lodge like Paradise Inn, nearly all roof
function buildLodge() {
  const { g, mat, box, roof } = kit(), wood = mat(0x6b4a34), shingle = mat(0x3f5a4c), snow = mat(0xf7f9fc);
  box(1.4, 2.8, 2.5, wood, 0, -.8, 0); roof(2.9, 1.9, 1.6, shingle, 0, .5, 0); roof(1.15, .77, 1.66, snow, 0, 1.66, 0);
  for (const z of [-.75, 0, .75]) box(.06, .3, .38, windows, .72, .2, z); box(.06, .4, .4, windows, .82, .95, 0);
  return g;
}

const HUTS = { hut: buildStart, lodge: buildLodge };      // landmark names in mountain.toml
// Everything beyond the map: invented ridges that join the real edges, so there is a horizon. Only the race shows them.
function surroundings() {
  const N = 150, W = 44000, cell = W / (N - 1), pos = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), idx = [], x1 = M.x0 + (M.nx - 1) * M.cell, y1 = M.y0 + (M.ny - 1) * M.cell, z = new Float32Array(N * N);
  const rnd = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = SKY.smooth(0, 1, x - i), g = SKY.smooth(0, 1, y - j); return (rnd(i, j) * (1 - f) + rnd(i + 1, j) * f) * (1 - g) + (rnd(i, j + 1) * (1 - f) + rnd(i + 1, j + 1) * f) * g; };
  const ridge = (x, y) => { let h = 0, a = 1; for (const s of [5200, 2300, 1000]) { h += a * (1 - Math.abs(2 * noise(x / s + 31, y / s + 17) - 1)); a *= .45; } return h / 1.65; };
  const peak = S.backdrop?.peak;      // [x, y, height] of a summit outside the map
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const x = -W / 2 + i * cell, y = -W / 2 + j * cell, ex = Math.min(Math.max(x, M.x0), x1), ey = Math.min(Math.max(y, M.y0), y1), out = Math.hypot(x - ex, y - ey), inside = Math.min(x - M.x0, x1 - x, y - M.y0, y1 - y);
    let far = M.low - 350 + 1250 * ridge(x, y) ** 1.6; if (peak) { const d = Math.hypot(x - peak[0], y - peak[1]); far = Math.max(far, peak[2] - d * .42 * (1 + .25 * ridge(x * 2, y * 2))); }
    z[k] = inside > cell * .2 ? heightAt(x, y) - 260 : heightAt(ex, ey) - 25 + (far - heightAt(ex, ey)) * SKY.smooth(0, 2600, out);
    pos.set([x, z[k], -y], k * 3);
  }
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const gx = (z[j * N + Math.min(i + 1, N - 1)] - z[j * N + Math.max(i - 1, 0)]) / (2 * cell), gy = (z[Math.min(j + 1, N - 1) * N + i] - z[Math.max(j - 1, 0) * N + i]) / (2 * cell), l = Math.hypot(gx, gy, 1);
    nor.set([-gx / l, 1 / l, gy / l], k * 3); if (i < N - 1 && j < N - 1) idx.push(k, k + 1, k + N, k + 1, k + N + 1, k + N);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('clear', new THREE.BufferAttribute(new Float32Array(N * N).fill(200), 1)); g.setIndex(idx);
  return g;
}
const top = { value: null };
function skyDome() {
  top.value = new THREE.Vector3();
  const m = new THREE.Mesh(new THREE.SphereGeometry(36000, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...U, top },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 top,haze,sunDir,sunCol;uniform float night;varying vec3 d;
      ${NOISE}
      void main(){vec3 v=normalize(d);float h=max(0.,v.y);vec3 c=mix(haze,top,pow(smoothstep(0.,.75,h),.6));
        float s=max(0.,dot(v,sunDir)),open=1.-cloud;c+=sunCol*open*(.9*smoothstep(.99985,.99995,s)+.35*pow(s,400.)+.12*pow(s,12.));
        if(h>.01){vec2 p=v.xz/(h+.12)*2.2;float k=smoothstep(mix(.72,.2,cloud),mix(.98,.62,cloud),fbm(p+drift*3.))*smoothstep(.01,.16,h);c=mix(c,mix(haze*1.06,sunCol*.75+haze*.45,.45)*(1.-.35*cloud),k*.75);}
        vec2 q=v.xz/(abs(v.y)+.3)*190.;c+=night*step(.9965,hash(floor(q)+500.))*smoothstep(.1,.4,h)*(1.-cloud)*.8;
        gl_FragColor=vec4(c,1.);}` }));
  m.renderOrder = -1; m.frustumCulled = false; return m;
}

// ---------- building ----------
// lamps: how many sleds carry a light. surround: also build a landscape and sky; cutOut(on) switches between it and the relief model.
function build(canvas, { lamps, surround = false }) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(38, 1, 1, 40000);
  skyLight = new THREE.HemisphereLight(0xffffff, 0x9fb3c8, 1); sunLight = new THREE.DirectionalLight(0xffffff, 1); scene.add(skyLight, sunLight);
  for (const k of ['sunDir', 'sunCol', 'ambient', 'haze']) U[k].value = new THREE.Vector3();
  U.drift.value = new THREE.Vector2(); U.lamps.value = Array.from({ length: lamps }, () => new THREE.Vector4(0, 0, 0, 1));

  // terrain: normals and shadow clearance per vertex, sunlight in the shader
  const { nx, ny, cell } = M, n = nx * ny, pos = new Float32Array(n * 3), normals = new Float32Array(n * 3), idx = new Uint32Array((nx - 1) * (ny - 1) * 6);
  const nrm = new THREE.Vector3();
  for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) {
    pos.set([M.x0 + i * cell, heights[k], -(M.y0 + j * cell)], k * 3);
    const gx = (heights[j * nx + Math.min(i + 1, nx - 1)] - heights[j * nx + Math.max(i - 1, 0)]) / (2 * cell);
    const gy = (heights[Math.min(j + 1, ny - 1) * nx + i] - heights[Math.max(j - 1, 0) * nx + i]) / (2 * cell);
    nrm.set(-gx, 1, gy).normalize();
    normals.set([nrm.x, nrm.y, nrm.z], k * 3);
  }
  for (let j = 0, k = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i; idx[k++] = a; idx[k++] = a + 1; idx[k++] = a + nx; idx[k++] = a + 1; idx[k++] = a + nx + 1; idx[k++] = a + nx;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  g.setAttribute('clear', new THREE.BufferAttribute(new Float32Array(n), 1));
  for (const k of ['snowA', 'snowB']) { const x = U[k].value = new THREE.DataTexture(new Uint8Array(G.nx * G.ny * 4), G.nx, G.ny, THREE.RGBAFormat); x.minFilter = x.magFilter = THREE.LinearFilter; }
  U.grid.value = new THREE.Vector4(G.x0, G.y0, G.nx * G.cell, G.ny * G.cell);
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { snow: { value: 0 }, contours: { value: surround ? 0 : .55 }, ...U },
    vertexShader: 'attribute float clear;varying vec3 vn,vp;varying float vh,vs;void main(){vn=normal;vp=position;vs=clear;vh=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D snowA,snowB;uniform vec4 grid;uniform float snow,contours,fog,fogMax,lampOn;uniform vec3 sunDir,sunCol,ambient,haze;uniform vec4 lamps[${lamps}];
      varying vec3 vn,vp;varying float vh,vs;
      ${NOISE}
      float line(float gap){float f=vh/gap,d=abs(fract(f-.5)-.5)/fwidth(f);return 1.-smoothstep(.4,1.5,d);}
      void main(){
        vec2 cell=(vec2(vp.x,-vp.z)-grid.xy)/grid.zw,wob=vec2(noise(vp.xz*.021),noise(vp.zx*.021+9.))-.5;
        vec2 at=cell+.5*vec2(${(1 / G.nx).toFixed(6)},${(1 / G.ny).toFixed(6)});
        vec4 A=texture2D(snowA,at+wob*vec2(${(.9 / G.nx).toFixed(6)},${(.9 / G.ny).toFixed(6)})),B=texture2D(snowB,at);      // ragged edges, so the 100 m cells do not show
        float wet=smoothstep(.03,.4,A.y),fresh=smoothstep(.1,.6,A.z),crust=smoothstep(.2,.8,A.w)*(1.-wet)*(1.-fresh),deep=B.z*400.,old=1.-smoothstep(.58,.84,B.y);
        float t=clamp((B.x*.25-.03)/.12,0.,1.);
        vec3 fast=vec3(.10,.55,.93),mid=vec3(.98,.95,.80),slow=vec3(.86,.22,.20);
        vec3 m=t<.5?mix(fast,mid,t*2.):mix(mid,slow,t*2.-1.);
        vec3 n=normalize(vn);float steep=length(n.xz)/n.y;
        vec3 ground=mix(vec3(1.,.995,.98),vec3(.70,.68,.64),old);
        ground=mix(ground,ground*vec3(.60,.76,.90),wet*.85);                    // water darkens snow and turns it blue
        ground=mix(ground,ground*vec3(.74,.88,1.),crust);
        float rough=noise(vp.xz*.045)*.6+noise(vp.xz*.19)*.4,bare=.55+.22*smoothstep(40.,320.,deep)+.35*fresh;      // rock shows where it is steep or thinly covered, until a storm whitens it
        float rock=max(smoothstep(bare,bare+.35,steep+(rough-.5)*.3),1.-smoothstep(10.,70.,deep+(rough-.5)*60.));
        ground=mix(ground,mix(vec3(.36,.35,.38),vec3(.85,.86,.88),fresh*.45*rough*2.),.88*rock);
        ground=mix(ground,m,snow*.8);
        float close=1.-smoothstep(120.,900.,distance(vp,cameraPosition));      // wind-packed snow, so speed shows up close
        if(close>0.)ground*=1.-close*(.2*noise(vp.xz*vec2(.55,.16))+.1*noise(vp.xz*1.7));
        float shade=1.-.88*cover(vp.xz*.00042);
        float direct=max(0.,dot(n,sunDir))*smoothstep(-2.,9.,vs)*shade;
        float form=.68+.42*dot(n,normalize(vec3(-.5,.75,.45)));      // sky light is uneven, so slopes stay readable under cloud and at night
        vec3 c=ground*(ambient*form+sunCol*direct);
        vec3 look=normalize(cameraPosition-vp),facet=normalize(n+.05*vec3(noise(vp.xz*.6)-.5,0.,noise(vp.zx*.6+5.)-.5));
        float shine=max(0.,dot(facet,normalize(sunDir+look)));                 // crust glints like ice, wet snow has a soft sheen
        c+=sunCol*step(.001,direct)*shade*(1.-rock)*(crust*(1.4*pow(shine,160.)+.35*pow(shine,18.))+wet*.3*pow(shine,30.));
        for(int i=0;i<${lamps};i++){float r=distance(vp,lamps[i].xyz)/lamps[i].w;c+=ground*vec3(1.,.78,.45)*lampOn*.9*exp(-r*r*3.);}
        c=1.-exp(-1.75*c);      // soft shoulder: sunlit snow keeps the colour of the light
        c=mix(c,c*.72+vec3(0.,.02,.06),contours*line(100.)*step(fwidth(vh/100.),.35));
        c=mix(c,haze,min(fogMax,1.-exp(-distance(vp,cameraPosition)*fog)));
        gl_FragColor=vec4(c,1.);}`,
  });
  terrain = new THREE.Mesh(g, material);
  scene.add(terrain);

  // around the terrain: a landscape and sky, or cut sides like a relief model
  const land = surround ? new THREE.Mesh(surroundings(), material) : null; const dome = surround ? skyDome() : null; if (land) scene.add(land, dome);
  const base = M.low - 260, edge = [], quad = (a, b) => edge.push(a[0], a[1], a[2], b[0], b[1], b[2], a[0], base, a[2], b[0], b[1], b[2], b[0], base, b[2], a[0], base, a[2]);
  const P = (i, j) => { const k = (j * nx + i) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; };
  for (let i = 0; i < nx - 1; i++) { quad(P(i, 0), P(i + 1, 0)); quad(P(i + 1, ny - 1), P(i, ny - 1)); }
  for (let j = 0; j < ny - 1; j++) { quad(P(0, j + 1), P(0, j)); quad(P(nx - 1, j), P(nx - 1, j + 1)); }
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(edge, 3)); eg.computeVertexNormals();
  const sides = new THREE.Mesh(eg, new THREE.MeshLambertMaterial({ color: 0x47617f, side: THREE.DoubleSide })); scene.add(sides);
  const cutOut = on => { sides.visible = on; if (land) { land.visible = dome.visible = !on; material.uniforms.contours.value = on ? .55 : 0; } }; cutOut(!surround);

  // falling snow or rain, in a box that travels with the camera
  const seeds = new Float32Array(9000); for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  flakes = new THREE.Points(fg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { box: { value: 40 }, mid: { value: new THREE.Vector3() }, move: { value: new THREE.Vector3() }, px: { value: 3 }, c: { value: new THREE.Vector3(1, 1, 1) }, o: { value: 1 } },
    vertexShader: 'uniform float box,px;uniform vec3 mid,move;varying float a;void main(){vec3 q=fract(position+move)-.5;a=1.-smoothstep(.3,.5,length(q));vec4 p=modelViewMatrix*vec4(mid+q*box,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(px*box*.45/max(.01,-p.z),1.5,px*3.);}',
    fragmentShader: 'uniform vec3 c;uniform float o;varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(c,o*a*smoothstep(.5,.2,r));}',
  })); flakes.frustumCulled = false; flakes.renderOrder = 9; scene.add(flakes);
  for (const [name, build, side, back] of [[PLACE.start, HUTS[PLACE.huts[0]], -1.7, 1.4], [PLACE.finish, buildArch, 0, 0], [PLACE.finish, HUTS[PLACE.huts[1]], 2.3, -3.8]]) {
    if (!build) continue; const body = build(); body.matrixAutoUpdate = false; scene.add(body); landmarks.push({ body, at: S.marks[name], side, back });
  }
  return { renderer, scene, camera, terrain, cutOut };
}
const DOWN = new THREE.Vector3(FINISH[0] - START[0], 0, START[1] - FINISH[1]).normalize();      // from start to finish

// Landmarks keep a readable size: at least `least` metres a unit, growing with distance
function placeLandmarks(least = 4, spread = 66) {
  for (const l of landmarks) {
    const [x, y] = l.at, size = Math.max(least, camera.position.distanceTo(new THREE.Vector3(x, heightAt(x, y), -y)) / spread);
    const px = x + DOWN.z * l.side * size - DOWN.x * l.back * size, py = y + DOWN.x * l.side * size + DOWN.z * l.back * size;
    l.body.matrix.makeBasis(DOWN.clone().multiplyScalar(size), new THREE.Vector3(0, size, 0), new THREE.Vector3(-DOWN.z, 0, DOWN.x).multiplyScalar(size)).setPosition(px, heightAt(px, py), -py);
    l.top = heightAt(px, py) + size * 3.2;
  }
}
// A sled standing on the snow, facing yaw
function standSled(body, x, y, yaw, size) {
  const z = heightAt(x, y), e = 4, f = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const n = new THREE.Vector3(-(heightAt(x + e, y) - heightAt(x - e, y)) / (2 * e), 1, (heightAt(x, y + e) - heightAt(x, y - e)) / (2 * e)).normalize(); f.addScaledVector(n, -f.dot(n)).normalize();
  body.matrixAutoUpdate = false; body.matrix.makeBasis(f.clone().multiplyScalar(size), n.clone().multiplyScalar(size), new THREE.Vector3().crossVectors(f, n).multiplyScalar(size)).setPosition(x, z, -y);
  return { z, f, n };
}

// ---------- snow, light and weather ----------
const clip = v => Math.max(0, Math.min(255, Math.round(v * 255)));
// Paint the snow of hour h; cols is one day's unpacked snow
function drawSnow(cols, h) {
  SNOW.surfaceAt(cols, h, ground); if (!terrain) return;
  const a = U.snowA.value.image.data, b = U.snowB.value.image.data, g = ground;
  for (let k = 0, i = 0; k < g.mu.length; k++, i += 4) { a[i] = clip(-g.temperature[k] / 40); a[i + 1] = clip(g.wetness[k] / 3); a[i + 2] = clip(g.fresh[k] / 40); a[i + 3] = clip(g.crust[k]); b[i] = clip(g.mu[k] * 4); b[i + 1] = clip(g.albedo[k]); b[i + 2] = clip(g.depth[k] / 400); b[i + 3] = 255; }
  U.snowA.value.needsUpdate = U.snowB.value.needsUpdate = true;
}
const snowAt = (k, x, y) => SNOW.look(G, ground[k], x, y);
const degC = t => `${Math.round(t) < 0 ? '−' : ''}${Math.abs(Math.round(t))} °C`;
const snowLine = (x, y) => ground.mu ? `${degC(snowAt('temperature', x, y))}, ${SNOW.word(snowAt('wetness', x, y), snowAt('fresh', x, y), snowAt('crust', x, y))}` : '';
// Average of a field along a recorded route (decimetres)
const along = (k, [xs, ys]) => { let s = 0; for (let i = 0; i < xs.length; i++) s += snowAt(k, xs[i] / 10, ys[i] / 10); return s / xs.length; };
// Sun, weather and light for a calendar day and hour
function environment(info, h) { const sun = SKY.sunAt(info.d, h), w = SKY.weatherAt(weather, S.calendar.indexOf(info), h); return { h, d: info.d, sun, w, L: SKY.light(sun.el, w) }; }
// The day's conditions as [name, value] rows. friction: average along the route, if known
const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'], compass = deg => POINTS[Math.round(deg / 22.5) % 16];
function conditions({ sun, w }, friction = null) {
  const deg = sun.el / SKY.RAD, wet = w.snow >= .05 && w.snow >= w.rain ? `${w.snow.toFixed(1)} cm/h` : w.rain >= .1 ? `${w.rain.toFixed(1)} mm/h` : 'None';
  return [[w.rain >= .1 && w.rain > w.snow ? 'Rain' : 'Snowfall', wet], ['Sun', deg > -.3 ? `${Math.max(0, deg).toFixed(0)}° up, ${compass(sun.az / SKY.RAD)}` : deg > -6 ? 'Twilight' : 'Down'], [`Air, ${PLACE.finish}`, degC(w.low)], [`Air, ${PLACE.start}`, degC(w.high)], ...[PLACE.finish, PLACE.start].map(k => [`Snow, ${k}`, snowLine(...S.marks[k])]), ...(friction === null ? [] : [['Friction on the route', friction.toFixed(3)]]), ['Gusts', `${w.gust.toFixed(0)} m/s from ${compass(w.dir)}`]];
}
let swept = null;
function light({ sun, w, L }) {
  if (!terrain) return;
    U.sunDir.value.fromArray(sun.dir); U.sunCol.value.fromArray(L.sun); U.ambient.value.fromArray(L.ambient); U.haze.value.fromArray(L.horizon);
    U.night.value = L.night; U.lampOn.value = windows.emissiveIntensity = L.night; U.cloud.value = w.cloud;
    sunLight.position.fromArray(sun.dir); sunLight.color.setRGB(...L.sun); sunLight.intensity = .75 * (1 - .8 * w.cloud);
    skyLight.color.setRGB(...L.ambient); skyLight.groundColor.setRGB(...L.ambient); skyLight.intensity = .8 + .5 * L.night;
    if (sun.el > -.02 && (!swept || Math.abs(sun.el - swept.el) + Math.abs(sun.az - swept.az) > .002)) {
      const a = terrain.geometry.attributes.clear; SKY.shadowSweep(heights, M.nx, M.ny, M.cell, sun, a.array); a.needsUpdate = true; swept = sun;
    }
  top.value?.fromArray(L.top);
}
// Falling snow, drifting cloud and haze. reach: how far the camera is from what it looks at
function weatherMotion(dt, env, look, reach, clear = 0) {
  const w = env.w, box = reach * .8, snowing = w.snow >= .05 && w.snow >= w.rain, rate = snowing ? w.snow : w.rain >= .1 ? w.rain * .5 : 0;
  const speed = w.gust * .35, to = w.dir * SKY.RAD + Math.PI, u = flakes.material.uniforms; anim += dt;
  U.drift.value.x -= Math.sin(to) * w.gust * dt * .0025; U.drift.value.y += Math.cos(to) * w.gust * dt * .0025;
  flakes.visible = rate > 0; flakes.geometry.setDrawRange(0, Math.min(3000, 500 + rate * 1500));
  u.box.value = box; const k = dt / 40, fall = snowing ? 1.6 : 11, m = u.move.value;
  flow.x += Math.sin(to) * speed * k; flow.y -= fall * k; flow.z -= Math.cos(to) * speed * k; for (const a of 'xyz') flow[a] -= Math.floor(flow[a]);
  u.mid.value.copy(camera.position).lerp(look, .45);
  for (const a of 'xyz') { const v = flow[a] - u.mid.value[a] / box; m[a] = v - Math.floor(v); }
  u.px.value = (snowing ? 3.4 : 2.2) * renderer.getPixelRatio();
  const dim = .45 + .55 * env.L.day; if (snowing) u.c.value.set(dim, dim, dim); else u.c.value.set(.62 * dim, .75 * dim, .95 * dim);
  u.o.value = snowing ? .9 : .7;
  // haze, capped so the runs stay visible
  const thick = Math.min(1, rate * .45 + (w.cloudLow > 60 ? .12 : 0));
  U.fog.value = clear ? clear * (1 + 5 * thick) : thick * .00012; U.fogMax.value = clear ? .97 : .4;
}
const flow = { x: 0, y: 0, z: 0 };

// Unpack one recorded run into named columns: metres are x, y / 10 and s
const COLUMNS = ['x', 'y', 'yaw', 'speed', 'target', 'offset', 'brake', 'mu', 'est', 's'];
async function unpackRun(b64) { const log = await unpack(b64, COLUMNS.length); return Object.fromEntries(COLUMNS.map((n, j) => [n, log[j]])); }
// Where a recorded sled is, t seconds into its run
function at(run, t) {
  const n = run.x.length, f = Math.min(Math.max(t, 0), n - 1), i = Math.min(f | 0, n - 2), a = f - i;
  const mix = c => c[i] + (c[i + 1] - c[i]) * a;
  const curve = c => {
    const p0 = c[Math.max(i - 1, 0)], p1 = c[i], p2 = c[i + 1], p3 = c[Math.min(i + 2, n - 1)];
    return p1 + .5 * a * (p2 - p0 + a * (2 * p0 - 5 * p1 + 4 * p2 - p3 + a * (3 * (p1 - p2) + p3 - p0)));
  };
  return { x: curve(run.x) / 10, y: curve(run.y) / 10, yaw: mix(run.yaw) / 1000, speed: mix(run.speed) / 100, target: mix(run.target) / 100,
    offset: mix(run.offset) / 100, brake: mix(run.brake), mu: mix(run.mu) / 1e4, est: mix(run.est) / 1e4, s: mix(run.s), done: t >= n - 1 };
}
window.WORLD = { S, M, G, PLACE, START, FINISH, DOWN, U, ground, landmarks, unpack, unpackRun, at, load, dayFile, heightAt, build, placeLandmarks, standSled, buildSled, ribbonMaterial, ribbonGeometry,
  drawSnow, snowAt, conditions, along, degC, environment, light, weatherMotion, get heights() { return heights; }, get weather() { return weather; } };
}
