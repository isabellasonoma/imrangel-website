/**
 * Sea anemones as specimens: a ribbed column, an oral disc, and rings of
 * tentacles drawn as one instanced mesh. Sway, the colour gradient from base to
 * tip, knobbed tips, banding and a faint glow are all in the vertex shader, so
 * a hundred anemones cost one draw call for their tentacles.
 *
 * Each anemone can close (`retract` 0 → 1) and reopen, as real ones do when
 * touched. The stage drives that from scroll and pointer.
 */
import type * as THREE_NS from 'three';
import { mulberry32, smooth } from './noise';

type Three = typeof THREE_NS;

export interface Species {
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

/** Nine species of the Pacific coast, coloured from life. */
export const SPECIES = {
  // Anthopleura xanthogrammica
  giantGreen: { column: '#2f5a3e', disc: '#8fe0b0', base: '#1f9e6e', tip: '#c8ffd9', radius: [0.5, 0.85], colH: 0.42, len: 0.62, thick: 0.04, count: 96, rings: 4, splay: 1.05 },
  // Anthopleura elegantissima
  aggregating: { column: '#6f7d5a', disc: '#c8d6a8', base: '#8fb87a', tip: '#ff7fbf', radius: [0.22, 0.34], colH: 0.3, len: 0.45, thick: 0.03, count: 46, rings: 3, splay: 1.15 },
  // Corynactis californica
  strawberry: { column: '#d8456b', disc: '#ff6f8f', base: '#ff4f7b', tip: '#fff0f4', radius: [0.3, 0.4], colH: 0.3, len: 0.42, thick: 0.05, count: 40, rings: 3, splay: 0.95, bulb: 0.9 },
  // Urticina grebelnyi
  painted: { column: '#a3233b', disc: '#f08a8a', base: '#d9475e', tip: '#ffd8c8', radius: [0.5, 0.7], colH: 0.42, len: 0.6, thick: 0.047, count: 80, rings: 4, splay: 1.0, bands: 1 },
  // Urticina piscivora
  fishEating: { column: '#b0182c', disc: '#e94b5c', base: '#f4ece2', tip: '#ffffff', radius: [0.5, 0.7], colH: 0.7, len: 0.95, thick: 0.058, count: 56, rings: 3, splay: 0.95 },
  // Anthopleura sola
  sunburst: { column: '#4b5d47', disc: '#c9b4e8', base: '#8fb39c', tip: '#c35bff', radius: [0.6, 0.85], colH: 0.4, len: 0.7, thick: 0.036, count: 110, rings: 5, splay: 1.05 },
  // Metridium farcimen
  plumose: { column: '#f39a4d', disc: '#ffc28a', base: '#ffb066', tip: '#fff0dc', radius: [0.32, 0.42], colH: 1.3, len: 0.32, thick: 0.018, count: 140, rings: 5, splay: 1.35 },
  // Anthopleura artemisia
  moonglow: { column: '#3b3630', disc: '#3a4a3f', base: '#4e6d5a', tip: '#5cf2bd', radius: [0.42, 0.55], colH: 0.34, len: 0.8, thick: 0.032, count: 64, rings: 3, splay: 1.1, glow: 1 },
  // Cribrinopsis
  crimson: { column: '#6d1030', disc: '#ff3d6e', base: '#ff2e63', tip: '#ffd1dc', radius: [0.45, 0.6], colH: 0.36, len: 0.58, thick: 0.04, count: 72, rings: 4, splay: 1.0, bands: 1 },
} satisfies Record<string, Species>;

export type SpeciesKey = keyof typeof SPECIES;

export interface AnemonePlacement {
  kind: SpeciesKey;
  x: number;
  z: number;
  /** Overrides the species' radius range. */
  radius?: number;
  /** Lean, in radians, and its direction. */
  lean?: number;
  leanDir?: number;
}

export interface AnemoneHandle {
  center: THREE_NS.Vector3;
  radius: number;
  retract: number;
  /** Where the retract is heading; the stage sets it. */
  goal: number;
}

export interface AnemoneField {
  object: THREE_NS.Group;
  anemones: AnemoneHandle[];
  /** Ease every anemone toward its goal. Returns true if anything moved. */
  step: (dt: number) => boolean;
}

/** A tapered tentacle with a rounded tip, base at y = 0 and tip at y = 1. */
function tentacleGeometry(THREE: Three): THREE_NS.LatheGeometry {
  const pts: THREE_NS.Vector2[] = [];
  const rows = 10;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    pts.push(new THREE.Vector2(Math.max(0.001, (1 - 0.78 * t) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 10)))), t));
  }
  return new THREE.LatheGeometry(pts, 7);
}

