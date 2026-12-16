/**
 * The tide pool behind `/tidepool`: one WebGL scene, fixed behind the page,
 * that the reader wades through as they scroll.
 *
 * Nothing here is a downloaded model except the polka-dot jacket, which is the
 * real isolated scan from 3D Wardrobe Stickers. Everything else is generated
 * from primitives and a seeded random stream, so the pool is the same on every
 * visit:
 *
 * - sea anemones, nine species, drawn as one instanced mesh of tentacles whose
 *   sway, colour gradient, knobbed tips and banding all live in the vertex
 *   shader. They close when the pointer passes over them, as real ones do.
 * - abalone shells, rough brick-red outside and iridescent nacre inside
 *   (MeshPhysicalMaterial's thin-film iridescence over a painted nacre map).
 * - turban snails, ochre sea stars, cobbles, boulders and a rippled sand floor.
 * - caustics: animated Voronoi light patterns patched into every material,
 *   only beneath the waterline.
 *
 * The page gives the scene a fractional "station" (0 = hero, 1 = about, …);
 * the camera glides between framings of each station's feature.
 */
import type * as THREE_NS from 'three';

type Three = typeof THREE_NS;

export interface TidepoolOptions {
  /** One entry per station on the page, saying where its text panel sits. */
  sides: readonly ('left' | 'right' | 'center')[];
  /** The jacket scan, loaded only as the reader approaches its station. */
  specimenUrl?: string;
  specimenStation?: number;
  /** Overrides the OS reduced-motion preference. */
  reducedMotion?: boolean;
}

export interface TidepoolHandle {
  /** Fractional station, from the page's scroll position. */
  setProgress: (station: number) => void;
  destroy: () => void;
}

/* ------------------------------------------------------------------------ */
/* Deterministic randomness and noise                                       */
/* ------------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ihash(x: number, y: number, z: number): number {
  let h = (x * 73856093) ^ (y * 19349663) ^ (z * 83492791);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

const fade = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (e0: number, e1: number, v: number) => fade(clamp01((v - e0) / (e1 - e0)));

function noise3(x: number, y: number, z: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
  const c = (dx: number, dy: number, dz: number) => ihash(xi + dx, yi + dy, zi + dz);
  const x00 = lerp(c(0, 0, 0), c(1, 0, 0), xf);
  const x10 = lerp(c(0, 1, 0), c(1, 1, 0), xf);
  const x01 = lerp(c(0, 0, 1), c(1, 0, 1), xf);
  const x11 = lerp(c(0, 1, 1), c(1, 1, 1), xf);
  return lerp(lerp(x00, x10, yf), lerp(x01, x11, yf), zf);
}

function fbm(x: number, y: number, z: number, octaves = 4): number {
  let sum = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise3(x * freq, y * freq, z * freq);
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / norm;
}

/* ------------------------------------------------------------------------ */
/* The pool's shape                                                          */
/* ------------------------------------------------------------------------ */

const WATER = 1.4;

function floorHeight(x: number, z: number): number {
  const n = fbm(x * 0.11, 3.7, z * 0.11, 4);
  const ripple = Math.sin(x * 1.3 + z * 0.45 + fbm(x * 0.3, 1, z * 0.3, 2) * 4) * 0.045;
  const bank = Math.max(0, Math.abs(x + Math.sin(z * 0.08) * 2.5) - 12.5);
  return -0.85 + n * 1.1 + ripple + bank * bank * 0.09 + bank * 0.3 * fbm(x * 0.4, 9, z * 0.4, 3);
}

interface Station {
  focus: [number, number, number];
  /** Camera height above, and distance back from, its look target. */
  h: number;
  d: number;
}

const STATIONS: readonly Station[] = [
  { focus: [2.6, 0.9, 4], h: 2.6, d: 6.4 }, // surface: the great abalone
  { focus: [-2, 0.3, -8], h: 5.8, d: 6.4 }, // about: giant greens, a sea star
  { focus: [3, 0.3, -19], h: 5.6, d: 6.2 }, // Karstr: strawberry carpet, plumose
  { focus: [-3, 0.2, -30], h: 5.6, d: 6.4 }, // attendance: an aggregating colony
  { focus: [2, 0.1, -41], h: 6.4, d: 5.2 }, // yardage: shells nested like a marker
  { focus: [-2, 2.0, -52], h: 2.4, d: 6.8 }, // wardrobe: the jacket, drifting
  { focus: [3, 0.6, -63], h: 5.4, d: 6.6 }, // thesis: fish-eating anemones on a rock
  { focus: [-1.5, 0.3, -74], h: 6.0, d: 6.2 }, // data: moonglow, sunburst
  { focus: [0, 0.2, -85], h: 9.5, d: 6.0 }, // shore: the whole pool
];

/* ------------------------------------------------------------------------ */
/* Species                                                                   */
/* ------------------------------------------------------------------------ */

interface Species {
  column: string;
  disc: string;
  base: string;
  tip: string;
  radius: [number, number];
  colH: number;
  len: number;
  thick: number;
  count: number;
  rings: number;
  splay: number;
  bulb?: number;
  bands?: number;
  glow?: number;
}

const SPECIES = {
  // Anthopleura xanthogrammica
  giantGreen: { column: '#2f5a3e', disc: '#8fe0b0', base: '#1f9e6e', tip: '#c8ffd9', radius: [0.5, 0.85], colH: 0.42, len: 0.5, thick: 0.07, count: 84, rings: 4, splay: 1.05 },
  // Anthopleura elegantissima
  aggregating: { column: '#6f7d5a', disc: '#c8d6a8', base: '#9fc38a', tip: '#ff8fc8', radius: [0.18, 0.3], colH: 0.28, len: 0.34, thick: 0.05, count: 40, rings: 3, splay: 1.15 },
  // Corynactis californica
  strawberry: { column: '#d8456b', disc: '#ff6f8f', base: '#ff4f7b', tip: '#fff0f4', radius: [0.15, 0.24], colH: 0.2, len: 0.28, thick: 0.075, count: 30, rings: 3, splay: 0.9, bulb: 0.9 },
  // Urticina grebelnyi
  painted: { column: '#a3233b', disc: '#f08a8a', base: '#d9475e', tip: '#ffd8c8', radius: [0.4, 0.6], colH: 0.38, len: 0.48, thick: 0.08, count: 66, rings: 4, splay: 1.0, bands: 1 },
  // Urticina piscivora
  fishEating: { column: '#b0182c', disc: '#e94b5c', base: '#f6efe6', tip: '#ffffff', radius: [0.45, 0.65], colH: 0.7, len: 0.8, thick: 0.1, count: 48, rings: 3, splay: 0.95 },
  // Anthopleura sola
  sunburst: { column: '#4b5d47', disc: '#c9b4e8', base: '#9db8a6', tip: '#d36bff', radius: [0.4, 0.62], colH: 0.36, len: 0.5, thick: 0.062, count: 72, rings: 4, splay: 1.05 },
  // Metridium farcimen, white and orange
  plumoseWhite: { column: '#f3e9e0', disc: '#fff1e6', base: '#ffffff', tip: '#ffe0c8', radius: [0.3, 0.42], colH: 1.5, len: 0.26, thick: 0.03, count: 120, rings: 5, splay: 1.35 },
  plumoseOrange: { column: '#f39a4d', disc: '#ffc28a', base: '#ffb066', tip: '#fff0dc', radius: [0.28, 0.4], colH: 1.3, len: 0.26, thick: 0.03, count: 110, rings: 5, splay: 1.35 },
  // Anthopleura artemisia
  moonglow: { column: '#3b3630', disc: '#3a4a3f', base: '#4e6d5a', tip: '#7dffcf', radius: [0.3, 0.45], colH: 0.3, len: 0.65, thick: 0.055, count: 56, rings: 3, splay: 1.1, glow: 1 },
  // Cribrinopsis, deep crimson with banded tentacles
  crimson: { column: '#6d1030', disc: '#ff3d6e', base: '#ff2e63', tip: '#ffd1dc', radius: [0.32, 0.5], colH: 0.34, len: 0.46, thick: 0.07, count: 60, rings: 4, splay: 1.0, bands: 1 },
} satisfies Record<string, Species>;

