/**
 * Abalone shells: a low, ear-shaped dome with growth ridges, rough brick red
 * outside and iridescent nacre inside (MeshPhysicalMaterial's thin-film
 * iridescence over a painted nacre map), with a row of respiratory holes.
 *
 * Each hole is also an empty Object3D, `holes`, so the page can pin a label to
 * it: the hero's navigation sits on the holes and follows them as the shell turns.
 */
import type * as THREE_NS from 'three';
import { fade, fbm, smooth } from './noise';

type Three = typeof THREE_NS;

export interface Abalone {
  group: THREE_NS.Group;
  /** One marker per hole, from the shell's lip toward its spire. */
  holes: THREE_NS.Object3D[];
}

export interface AbaloneKit {
  /** `arc` is how far round the rim the holes run, in radians, from `start`. */
  make: (holeCount?: number, arc?: number, start?: number) => Abalone;
  dispose: () => void;
}

function deform(x: number, y: number, z: number, out: THREE_NS.Vector3) {
  const h = Math.max(0, y);
  const ridge = 1 + 0.02 * Math.sin(h * 48) * (1 - h);
  return out.set(
    (x + 0.55 * Math.pow(h, 1.6)) * ridge,
    h * 0.36 * (1 + 0.14 * x),
    (z * 0.72 + 0.08 * h * h) * ridge,
  );
}

function nacreTexture(THREE: Three): THREE_NS.CanvasTexture {
  const w = 512, h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const stops = ['#1d5f6b', '#3fb8a8', '#8fe3c8', '#7a5cc9', '#e48ab8', '#f2c98a', '#d9e6ea', '#3f8fb8', '#1d5f6b']
    .map((hex) => new THREE.Color(hex));
  const pearl = new THREE.Color('#eef1ef');
  const c = new THREE.Color();
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const v = y / h;
      const warp = fbm(Math.cos(u * Math.PI * 2) * 2 + 5, Math.sin(u * Math.PI * 2) * 2, v * 3, 3);
      const s = (((v * 9 + warp * 2.2 + 0.15 * Math.sin(u * Math.PI * 14)) % 1) + 1) % 1;
      const idx = s * (stops.length - 1);
      const i0 = Math.floor(idx);
      c.copy(stops[i0]).lerp(stops[Math.min(i0 + 1, stops.length - 1)], fade(idx - i0));
      c.lerp(pearl, 0.42);
      c.lerp(pearl, smooth(0.12, 0.0, v) * 0.6);
      c.multiplyScalar((0.78 + 0.3 * fbm(u * 40, v * 8, 1, 2)) * (0.75 + 0.25 * smooth(1, 0.6, v)));
      c.convertLinearToSRGB();
      const k = (y * w + x) * 4;
      img.data[k] = Math.min(255, c.r * 255);
      img.data[k + 1] = Math.min(255, c.g * 255);
      img.data[k + 2] = Math.min(255, c.b * 255);
      img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function abaloneKit(THREE: Three): AbaloneKit {
  const shellGeo = new THREE.SphereGeometry(1, 96, 32, 0, Math.PI * 2, 0, Math.PI / 2);
  {
    const pos = shellGeo.attributes.position as THREE_NS.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const brick = new THREE.Color('#9a3d2c');
    const rust = new THREE.Color('#c0613f');
    const foul = new THREE.Color('#8a9a72');
    const coral = new THREE.Color('#d391a0');
    const c = new THREE.Color();
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      deform(x, y, z, v);
      pos.setXYZ(i, v.x, v.y, v.z);
      c.copy(brick).lerp(rust, 0.5 + 0.5 * Math.sin(y * 48));
      c.lerp(foul, smooth(0.55, 0.7, fbm(x * 3, y * 3, z * 3, 3)) * 0.7);
      c.lerp(coral, smooth(0.62, 0.75, fbm(x * 4 + 9, y * 4, z * 4, 3)) * 0.7);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    shellGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    shellGeo.computeVertexNormals();
  }

  const nacreMap = nacreTexture(THREE);
  const outer = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, envMapIntensity: 0.7 });
  const nacre = new THREE.MeshPhysicalMaterial({
    map: nacreMap,
    side: THREE.BackSide,
    roughness: 0.13,
    metalness: 0.3,
    iridescence: 1,
    iridescenceIOR: 1.5,
    iridescenceThicknessRange: [200, 850],
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.6,
  });
  const holeMat = new THREE.MeshStandardMaterial({ color: '#1a1216', roughness: 0.9, side: THREE.DoubleSide });
  const holeGeo = new THREE.CircleGeometry(0.024, 14);
  const lipGeo = new THREE.TorusGeometry(0.032, 0.01, 6, 16);

  return {
    make(holeCount = 7, arc = 1.35, start = 0.3) {
      const group = new THREE.Group();
      group.add(new THREE.Mesh(shellGeo, outer), new THREE.Mesh(shellGeo, nacre));
      const holes: THREE_NS.Object3D[] = [];
      const v = new THREE.Vector3();
      const n = new THREE.Vector3();
      const e = 0.01;
      for (let i = 0; i < holeCount; i++) {
        const phi = start + i * (arc / Math.max(1, holeCount - 1));
        const hgt = 0.14 + i * 0.025;
        const rr = Math.sqrt(1 - hgt * hgt);
        const px = Math.cos(phi) * rr, pz = Math.sin(phi) * rr;
        deform(px, hgt, pz, v);
        const a = deform(px, hgt + e, pz, new THREE.Vector3()).sub(v);
        const b = deform(Math.cos(phi + e) * rr, hgt, Math.sin(phi + e) * rr, new THREE.Vector3()).sub(v);
        n.crossVectors(b, a).normalize();
        if (n.y < 0) n.negate();
        const qd = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
        const out = new THREE.Mesh(holeGeo, holeMat);
        out.position.copy(v).addScaledVector(n, 0.006);
        out.quaternion.copy(qd);
        const inn = out.clone();
        inn.position.copy(v).addScaledVector(n, -0.006);
        const lip = new THREE.Mesh(lipGeo, outer);
        lip.position.copy(v).addScaledVector(n, 0.004);
        lip.quaternion.copy(qd);
        const marker = new THREE.Object3D();
        marker.position.copy(v);
        marker.userData.normal = n.clone();
        group.add(out, inn, lip, marker);
        holes.push(marker);
      }
      return { group, holes };
    },
    dispose() {
      shellGeo.dispose();
      nacreMap.dispose();
      outer.dispose();
      nacre.dispose();
      holeMat.dispose();
      holeGeo.dispose();
      lipGeo.dispose();
    },
  };
}