function columnGeometry(THREE: Three): THREE_NS.LatheGeometry {
  const pts: THREE_NS.Vector2[] = [];
  for (let i = 0; i <= 10; i++) {
    const y = i / 10;
    pts.push(new THREE.Vector2(0.8 + 0.08 * Math.sin(y * Math.PI) + 0.14 * y * y * y, y));
  }
  const geo = new THREE.LatheGeometry(pts, 32);
  const pos = geo.attributes.position as THREE_NS.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const a = Math.atan2(pos.getZ(i), pos.getX(i));
    const shade = (0.55 + 0.45 * smooth(0, 0.7, pos.getY(i))) * (0.84 + 0.16 * Math.cos(a * 14));
    colors.set([shade, shade, shade], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

function discGeometry(THREE: Three): THREE_NS.RingGeometry {
  const ring = new THREE.RingGeometry(0.02, 1, 40, 5);
  ring.rotateX(-Math.PI / 2);
  const pos = ring.attributes.position as THREE_NS.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    pos.setY(i, 0.1 * (1 - r * r));
    const shade = (0.4 + 0.6 * smooth(0, 0.6, r)) * (0.88 + 0.12 * Math.cos(Math.atan2(z, x) * 18));
    colors.set([shade, shade, shade], i * 3);
  }
  ring.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  ring.computeVertexNormals();
  return ring;
}

export function buildAnemones(
  THREE: Three,
  placements: readonly AnemonePlacement[],
  uTime: { value: number },
  seed = 7,
): AnemoneField {
  const rand = mulberry32(seed);
  const range = (a: number, b: number) => a + (b - a) * rand();
  const UP = new THREE.Vector3(0, 1, 0);

  interface Tent { rr: number; theta: number; frac: number; len: number; thick: number }
  const plans: { sp: Species; radius: number; tents: Tent[] }[] = placements.map((p) => {
    const sp: Species = SPECIES[p.kind];
    const radius = p.radius ?? range(sp.radius[0], sp.radius[1]);
    const f = radius / ((sp.radius[0] + sp.radius[1]) / 2);
    const tents: Tent[] = [];
    const norm = (sp.rings + 1) / 2;
    for (let k = 1; k <= sp.rings; k++) {
      const frac = k / sp.rings;
      const per = Math.max(6, Math.round((sp.count * frac) / norm));
      const rr = radius * (0.3 + 0.68 * frac);
      for (let j = 0; j < per; j++) {
        tents.push({
          rr,
          theta: (j / per) * Math.PI * 2 + k * 0.37 + rand() * 0.08,
          frac,
          len: sp.len * f * (1.05 - 0.28 * frac) * range(0.85, 1.15),
          thick: sp.thick * f * range(0.85, 1.15),
        });
      }
    }
    return { sp, radius, tents };
  });

  const total = plans.reduce((sum, p) => sum + p.tents.length, 0);
  const geo = tentacleGeometry(THREE);
  const aBase = new Float32Array(total * 4);
  const aTip = new Float32Array(total * 4);
  const aParams = new Float32Array(total * 4);

  const tentMat = new THREE.MeshStandardMaterial({ roughness: 0.38, envMapIntensity: 0.9 });
  tentMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        uniform float uTime;
        attribute vec4 aBase;
        attribute vec4 aTip;
        attribute vec4 aParams;
        varying vec3 vTint;
        varying float vGlow;
        varying float vT;`,
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        vec3 transformed = vec3(position);
        float t = clamp(position.y, 0.0, 1.0);
        float bulb = aParams.x * exp(-pow((t - 0.84) / 0.09, 2.0));
        transformed.xz *= 1.0 + bulb;
        float r = aParams.w;
        transformed.y *= mix(1.0, 0.14, r);
        transformed.xz *= mix(1.0, 1.3, r);
        float ph = aBase.w;
        float bend = t * t * aTip.w * (1.0 - 0.85 * r);
        transformed.x += (sin(uTime * 1.1 + ph) + 0.35 * sin(uTime * 2.2 + ph * 1.7)) * bend;
        transformed.z += cos(uTime * 0.85 + ph * 1.3) * 0.6 * bend;
        vT = t;
        vec3 c = mix(aBase.rgb, aTip.rgb, smoothstep(0.2, 1.0, t));
        float band = aParams.y * step(0.5, fract(t * 3.5));
        vTint = mix(c, aTip.rgb, band * 0.55);
        vGlow = aParams.z;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        varying vec3 vTint;
        varying float vGlow;
        varying float vT;`,
      )
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vTint;')
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `#include <emissivemap_fragment>
        totalEmissiveRadiance += vTint * (0.12 + vGlow * smoothstep(0.55, 1.0, vT) * 1.2);`,
      );
  };
  tentMat.customProgramCacheKey = () => 'pool-tentacle';

  const tentacles = new THREE.InstancedMesh(geo, tentMat, total);
  tentacles.frustumCulled = false;
  const columns = new THREE.InstancedMesh(
    columnGeometry(THREE),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, envMapIntensity: 0.7 }),
    placements.length,
  );
  const discs = new THREE.InstancedMesh(
    discGeometry(THREE),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, envMapIntensity: 0.9 }),
    placements.length,
  );

  const anemones: AnemoneHandle[] = [];
  const ranges: [number, number][] = [];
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
    const { sp, radius, tents } = plans[i];
    const f = radius / ((sp.radius[0] + sp.radius[1]) / 2);
    const colH = sp.colH * f;
    const leanQ = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(Math.cos(p.leanDir ?? 0), 0, Math.sin(p.leanDir ?? 0)),
      p.lean ?? 0,
    );
    leanQ.multiply(new THREE.Quaternion().setFromAxisAngle(UP, rand() * Math.PI * 2));
    root.compose(new THREE.Vector3(p.x, 0, p.z), leanQ, new THREE.Vector3(1, 1, 1));

    columns.setMatrixAt(i, m.multiplyMatrices(root, local.makeScale(radius, colH, radius)));
    columns.setColorAt(i, col.set(sp.column).offsetHSL(range(-0.02, 0.02), 0, range(-0.04, 0.04)));
    local.compose(v.set(0, colH, 0), q.identity(), s.set(radius, radius, radius));
    discs.setMatrixAt(i, m.multiplyMatrices(root, local));
    discs.setColorAt(i, col.set(sp.disc));

    const hue = range(-0.02, 0.02);
    baseC.set(sp.base).offsetHSL(hue, 0, range(-0.03, 0.03));
    tipC.set(sp.tip).offsetHSL(hue, 0, 0);
    const phase = rand() * Math.PI * 2;
    const start = t;
    for (const tp of tents) {
      const a = 0.12 + sp.splay * 0.85 * tp.frac + range(-0.06, 0.12);
      axis.set(Math.sin(a) * Math.cos(tp.theta), Math.cos(a), Math.sin(a) * Math.sin(tp.theta));
      q.setFromUnitVectors(UP, axis);
      const dome = 0.1 * (1 - (tp.rr / radius) ** 2) * radius;
      local.compose(
        v.set(tp.rr * Math.cos(tp.theta), colH + dome, tp.rr * Math.sin(tp.theta)),
        q,
        s.set(tp.thick, tp.len, tp.thick),
      );
      tentacles.setMatrixAt(t, m.multiplyMatrices(root, local));
      aBase.set([baseC.r, baseC.g, baseC.b, phase + tp.theta * 1.7 + rand() * 0.6], t * 4);
      aTip.set([tipC.r, tipC.g, tipC.b, (tp.len * 0.18) / tp.thick], t * 4);
      aParams.set([sp.bulb ?? 0, sp.bands ?? 0, sp.glow ?? 0, 1], t * 4);
      t++;
    }
    ranges.push([start, t]);
    anemones.push({
      center: new THREE.Vector3(0, colH, 0).applyMatrix4(root),
      radius,
      retract: 1,
      goal: 1,
    });
  });

  geo.setAttribute('aBase', new THREE.InstancedBufferAttribute(aBase, 4));
  geo.setAttribute('aTip', new THREE.InstancedBufferAttribute(aTip, 4));
  const params = new THREE.InstancedBufferAttribute(aParams, 4);
  params.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aParams', params);

  const object = new THREE.Group();
  object.add(columns, discs, tentacles);

  return {
    object,
    anemones,
    step(dt) {
      let moved = false;
      anemones.forEach((a, i) => {
        if (a.retract === a.goal) return;
        // Close fast, open slowly.
        a.retract = a.goal > a.retract
          ? Math.min(a.goal, a.retract + 5 * dt)
          : Math.max(a.goal, a.retract - 0.55 * dt);
        const [from, to] = ranges[i];
        for (let k = from; k < to; k++) aParams[k * 4 + 3] = a.retract;
        moved = true;
      });
      if (moved) params.needsUpdate = true;
      return moved;
    },
  };
}