type SpeciesKey = keyof typeof SPECIES;

interface Cluster {
  station: number;
  kind: SpeciesKey;
  count: number;
  spread: number;
  offset?: [number, number];
}

const CLUSTERS: readonly Cluster[] = [
  { station: 0, kind: 'giantGreen', count: 3, spread: 2.6, offset: [-1.5, -0.5] },
  { station: 0, kind: 'strawberry', count: 12, spread: 2.2, offset: [1.2, -1.2] },
  { station: 0, kind: 'sunburst', count: 2, spread: 2.5, offset: [-2.6, 1] },
  { station: 1, kind: 'giantGreen', count: 4, spread: 2.2 },
  { station: 1, kind: 'aggregating', count: 7, spread: 2.6, offset: [1.5, 1] },
  { station: 2, kind: 'strawberry', count: 26, spread: 2.2 },
  { station: 2, kind: 'plumoseWhite', count: 4, spread: 2.4, offset: [-1, -1.5] },
  { station: 2, kind: 'plumoseOrange', count: 3, spread: 2.0, offset: [1.5, -1.5] },
  { station: 3, kind: 'aggregating', count: 34, spread: 2.6 },
  { station: 3, kind: 'giantGreen', count: 1, spread: 0.5, offset: [2.4, -1] },
  { station: 4, kind: 'crimson', count: 3, spread: 3.4 },
  { station: 5, kind: 'painted', count: 5, spread: 3.0, offset: [0, 0] },
  { station: 5, kind: 'crimson', count: 3, spread: 3.0, offset: [1, -1.5] },
  { station: 6, kind: 'fishEating', count: 3, spread: 1.1 },
  { station: 6, kind: 'painted', count: 3, spread: 2.6, offset: [-1.5, 1.5] },
  { station: 6, kind: 'giantGreen', count: 2, spread: 2.8, offset: [1.5, 1.2] },
  { station: 7, kind: 'moonglow', count: 9, spread: 2.4 },
  { station: 7, kind: 'sunburst', count: 5, spread: 2.8, offset: [1.5, -1] },
  { station: 8, kind: 'giantGreen', count: 3, spread: 4 },
  { station: 8, kind: 'strawberry', count: 10, spread: 4 },
  { station: 8, kind: 'plumoseWhite', count: 2, spread: 4 },
];

const SCATTER: readonly [SpeciesKey, number][] = [
  ['giantGreen', 4], ['aggregating', 5], ['strawberry', 4], ['painted', 2], ['sunburst', 3],
  ['plumoseWhite', 1], ['plumoseOrange', 1], ['moonglow', 2], ['crimson', 2], ['fishEating', 1],
];

/* ------------------------------------------------------------------------ */
/* Shader pieces                                                             */
/* ------------------------------------------------------------------------ */

const CAUSTIC_GLSL = /* glsl */ `
vec2 cHash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}
float cCell(vec2 x, float t) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  float f1 = 8.0;
  float f2 = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = 0.5 + 0.5 * sin(t + 6.2831 * cHash(n + g));
      float d = length(g + o - f);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
    }
  }
  return f2 - f1;
}
float caustic(vec2 p, float t) {
  p += 0.25 * vec2(sin(p.y * 1.3 + t * 0.7), cos(p.x * 1.1 - t * 0.6));
  float a = 1.0 - smoothstep(0.0, 0.14, cCell(p, t * 0.8));
  float b = 1.0 - smoothstep(0.0, 0.1, cCell(p * 1.9 + 4.7, t * 1.1));
  return a * 0.8 + b * 0.45;
}
`;

interface Patch {
  key: string;
  vertexHead?: string;
  vertexBegin?: string;
  fragmentHead?: string;
  fragmentColor?: string;
  fragmentEmissive?: string;
}

/* ------------------------------------------------------------------------ */
/* The scene                                                                 */
/* ------------------------------------------------------------------------ */

export async function createTidepool(
  canvas: HTMLCanvasElement,
  options: TidepoolOptions,
): Promise<TidepoolHandle> {
  const [THREE, { GLTFLoader }, { mergeVertices }] = await Promise.all([
    import('three') as Promise<Three>,
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/utils/BufferGeometryUtils.js'),
  ]);

  const reduced =
    options.reducedMotion ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small =
    Math.min(window.innerWidth, window.innerHeight) < 700 ||
    (navigator.hardwareConcurrency ?? 8) <= 4;
  const density = small ? 0.6 : 1;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !small,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.25 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  const scene = new THREE.Scene();
  const deep = new THREE.Color('#0b3439');
  scene.background = deep;
  scene.fog = new THREE.FogExp2(deep, 0.042);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 140);
  const uTime = { value: 0 };
  const rand = mulberry32(20261215);
  const range = (a: number, b: number) => a + (b - a) * rand();

  /* Lights and reflections ------------------------------------------------ */

  scene.add(new THREE.HemisphereLight('#bfe4ea', '#4a2f20', 0.75));
  const sun = new THREE.DirectionalLight('#ffe6c4', 2.1);
  sun.position.set(-6, 14, -8);
  scene.add(sun);
  const rim = new THREE.DirectionalLight('#ff9fc4', 0.6);
  rim.position.set(8, 4, 10);
  scene.add(rim);

  const envTarget = (() => {
    const envScene = new THREE.Scene();
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(10, 48, 24),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            float y = vDir.y;
            vec3 low = vec3(0.02, 0.08, 0.1);
            vec3 mid = vec3(0.1, 0.45, 0.5);
            vec3 top = vec3(0.8, 0.95, 1.0) * 1.5;
            vec3 c = mix(low, mid, smoothstep(-0.4, 0.1, y));
            c = mix(c, top, smoothstep(0.25, 0.95, y));
            c += vec3(0.95, 0.45, 0.75) * 0.5 * exp(-pow((y - 0.08) / 0.09, 2.0));
            c += vec3(1.0, 0.8, 0.45) * 0.35 * exp(-pow((vDir.x - 0.6) / 0.2, 2.0)) * step(0.0, y);
            float s = pow(max(dot(vDir, normalize(vec3(-0.4, 1.0, -0.5))), 0.0), 80.0);
            c += vec3(1.0, 0.95, 0.85) * s * 8.0;
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    );
    envScene.add(sky);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const target = pmrem.fromScene(envScene, 0.02);
    pmrem.dispose();
    sky.geometry.dispose();
    (sky.material as THREE_NS.Material).dispose();
    return target;
  })();
  scene.environment = envTarget.texture;

  /* Material patching: caustics everywhere, plus per-material extras ------- */

  function patch<M extends THREE_NS.Material>(material: M, p: Patch, caustics = 1): M {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uTime;
      let v = shader.vertexShader;
      let f = shader.fragmentShader;
      v = v.replace(
        '#include <common>',
        `#include <common>\nuniform float uTime;\nvarying vec3 vCausticPos;\n${p.vertexHead ?? ''}`,
      );
      if (p.vertexBegin) v = v.replace('#include <begin_vertex>', p.vertexBegin);
      v = v.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        #ifdef USE_INSTANCING
          vCausticPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
          vCausticPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif`,
      );
      f = f.replace(
        '#include <common>',
        `#include <common>\nuniform float uTime;\nvarying vec3 vCausticPos;\n${CAUSTIC_GLSL}\n${p.fragmentHead ?? ''}`,
      );
      if (p.fragmentColor) {
        f = f.replace('#include <color_fragment>', `#include <color_fragment>\n${p.fragmentColor}`);
      }
      f = f.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float underwater = 1.0 - smoothstep(${(WATER - 0.35).toFixed(2)}, ${WATER.toFixed(2)}, vCausticPos.y);
        float cz = caustic(vCausticPos.xz * 0.55, uTime);
        totalEmissiveRadiance += vec3(0.85, 0.95, 0.8) * cz * ${caustics.toFixed(2)} * underwater * diffuseColor.rgb;
        ${p.fragmentEmissive ?? ''}`,
      );
      shader.vertexShader = v;
      shader.fragmentShader = f;
    };
    material.customProgramCacheKey = () => p.key;
    return material;
  }

  /* Floor --------------------------------------------------------------- */

  const floorGeo = new THREE.PlaneGeometry(64, 124, small ? 110 : 160, small ? 210 : 310);
  floorGeo.rotateX(-Math.PI / 2);
  floorGeo.translate(0, 0, -40);
  {
    const pos = floorGeo.attributes.position as THREE_NS.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const sand = new THREE.Color('#8d775a');
    const pebble = new THREE.Color('#4c4640');
    const algae = new THREE.Color('#3f6b3e');
    const coral = new THREE.Color('#d08396');
    const bankRock = new THREE.Color('#2f2b29');
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = floorHeight(x, z);
      pos.setY(i, y);
      c.copy(sand).multiplyScalar(0.8 + 0.35 * fbm(x * 2.1, 4, z * 2.1, 2));
      c.lerp(pebble, smooth(0.55, 0.7, fbm(x * 0.35, 2, z * 0.35, 3)) * 0.85);
      c.lerp(algae, smooth(0.6, 0.74, fbm(x * 0.2, 5, z * 0.2, 3)) * 0.7);
      c.lerp(coral, smooth(0.64, 0.78, fbm(x * 0.5, 7, z * 0.5, 3)) * 0.75);
      c.lerp(bankRock, smooth(0.5, 1.5, y));
      colors.set([c.r, c.g, c.b], i * 3);
    }
    floorGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    floorGeo.computeVertexNormals();
  }
  const floor = new THREE.Mesh(
    floorGeo,
    patch(
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.25 }),
      { key: 'floor' },
      0.75,
    ),
  );
  scene.add(floor);

  /* Rocks --------------------------------------------------------------- */

  const rockMaterial = patch(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, envMapIntensity: 0.35 }),
    { key: 'rock' },
    1,
  );
  const rocks: THREE_NS.Mesh[] = [];

  function makeRock(x: number, z: number, size: number, flat = 0.55, sink = 0.35) {
    const seed = rand() * 100;
    let geo: THREE_NS.BufferGeometry = new THREE.IcosahedronGeometry(1, small ? 3 : 4);
    geo.deleteAttribute('normal');
    geo.deleteAttribute('uv');
    geo = mergeVertices(geo);
    const pos = geo.attributes.position as THREE_NS.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const basalt = new THREE.Color('#2c2927');
    const grey = new THREE.Color('#57504a');
    const crust = new THREE.Color('#d88ba0');
    const barnacle = new THREE.Color('#d8cfb8');
    const mussel = new THREE.Color('#1d2333');
    const c = new THREE.Color();
    const v = new THREE.Vector3();
    const worldY = floorHeight(x, z) - sink * size;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).normalize();
      const r = 1 + 0.42 * (fbm(v.x * 1.4 + seed, v.y * 1.4, v.z * 1.4, 4) - 0.5) +
        0.08 * (noise3(v.x * 6 + seed, v.y * 6, v.z * 6) - 0.5);
      v.multiplyScalar(r);
      v.set(v.x * size, v.y * size * flat, v.z * size * 0.9);
      pos.setXYZ(i, v.x, v.y, v.z);
      const wy = worldY + v.y;
      c.copy(basalt).lerp(grey, fbm(v.x * 1.7, v.y * 1.7 + seed, v.z * 1.7, 3));
      const up = v.y / (size * flat);
      c.lerp(crust, smooth(0.55, 0.7, fbm(v.x * 1.1 + 3, v.y, v.z * 1.1, 3)) * smooth(-0.2, 0.4, up) * 0.85);
      c.lerp(mussel, smooth(0.62, 0.72, noise3(v.x * 3, v.y * 3 + seed, v.z * 3)) * smooth(WATER - 0.6, WATER, wy) * 0.9);
      if (wy > WATER - 0.4 && noise3(v.x * 14, v.y * 14, v.z * 14 + seed) > 0.72) c.lerp(barnacle, 0.85);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, rockMaterial);
    mesh.position.set(x, worldY, z);
    mesh.rotation.y = rand() * Math.PI * 2;
    mesh.updateMatrixWorld();
    scene.add(mesh);
    rocks.push(mesh);
    return mesh;
  }

  for (let z = 14; z > -100; z -= range(5, 8)) {
    makeRock(range(-14, -11) + Math.sin(z * 0.08) * -2.5, z, range(2, 3.6), 0.7, 0.2);
    makeRock(range(11, 14) - Math.sin(z * 0.08) * 2.5, z + range(-2, 2), range(2, 3.6), 0.7, 0.2);
  }
  // Perches at the stations that need them.
  makeRock(STATIONS[1].focus[0] - 0.6, STATIONS[1].focus[2] - 0.4, 1.6, 0.45, 0.5);
  makeRock(STATIONS[6].focus[0], STATIONS[6].focus[2], 1.5, 0.75, 0.25);
  makeRock(STATIONS[3].focus[0] + 2.8, STATIONS[3].focus[2] - 1.5, 1.1, 0.5, 0.4);
  makeRock(STATIONS[0].focus[0] - 2.8, STATIONS[0].focus[2] - 1.6, 1.3, 0.5, 0.45);
  for (let i = 0; i < 22 * density; i++) {
    makeRock(range(-9, 9), range(-92, 10), range(0.5, 1.2), 0.5, 0.45);
  }

  // Cobbles, instanced.
  {
    let geo: THREE_NS.BufferGeometry = new THREE.IcosahedronGeometry(1, 1);
    geo.deleteAttribute('normal');
    geo.deleteAttribute('uv');
    geo = mergeVertices(geo);
    const pos = geo.attributes.position as THREE_NS.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      v.multiplyScalar(1 + 0.25 * (noise3(v.x * 2, v.y * 2, v.z * 2) - 0.5));
      pos.setXYZ(i, v.x, v.y * 0.6, v.z);
    }
    geo.computeVertexNormals();
    const count = Math.round(260 * density);
    const cobbles = new THREE.InstancedMesh(
      geo,
      patch(new THREE.MeshStandardMaterial({ roughness: 0.7, envMapIntensity: 0.5 }), { key: 'cobble' }, 1),
      count,
    );
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    const tones = ['#6d655c', '#3c3834', '#8a8174', '#5a4f57', '#9a8f80', '#2e3436'];
    for (let i = 0; i < count; i++) {
      const x = range(-11, 11);
      const z = range(-95, 14);
      const r = range(0.08, 0.32);
      p.set(x, floorHeight(x, z) + r * 0.15, z);
      q.setFromEuler(e.set(range(-0.3, 0.3), rand() * Math.PI * 2, range(-0.3, 0.3)));
      s.set(r * range(0.9, 1.4), r, r * range(0.8, 1.2));
      cobbles.setMatrixAt(i, m.compose(p, q, s));
      cobbles.setColorAt(i, new THREE.Color(tones[i % tones.length]).multiplyScalar(range(0.8, 1.15)));
    }
    scene.add(cobbles);
  }

  /* Surface sampling ---------------------------------------------------- */

  const raycaster = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  const UP = new THREE.Vector3(0, 1, 0);

  function surfaceAt(x: number, z: number): { point: THREE_NS.Vector3; normal: THREE_NS.Vector3 } {
    const fy = floorHeight(x, z);
    raycaster.set(new THREE.Vector3(x, 30, z), down);
    const hit = raycaster.intersectObjects(rocks, false)[0];
    if (hit && hit.point.y > fy && hit.face) {
      const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
      return { point: hit.point.clone(), normal: n };
    }
    const e = 0.15;
    const n = new THREE.Vector3(
      floorHeight(x - e, z) - floorHeight(x + e, z),
      2 * e,
      floorHeight(x, z - e) - floorHeight(x, z + e),
    ).normalize();
    return { point: new THREE.Vector3(x, fy, z), normal: n };
  }

  /* Anemones ------------------------------------------------------------ */

  interface Anemone {
    pos: THREE_NS.Vector3;
    radius: number;
    tStart: number;
    tCount: number;
    retract: number;
    touchedUntil: number;
  }

  interface Placement {
    species: Species;
    point: THREE_NS.Vector3;
    quat: THREE_NS.Quaternion;
    radius: number;
  }

  const placements: Placement[] = [];

  function place(kind: SpeciesKey, cx: number, cz: number, spread: number) {
    const species: Species = SPECIES[kind];
    for (let attempt = 0; attempt < 8; attempt++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * spread;
      const x = cx + Math.cos(a) * d;
      const z = cz + Math.sin(a) * d;
      const radius = range(species.radius[0], species.radius[1]);
      const clash = placements.some(
        (p) => Math.hypot(p.point.x - x, p.point.z - z) < (p.radius + radius) * 0.85,
      );
      if (clash) continue;
      const { point, normal } = surfaceAt(x, z);
      if (point.y > WATER - 0.3 - species.colH) continue;
      const axis = normal.clone().lerp(UP, 0.45).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(UP, axis);
      quat.multiply(new THREE.Quaternion().setFromAxisAngle(UP, rand() * Math.PI * 2));
      placements.push({ species, point, quat, radius });
      return;
    }
  }

  for (const cluster of CLUSTERS) {
    const [fx, , fz] = STATIONS[cluster.station].focus;
    const [ox, oz] = cluster.offset ?? [0, 0];
    for (let i = 0; i < Math.max(1, Math.round(cluster.count * (cluster.count > 4 ? density : 1))); i++) {
      place(cluster.kind, fx + ox, fz + oz, cluster.spread);
    }
  }
  {
    const total = SCATTER.reduce((sum, [, w]) => sum + w, 0);
    for (let i = 0; i < 70 * density; i++) {
      let pick = rand() * total;
      let kind: SpeciesKey = SCATTER[0][0];
      for (const [k, w] of SCATTER) {
        pick -= w;
        if (pick <= 0) { kind = k; break; }
      }
      place(kind, range(-10, 10), range(-92, 10), 0.1);
    }
  }

  function tentaclePlan(species: Species, radius: number) {
    const f = radius / ((species.radius[0] + species.radius[1]) / 2);
    const out: { rr: number; theta: number; frac: number; len: number; thick: number }[] = [];
    const norm = (species.rings + 1) / 2;
    for (let k = 1; k <= species.rings; k++) {
      const frac = k / species.rings;
      const per = Math.max(5, Math.round((species.count * frac) / norm));
      const rr = radius * (0.32 + 0.66 * frac);
      for (let j = 0; j < per; j++) {
        out.push({
          rr,
          theta: (j / per) * Math.PI * 2 + k * 0.37 + rand() * 0.08,
          frac,
          len: species.len * 1.25 * f * (1.05 - 0.28 * frac) * range(0.85, 1.15),
          thick: species.thick * 0.58 * f * range(0.85, 1.15),
        });
      }
    }
    return out;
  }

  const plans = placements.map((p) => tentaclePlan(p.species, p.radius));
  const tentacleTotal = plans.reduce((sum, p) => sum + p.length, 0);

  // A tapered tentacle with a rounded tip, base at y = 0 and tip at y = 1.
  const tentacleGeo = (() => {
    const pts: THREE_NS.Vector2[] = [];
    const rows = small ? 7 : 9;
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      pts.push(new THREE.Vector2(Math.max(0.001, (1 - 0.8 * t) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 10)))), t));
    }
    return new THREE.LatheGeometry(pts, small ? 5 : 6);
  })();

  const aBase = new Float32Array(tentacleTotal * 4);
  const aTip = new Float32Array(tentacleTotal * 4);
  const aParams = new Float32Array(tentacleTotal * 4);
  const tentacleMaterial = patch(
    new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0, envMapIntensity: 0.6 }),
    {
      key: 'tentacle',
      vertexHead: /* glsl */ `
        attribute vec4 aBase;
        attribute vec4 aTip;
        attribute vec4 aParams;
        varying vec3 vTint;
        varying float vGlow;
        varying float vT;`,
      vertexBegin: /* glsl */ `
        vec3 transformed = vec3(position);
        float t = clamp(position.y, 0.0, 1.0);
        float bulb = aParams.x * exp(-pow((t - 0.84) / 0.09, 2.0));
        transformed.xz *= 1.0 + bulb;
        float r = aParams.w;
        transformed.y *= mix(1.0, 0.16, r);
        transformed.xz *= mix(1.0, 1.25, r);
        float ph = aBase.w;
        float bend = t * t * aTip.w * (1.0 - 0.85 * r);
        transformed.x += (sin(uTime * 1.15 + ph) + 0.35 * sin(uTime * 2.3 + ph * 1.7)) * bend;
        transformed.z += cos(uTime * 0.9 + ph * 1.3) * 0.6 * bend;
        vT = t;
        vec3 c = mix(aBase.rgb, aTip.rgb, smoothstep(0.2, 1.0, t));
        float band = aParams.y * step(0.5, fract(t * 3.5));
        vTint = mix(c, aTip.rgb, band * 0.55);
        vGlow = aParams.z;`,
      fragmentHead: /* glsl */ `
        varying vec3 vTint;
        varying float vGlow;
        varying float vT;`,
      fragmentColor: 'diffuseColor.rgb *= vTint;',
      fragmentEmissive: /* glsl */ `
        totalEmissiveRadiance += vTint * (0.14 + vGlow * smoothstep(0.55, 1.0, vT) * 1.1);`,
    },
    0.8,
  );
  const tentacles = new THREE.InstancedMesh(tentacleGeo, tentacleMaterial, tentacleTotal);
  tentacles.frustumCulled = false;

  const columnGeo = (() => {
    const pts: THREE_NS.Vector2[] = [];
    for (let i = 0; i <= 8; i++) {
      const y = i / 8;
      pts.push(new THREE.Vector2(0.8 + 0.08 * Math.sin(y * Math.PI) + 0.14 * y * y * y, y));
    }
    const geo = new THREE.LatheGeometry(pts, 28);
    const pos = geo.attributes.position as THREE_NS.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const a = Math.atan2(pos.getZ(i), pos.getX(i));
      const y = pos.getY(i);
      const shade = (0.55 + 0.45 * smooth(0, 0.7, y)) * (0.84 + 0.16 * Math.cos(a * 14));
      colors.set([shade, shade, shade], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  })();
  const discGeo = (() => {
    // Rings rather than a fan, so the disc can carry a radial gradient and dome.
    const ring = new THREE.RingGeometry(0.02, 1, 36, 4);
    ring.rotateX(-Math.PI / 2);
    const pos = ring.attributes.position as THREE_NS.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      pos.setY(i, 0.1 * (1 - r * r));
      const shade = (0.42 + 0.58 * smooth(0, 0.6, r)) * (0.88 + 0.12 * Math.cos(Math.atan2(z, x) * 18));
      colors.set([shade, shade, shade], i * 3);
    }
    ring.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    ring.computeVertexNormals();
    return ring;
  })();
  const columns = new THREE.InstancedMesh(
    columnGeo,
    patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, envMapIntensity: 0.5 }), { key: 'column' }, 0.8),
    placements.length,
  );
  const discs = new THREE.InstancedMesh(
    discGeo,
    patch(
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, envMapIntensity: 0.7 }),
      { key: 'disc' },
      0.6,
    ),
    placements.length,
  );

  const anemones: Anemone[] = [];
  {
    const root = new THREE.Matrix4();
    const local = new THREE.Matrix4();
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const axis = new THREE.Vector3();
    const col = new THREE.Color();
    const baseC = new THREE.Color();
    const tipC = new THREE.Color();
    let t = 0;
    placements.forEach((p, i) => {
      const sp = p.species;
      const f = p.radius / ((sp.radius[0] + sp.radius[1]) / 2);
      const colH = sp.colH * f;
      root.compose(p.point, p.quat, new THREE.Vector3(1, 1, 1));
      columns.setMatrixAt(i, m.multiplyMatrices(root, local.makeScale(p.radius, colH, p.radius)));
      columns.setColorAt(i, col.set(sp.column).offsetHSL(range(-0.02, 0.02), 0, range(-0.05, 0.05)));
      local.compose(v.set(0, colH, 0), q.identity(), s.set(p.radius, p.radius, p.radius));
      discs.setMatrixAt(i, m.multiplyMatrices(root, local));
      discs.setColorAt(i, col.set(sp.disc));

      const hueShift = range(-0.025, 0.025);
      baseC.set(sp.base).offsetHSL(hueShift, 0, range(-0.04, 0.04));
      tipC.set(sp.tip).offsetHSL(hueShift, 0, 0);
      const phase = rand() * Math.PI * 2;
      const start = t;
      for (const tp of plans[i]) {
        const a = 0.12 + sp.splay * 0.85 * tp.frac + range(-0.06, 0.12);
        axis.set(Math.sin(a) * Math.cos(tp.theta), Math.cos(a), Math.sin(a) * Math.sin(tp.theta));
        q.setFromUnitVectors(UP, axis);
        const dome = 0.1 * (1 - (tp.rr / p.radius) ** 2) * p.radius;
        local.compose(
          v.set(tp.rr * Math.cos(tp.theta), colH + dome, tp.rr * Math.sin(tp.theta)),
          q,
          s.set(tp.thick, tp.len, tp.thick),
        );
        tentacles.setMatrixAt(t, m.multiplyMatrices(root, local));
        aBase.set([baseC.r, baseC.g, baseC.b, phase + tp.theta * 1.7 + rand() * 0.6], t * 4);
        aTip.set([tipC.r, tipC.g, tipC.b, (tp.len * 0.2) / tp.thick], t * 4);
        aParams.set([sp.bulb ?? 0, sp.bands ?? 0, sp.glow ?? 0, 0], t * 4);
        t++;
      }
      anemones.push({
        pos: p.point.clone().add(v.set(0, colH, 0).applyQuaternion(p.quat)),
        radius: p.radius,
        tStart: start,
        tCount: t - start,
        retract: 0,
        touchedUntil: 0,
      });
    });
  }
  tentacleGeo.setAttribute('aBase', new THREE.InstancedBufferAttribute(aBase, 4));
  tentacleGeo.setAttribute('aTip', new THREE.InstancedBufferAttribute(aTip, 4));
  const paramsAttr = new THREE.InstancedBufferAttribute(aParams, 4);
  paramsAttr.setUsage(THREE.DynamicDrawUsage);
  tentacleGeo.setAttribute('aParams', paramsAttr);
  scene.add(columns, discs, tentacles);

  /* Abalone ------------------------------------------------------------- */

  const nacreTexture = (() => {
    const w = 512, h = 256;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d')!;
    const img = ctx.createImageData(w, h);
    const stops = ['#1d5f6b', '#3fb8a8', '#8fe3c8', '#7a5cc9', '#e48ab8', '#f2c98a', '#d9e6ea', '#3f8fb8', '#1d5f6b']
      .map((hex) => new THREE.Color(hex));
    const c = new THREE.Color();
    const pearl = new THREE.Color('#e6ecec');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const v = y / h;
        const warp = fbm(Math.cos(u * Math.PI * 2) * 2 + 5, Math.sin(u * Math.PI * 2) * 2, v * 3, 3);
        const s = (((v * 9 + warp * 2.2 + 0.15 * Math.sin(u * Math.PI * 14)) % 1) + 1) % 1;
        const idx = s * (stops.length - 1);
        const i0 = Math.floor(idx);
        c.copy(stops[i0]).lerp(stops[Math.min(i0 + 1, stops.length - 1)], fade(idx - i0));
        c.lerp(pearl, 0.4);
        const shine = 0.75 + 0.35 * fbm(u * 40, v * 8, 1, 2);
        // silvery margin at the rim, deeper green at the apex
        c.lerp(new THREE.Color('#e8f1f2'), smooth(0.12, 0.0, v) * 0.7);
        c.multiplyScalar(shine * (0.7 + 0.3 * smooth(1, 0.6, v)));
        const k = (y * w + x) * 4;
        c.convertLinearToSRGB();
        img.data[k] = Math.min(255, c.r * 255);
        img.data[k + 1] = Math.min(255, c.g * 255);
        img.data[k + 2] = Math.min(255, c.b * 255);
        img.data[k + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  })();

  function deformShell(x: number, y: number, z: number, out: THREE_NS.Vector3) {
    const hgt = Math.max(0, y);
    const ridge = 1 + 0.022 * Math.sin(hgt * 46) * (1 - hgt);
    const nx = (x + 0.55 * Math.pow(hgt, 1.6)) * ridge;
    const nz = (z * 0.72 + 0.08 * hgt * hgt) * ridge;
    const ny = hgt * 0.36 * (1 + 0.14 * x);
    return out.set(nx, ny, nz);
  }

  const shellGeo = (() => {
    const g = new THREE.SphereGeometry(1, small ? 56 : 80, small ? 20 : 28, 0, Math.PI * 2, 0, Math.PI / 2);
    const pos = g.attributes.position as THREE_NS.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const brick = new THREE.Color('#9a3d2c');
    const rust = new THREE.Color('#c0613f');
    const foul = new THREE.Color('#7f8f6a');
    const coral = new THREE.Color('#c98394');
    const c = new THREE.Color();
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      deformShell(x, y, z, v);
      pos.setXYZ(i, v.x, v.y, v.z);
      c.copy(brick).lerp(rust, 0.5 + 0.5 * Math.sin(y * 46));
      c.lerp(foul, smooth(0.55, 0.7, fbm(x * 3, y * 3, z * 3, 3)) * 0.8);
      c.lerp(coral, smooth(0.62, 0.75, fbm(x * 4 + 9, y * 4, z * 4, 3)) * 0.7);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  })();

  const shellOuter = patch(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, envMapIntensity: 0.6 }),
    { key: 'shell-outer' },
    0.9,
  );
  const shellNacre = patch(
    new THREE.MeshPhysicalMaterial({
      map: nacreTexture,
      side: THREE.BackSide,
      roughness: 0.14,
      metalness: 0.3,
      iridescence: 1,
      iridescenceIOR: 1.5,
      iridescenceThicknessRange: [200, 850],
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.7,
    }),
    { key: 'shell-nacre', fragmentEmissive: 'totalEmissiveRadiance += diffuseColor.rgb * 0.08;' },
    0.5,
  );
  const holeMaterial = new THREE.MeshStandardMaterial({ color: '#120d10', roughness: 0.9, side: THREE.DoubleSide });
  const holeGeo = new THREE.CircleGeometry(0.022, 12);
  const lipGeo = new THREE.TorusGeometry(0.03, 0.009, 6, 14);

  function makeAbalone(): THREE_NS.Group {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(shellGeo, shellOuter), new THREE.Mesh(shellGeo, shellNacre));
    const v = new THREE.Vector3();
    const n = new THREE.Vector3();
    const e = 0.01;
    for (let i = 0; i < 7; i++) {
      const phi = 0.35 + i * 0.2;
      const hgt = 0.16 + i * 0.035;
      const rr = Math.sqrt(1 - hgt * hgt);
      const px = Math.cos(phi) * rr, pz = Math.sin(phi) * rr;
      deformShell(px, hgt, pz, v);
      // Surface normal by finite differences of the deformation.
      const a = deformShell(px, hgt + e, pz, new THREE.Vector3()).sub(v);
      const b = deformShell(Math.cos(phi + e) * rr, hgt, Math.sin(phi + e) * rr, new THREE.Vector3()).sub(v);
      n.crossVectors(b, a).normalize();
      if (n.y < 0) n.negate();
      const qd = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
      const outer = new THREE.Mesh(holeGeo, holeMaterial);
      outer.position.copy(v).addScaledVector(n, 0.006);
      outer.quaternion.copy(qd);
      const inner = outer.clone();
      inner.position.copy(v).addScaledVector(n, -0.006);
      const lip = new THREE.Mesh(lipGeo, shellOuter);
      lip.position.copy(v).addScaledVector(n, 0.004);
      lip.quaternion.copy(qd);
      group.add(outer, inner, lip);
    }
    return group;
  }

  // The great abalone at the surface station: nacre up, tilted to the reader.
  const hero = new THREE.Group();
  {
    const shell = makeAbalone();
    shell.rotation.x = Math.PI;
    shell.position.y = 0.36;
    shell.scale.setScalar(1.35);
    const tilt = new THREE.Group();
    tilt.add(shell);
    tilt.rotation.x = 0.5;
    hero.add(tilt);
    const [x, y, z] = STATIONS[0].focus;
    hero.position.set(x, y, z);
    scene.add(hero);
  }

  function dropShell(x: number, z: number, scale: number, flipped: boolean, yaw = rand() * Math.PI * 2) {
    const { point, normal } = surfaceAt(x, z);
    const shell = makeAbalone();
    const holder = new THREE.Group();
    if (flipped) {
      shell.rotation.x = Math.PI;
      shell.position.y = 0.36;
    }
    shell.rotation.y = yaw;
    holder.add(shell);
    holder.scale.setScalar(scale);
    holder.position.copy(point).addScaledVector(normal, -0.03);
    holder.quaternion.setFromUnitVectors(UP, normal.clone().lerp(UP, 0.5).normalize());
    scene.add(holder);
  }

  // Yardage: shells nested in rows, alternately end for end, like a marker.
  {
    const [fx, , fz] = STATIONS[4].focus;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const flip = (row + col) % 2 === 0;
        dropShell(fx - 2.1 + col * 1.4, fz - 1.3 + row * 1.0, 0.55, flip, flip ? 0 : Math.PI);
      }
    }
  }
  for (let i = 0; i < 12 * density; i++) {
    dropShell(range(-9, 9), range(-92, 8), range(0.3, 0.6), rand() < 0.55);
  }
  dropShell(STATIONS[8].focus[0] + 1.2, STATIONS[8].focus[2] + 1, 0.9, true);
  dropShell(STATIONS[8].focus[0] - 2.2, STATIONS[8].focus[2] - 0.5, 0.7, false);

  /* Turban snails ------------------------------------------------------- */
  {
    const pts: THREE_NS.Vector2[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      pts.push(new THREE.Vector2(Math.sin(Math.min(1, t * 1.3) * Math.PI * 0.5) * (1 - t * 0.92) + 0.001, t * 1.1));
    }
    const geo = new THREE.LatheGeometry(pts, 14);
    const pos = geo.attributes.position as THREE_NS.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const shell = new THREE.Color('#2a1f2c');
    const worn = new THREE.Color('#d9783a');
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const k = 1 + 0.07 * Math.sin(a + y * 24);
      pos.setXYZ(i, x * k, y, z * k);
      c.copy(shell).lerp(worn, smooth(0.8, 1.05, y));
      colors.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const count = Math.round(60 * density);
    const snails = new THREE.InstancedMesh(
      geo,
      patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, envMapIntensity: 0.8 }), { key: 'snail' }, 0.8),
      count,
    );
    const m = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
      const near = STATIONS[Math.floor(rand() * STATIONS.length)].focus;
      const x = near[0] + range(-4, 4);
      const z = near[2] + range(-4, 4);
      const { point, normal } = surfaceAt(x, z);
      const q = new THREE.Quaternion().setFromUnitVectors(UP, normal);
      q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), range(-0.4, 0.4)));
      const sc = range(0.1, 0.17);
      snails.setMatrixAt(i, m.compose(point, q, new THREE.Vector3(sc, sc, sc)));
    }
    scene.add(snails);
  }

  /* Ochre sea stars ----------------------------------------------------- */

  function makeStar(x: number, z: number, size: number, hex: string) {
    const R = 32, T = 90;
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const base = new THREE.Color(hex);
    const dot = new THREE.Color('#f3e6d6');
    const curl = rand() * 10;
    const c = new THREE.Color();
    for (let s = 0; s <= R; s++) {
      for (let t = 0; t < T; t++) {
        const th = (t / T) * Math.PI * 2;
        const reach = 0.36 + 0.64 * Math.pow(Math.abs(Math.cos(2.5 * th)), 0.9);
        const r = (s / R) * reach;
        const px = Math.cos(th) * r;
        const pz = Math.sin(th) * r;
        const arm = Math.pow(Math.abs(Math.cos(2.5 * th)), 0.6);
        let py = 0.24 * Math.sqrt(Math.max(0, 1 - (s / R) ** 2)) * (0.6 + 0.4 * arm);
        py += 0.03 * Math.sin(r * 5 + curl + th) * r;
        py += 0.012 * noise3(px * 30, 0, pz * 30);
        positions.push(px * size, py * size, pz * size);
        c.copy(base).multiplyScalar(0.85 + 0.3 * noise3(px * 8, 1, pz * 8));
        if (noise3(px * 38, 2, pz * 38) > 0.74) c.lerp(dot, 0.8);
        colors.push(c.r, c.g, c.b);
      }
    }
    for (let s = 0; s < R; s++) {
      for (let t = 0; t < T; t++) {
        const a = s * T + t;
        const b = s * T + ((t + 1) % T);
        const c2 = (s + 1) * T + t;
        const d = (s + 1) * T + ((t + 1) % T);
        indices.push(a, c2, b, b, c2, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(
      geo,
      patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, envMapIntensity: 0.4, side: THREE.DoubleSide }), { key: 'star' }, 0.9),
    );
    const { point, normal } = surfaceAt(x, z);
    mesh.position.copy(point).addScaledVector(normal, 0.03);
    mesh.quaternion.setFromUnitVectors(UP, normal);
    mesh.rotateY(rand() * Math.PI * 2);
    scene.add(mesh);
  }

  makeStar(STATIONS[1].focus[0] + 2.2, STATIONS[1].focus[2] + 1.2, 0.9, '#6b2a5e');
  makeStar(STATIONS[0].focus[0] - 1.4, STATIONS[0].focus[2] + 1.6, 0.7, '#d46b2a');
  makeStar(STATIONS[8].focus[0] - 1, STATIONS[8].focus[2] + 1.6, 1.0, '#d46b2a');
  makeStar(STATIONS[8].focus[0] + 2.6, STATIONS[8].focus[2] - 1, 0.8, '#6b2a5e');
  makeStar(STATIONS[6].focus[0] - 2.4, STATIONS[6].focus[2] + 0.4, 0.75, '#c2562b');

  /* Water surface ------------------------------------------------------- */

  const surface = new THREE.Mesh(
    new THREE.PlaneGeometry(64, 124, 1, 1).rotateX(-Math.PI / 2).translate(0, WATER, -40),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime },
      vertexShader: /* glsl */ `
        varying vec3 vW;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vW;
        float hgt(vec2 p, float t) {
          p += 0.6 * vec2(sin(p.y * 0.37 + t * 0.2), cos(p.x * 0.41 - t * 0.17));
          return sin(dot(p, vec2(0.83, 0.56)) * 1.9 + t * 1.1) * 0.5 +
            sin(dot(p, vec2(-0.38, 0.92)) * 2.6 - t * 0.9) * 0.35 +
            sin(dot(p, vec2(0.97, -0.24)) * 3.7 + t * 1.6) * 0.2 +
            sin(dot(p, vec2(0.21, 0.98)) * 6.1 - t * 2.2) * 0.1;
        }
        void main() {
          vec2 p = vW.xz;
          float t = uTime;
          float e = 0.05;
          float dx = (hgt(p + vec2(e, 0.0), t) - hgt(p - vec2(e, 0.0), t)) / (2.0 * e);
          float dz = (hgt(p + vec2(0.0, e), t) - hgt(p - vec2(0.0, e), t)) / (2.0 * e);
          vec3 n = normalize(vec3(-dx * 0.08, 1.0, -dz * 0.08));
          vec3 v = normalize(cameraPosition - vW);
          float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
          vec3 sun = normalize(vec3(-0.35, 1.0, -0.6));
          float spec = pow(max(dot(n, normalize(sun + v)), 0.0), 420.0) * 0.6;
          vec3 col = mix(vec3(0.04, 0.26, 0.28), vec3(0.55, 0.78, 0.82), fres);
          float a = 0.05 + fres * 0.2 + spec * 1.1;
          gl_FragColor = vec4(col + spec * vec3(1.0, 0.96, 0.88) * 2.2, clamp(a, 0.0, 0.85));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  surface.renderOrder = 2;
  scene.add(surface);

  /* Drifting plankton --------------------------------------------------- */

  {
    const count = Math.round(1100 * density);
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions.set([range(-13, 13), range(-0.4, WATER - 0.1), range(-96, 14)], i * 3);
      seeds[i] = rand();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    const points = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime, uPx: { value: renderer.getPixelRatio() } },
        vertexShader: /* glsl */ `
          uniform float uTime;
          uniform float uPx;
          attribute float aSeed;
          varying float vA;
          void main() {
            vec3 p = position;
            p.y += mod(uTime * 0.04 * (0.5 + aSeed) + aSeed * 3.0, 1.2) - 0.6;
            p.x += sin(uTime * 0.3 + aSeed * 20.0) * 0.3;
            p.z += cos(uTime * 0.25 + aSeed * 13.0) * 0.3;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = (1.5 + aSeed * 3.5) * uPx * 8.0 / -mv.z;
            vA = smoothstep(45.0, 4.0, -mv.z) * (0.25 + 0.5 * aSeed);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          varying float vA;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            gl_FragColor = vec4(vec3(0.78, 0.97, 0.92), smoothstep(0.5, 0.0, d) * vA);
          }`,
      }),
    );
    points.frustumCulled = false;
    scene.add(points);
  }

  /* The jacket ---------------------------------------------------------- */

  const specimen = new THREE.Group();
  {
    const [x, y, z] = STATIONS[options.specimenStation ?? 5].focus;
    specimen.position.set(x, y, z);
    scene.add(specimen);
  }
  let specimenRequested = false;
  function loadSpecimen() {
    if (specimenRequested || !options.specimenUrl) return;
    specimenRequested = true;
    new GLTFLoader().load(options.specimenUrl, (gltf) => {
      const model = gltf.scene;
      model.traverse((o) => {
        const mesh = o as THREE_NS.Mesh;
        if (!mesh.isMesh) return;
        const old = mesh.material as THREE_NS.MeshStandardMaterial;
        // Scans carry their lighting in the texture; light them only by the pool.
        mesh.material = new THREE.MeshBasicMaterial({ map: old.map ?? null, color: old.map ? 0xffffff : old.color });
        old.dispose();
      });
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const scale = 2.6 / Math.max(size.x, size.y, size.z);
      model.position.sub(center).multiplyScalar(scale);
      model.scale.setScalar(scale);
      specimen.add(model);
      dirty = true;
    });
  }

  /* Camera path --------------------------------------------------------- */

  let camCurve: THREE_NS.CatmullRomCurve3;
  let lookCurve: THREE_NS.CatmullRomCurve3;
  const n = Math.min(options.sides.length, STATIONS.length);

  function buildPaths() {
    const aspect = camera.aspect;
    const cams: THREE_NS.Vector3[] = [];
    const looks: THREE_NS.Vector3[] = [];
    for (let i = 0; i < n; i++) {
      const st = STATIONS[i];
      const dist = Math.hypot(st.h, st.d);
      const visibleWidth = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect;
      const shift = aspect > 1.1 ? visibleWidth * 0.22 : 0;
      const side = options.sides[i];
      const sx = side === 'left' ? -shift : side === 'right' ? shift : 0;
      // On narrow screens the panel covers the bottom; aim a little lower so
      // the feature sits in the top half.
      const sz = aspect <= 1.1 ? 1.4 : 0;
      const look = new THREE.Vector3(st.focus[0] + sx, st.focus[1], st.focus[2] + sz);
      looks.push(look);
      cams.push(new THREE.Vector3(look.x, look.y + st.h, look.z + st.d));
    }
    camCurve = new THREE.CatmullRomCurve3(cams, false, 'centripetal');
    lookCurve = new THREE.CatmullRomCurve3(looks, false, 'centripetal');
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    buildPaths();
    dirty = true;
  }

  /* Interaction: anemones close when the pointer passes over them -------- */

  const pointer = new THREE.Vector2(0, 0);
  const parallax = new THREE.Vector2(0, 0);
  const touchPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.2);
  const hitPoint = new THREE.Vector3();

  function onPointer(event: PointerEvent) {
    pointer.set((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    if (!raycaster.ray.intersectPlane(touchPlane, hitPoint)) return;
    for (const a of anemones) {
      const d = Math.hypot(a.pos.x - hitPoint.x, a.pos.z - hitPoint.z);
      if (d < a.radius + 0.45) a.touchedUntil = clock + 1.4;
    }
    dirty = true;
  }

  /* Loop ---------------------------------------------------------------- */

  let target = 0;
  let current = 0;
  let clock = 0;
  let last = performance.now();
  let raf = 0;
  let dirty = true;
  const camPos = new THREE.Vector3();
  const lookAt = new THREE.Vector3();

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.12, (now - last) / 1000);
    last = now;
    clock += dt;

    const before = current;
    current = reduced ? target : current + (target - current) * (1 - Math.exp(-dt * 2.6));
    if (Math.abs(current - before) > 1e-5) dirty = true;

    // Anemones: close fast, open slowly.
    let changed = false;
    for (const a of anemones) {
      const goal = clock < a.touchedUntil ? 1 : 0;
      if (a.retract === goal) continue;
      const rate = goal > a.retract ? 5 : 0.6;
      a.retract = goal > a.retract
        ? Math.min(goal, a.retract + rate * dt)
        : Math.max(goal, a.retract - rate * dt);
      for (let i = a.tStart; i < a.tStart + a.tCount; i++) aParams[i * 4 + 3] = a.retract;
      changed = true;
    }
    if (changed) {
      paramsAttr.needsUpdate = true;
      dirty = true;
    }

    if (!reduced) {
      uTime.value = clock;
      parallax.lerp(pointer, 1 - Math.exp(-dt * 2));
      hero.rotation.y = Math.sin(clock * 0.18) * 0.5;
      hero.position.y = STATIONS[0].focus[1] + Math.sin(clock * 0.6) * 0.06;
      specimen.rotation.y = clock * 0.35;
      specimen.position.y = STATIONS[options.specimenStation ?? 5].focus[1] + Math.sin(clock * 0.5) * 0.12;
      dirty = true;
    }

    if (current > (options.specimenStation ?? 5) - 2) loadSpecimen();

    if (!dirty) return;
    dirty = false;
    const u = n > 1 ? Math.min(1, Math.max(0, current / (n - 1))) : 0;
    camCurve.getPoint(u, camPos);
    lookCurve.getPoint(u, lookAt);
    camPos.x += parallax.x * 0.5;
    camPos.y += parallax.y * 0.25;
    camera.position.copy(camPos);
    camera.lookAt(lookAt);
    renderer.render(scene, camera);
  }

  function onVisibility() {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('pointerdown', onPointer, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  raf = requestAnimationFrame(frame);

  return {
    setProgress(station: number) {
      target = Math.min(Math.max(station, 0), n - 1);
      dirty = true;
    },
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
      scene.traverse((o) => {
        const mesh = o as THREE_NS.Mesh;
        mesh.geometry?.dispose();
        const mat = mesh.material as THREE_NS.Material | THREE_NS.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose();
      });
      nacreTexture.dispose();
      envTarget.dispose();
      renderer.dispose();
    },
  };
}
