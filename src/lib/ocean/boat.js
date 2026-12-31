// Copied from autonomous-sail, ros2/autonomous_sail/web/boat.js: the drawing the race dashboard uses.
// Only the loading differs: here the meshes come from one GLB.
// The boat: the meshes made by norlin.py, sails that fill, flap and change sides, and her wake.
import * as THREE from "three";

const MAST = new THREE.Vector3(0.564, 0, 0), TACK = new THREE.Vector3(2.186, 0, 0.77);
const FORESTAY = new THREE.Vector3(-0.3976, 0, 0.9175), STOCK = new THREE.Vector3(-1.35, 0, 0);
const WATERLINE = 0.42;                                   // above the centre of gravity, the origin of every part

// One colour per boat, told apart by colour-blind eyes too; the number on her sail says the same.
export const COLOURS = ["#2a7de1", "#ef7a1c", "#5f35b2", "#e27bb5", "#0b8f7a", "#8c3a12"];

// `parts` are the boat's meshes by name, from public/models/sail/boat.glb.
export function makeBoats(parts, count) {
  return Array.from({ length: count }, (_, i) => new Boat(parts, { colour: COLOURS[i], number: String(i + 1) }));
}

class Boat {
  constructor(parts, { colour, number }) {
    this.group = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0xb4bcc2, metalness: 0.75, roughness: 0.38 });
    const paint = (color, roughness = 0.45) => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide });
    const add = (name, material, to = this.group) => {
      const m = new THREE.Mesh(shapes[name] ?? parts[name], material);
      m.castShadow = m.receiveShadow = true;
      to.add(m);
      return m;
    };
    const shapes = { mainsail: parts.mainsail.clone(), jib: parts.jib.clone() };       // every boat's sails set differently
    add("hull", topsides(colour));
    add("deck", paint(0xe4e6e1, 0.7));
    add("cockpit", paint(0x9aa4a8, 0.85));
    add("keel", paint(0x23415c));
    add("mast", metal);
    add("rigging", metal);
    add("camera", paint(0x15181a));

    const swinging = (at, axis) => {
      const pivot = new THREE.Group(), back = new THREE.Group();
      pivot.position.copy(at);
      back.position.copy(at).negate();
      pivot.add(back);
      this.group.add(pivot);
      return { pivot, back, turn: (a) => pivot.quaternion.setFromAxisAngle(axis, -a) };
    };
    const up = new THREE.Vector3(0, 0, 1);
    this.main = swinging(MAST, up);
    this.jib = swinging(TACK, FORESTAY);
    this.rudder = swinging(STOCK, up);
    add("boom", metal, this.main.back);
    add("jibboom", metal, this.jib.back);
    add("rudder", paint(0x23415c), this.rudder.back);
    // Each side of a sail has its own cloth, so that the number reads the right way round on both.
    const sail = (name, battens, text, to) => {
      const m = add(name, cloth(battens, text, false, colour), to);
      add(name, cloth(battens, text, true, colour), to);
      return m;
    };
    this.sails = [
      new Cloth(sail("mainsail", 5, number, this.main.back), { foot: 0.564, head: 0.564, depth: 0.10, twist: 0.16 }),
      new Cloth(sail("jib", 4, "", this.jib.back), { foot: 2.186, head: 0.626, depth: 0.12, twist: 0.12 }),
    ];

    // Keeps the sea out of the open cockpit: an unseen lid that hides only the water behind it.
    const lid = new THREE.Mesh(new THREE.PlaneGeometry(0.97, 0.47), new THREE.MeshBasicMaterial({ colorWrite: false }));
    lid.position.set(-0.115, 0, WATERLINE + 0.29);
    lid.renderOrder = 4;
    this.group.add(lid);
    this.wake = new Wake();
  }

  // `s` is the state at this instant, in the simulation's own axes and signs.
  update(s, sea, clock) {
    this.group.position.set(...s.p);
    this.group.quaternion.set(...s.q);
    const [rudder, , boom] = s.set;
    this.rudder.turn(rudder);
    this.main.turn(boom);
    this.jib.turn(s.jib);
    const wind = Math.abs(Math.atan2(s.apparent[1], -s.apparent[0]));
    this.sails[0].update(boom, wind, clock);
    this.sails[1].update(s.jib, wind, clock);
    this.wake.update(s, sea);
  }
}

// How far a sail is from flapping: 0 with the wind along it, 1 when it is well filled. The physics uses
// the same two angles (Foil::luff).
export function filled(boom, wind) {
  const x = Math.min(1, Math.max(0, (Math.abs(wind - Math.abs(boom)) / 0.14 - 0.5)));
  return x * x * (3 - 2 * x);
}

class Cloth {
  constructor(mesh, shape) {
    this.mesh = mesh;
    this.shape = shape;
    this.flat = mesh.geometry.attributes.position.array.slice();
    this.side = 1;
    this.full = 0;
  }

  update(boom, wind, clock) {
    const { foot, head, depth, twist } = this.shape;
    if (Math.abs(boom) > 0.02) this.side += (Math.sign(boom) - this.side) * 0.12;       // the belly pops across
    this.full += (filled(boom, wind) - this.full) * 0.15;
    const p = this.mesh.geometry.attributes.position, uv = this.mesh.geometry.attributes.uv.array;
    for (let i = 0; i < p.count; i++) {
      const u = uv[2 * i], v = uv[2 * i + 1], luff = foot + (head - foot) * v;
      const back = luff - this.flat[3 * i];                              // distance aft of the luff
      const chord = u > 0 ? back / u : 0;
      const belly = 6.75 * u * (1 - u) * (1 - u) * depth * Math.min(1, 4 * v * (1.15 - v) + 0.25) * this.full * this.side;
      const flap = (1 - this.full) * 0.07 * u * Math.sin(9 * u + 5 * v - 17 * clock) * Math.min(1, 6 * v + 0.05);
      const open = twist * v * u * this.full * this.side;
      p.array[3 * i + 1] = chord * (belly + flap + open);
    }
    p.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

// White topsides, a boot stripe and antifouling paint, divided at the waterline.
function topsides(colour) {
  const hull = new THREE.Color(colour ?? "#eff1f2"), rgb = [hull.r, hull.g, hull.b].map((v) => (colour ? v : 0.87).toFixed(3));
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.28, clearcoat: 0.6, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float high;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nhigh = position.z;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float high;")
      .replace("#include <color_fragment>", `#include <color_fragment>
        float edge = fwidth(high) + 1e-4;
        vec3 below = vec3(0.018, 0.055, 0.108), stripe = vec3(0.56, 0.035, 0.05), above = vec3(${rgb});
        diffuseColor.rgb = mix(below, mix(stripe, above, smoothstep(-edge, edge, high - ${(WATERLINE + 0.055).toFixed(3)})),
                               smoothstep(-edge, edge, high - ${(WATERLINE + 0.025).toFixed(3)}));`);
  };
  m.customProgramCacheKey = () => rgb.join();                   // or every boat would get the first one's paint
  return m;
}

// Sailcloth with its seams, battens and, on the mainsail, the class it belongs to.
function cloth(battens, number, port, colour) {
  const w = 512, h = 1024, c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  g.fillStyle = "#f3f3ee";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(80,95,105,.35)";
  g.lineWidth = 2;
  for (let i = 1; i < 9; i++) { g.beginPath(); g.moveTo(0, (h * i) / 9); g.lineTo(w, (h * i) / 9 + 14); g.stroke(); }
  g.strokeStyle = "rgba(60,75,85,.55)";
  g.lineWidth = 7;
  for (let i = 1; i < battens; i++) { const y = (h * i) / battens; g.beginPath(); g.moveTo(w * 0.55, y - 6); g.lineTo(w, y); g.stroke(); }
  if (colour) {                                                  // a band at the head, to know her from afar
    g.fillStyle = colour;
    g.fillRect(0, 0, w, h * 0.16);
  }
  if (number) {
    g.fillStyle = colour ?? "#1b4f9c";
    g.font = `600 ${colour ? 150 : 92}px Bahnschrift, Arial, sans-serif`;
    g.textAlign = "center";
    g.save();
    g.translate(w * 0.42, h * (port ? 0.30 : 0.36));
    g.scale(port ? -1.9 : 1.9, 1);                               // the cloth is drawn taller than it is wide
    g.fillText(number, 0, 0);
    g.restore();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.75, side: port ? THREE.FrontSide : THREE.BackSide, emissive: 0xffffff, emissiveIntensity: 0.2, emissiveMap: map });
}

const TRAIL = 90, EVERY = 0.25;                            // points, and seconds between them
class Wake {
  constructor() {
    this.points = [];
    const g = new THREE.BufferGeometry(), index = [];
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3));
    g.setAttribute("fade", new THREE.BufferAttribute(new Float32Array(TRAIL * 4), 2));
    for (let i = 0; i < TRAIL - 1; i++) index.push(2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2);
    g.setIndex(index);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: "attribute vec2 fade; varying vec2 f; varying vec2 w; void main() { f = fade; w = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec2 f; varying vec2 w;
        float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float n(vec2 p) { vec2 i = floor(p), q = fract(p); q = q * q * (3.0 - 2.0 * q);
          return mix(mix(h(i), h(i + vec2(1, 0)), q.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), q.x), q.y); }
        void main() {
          float foam = 0.6 * n(w * 7.0) + 0.4 * n(w * 17.0), edge = 1.0 - abs(f.y);
          gl_FragColor = vec4(0.93, 0.97, 0.98, f.x * smoothstep(0.0, 0.5, edge) * smoothstep(0.42, 0.75, foam) * 0.75);
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
  }

  update(s, sea) {
    const [x, y, z, w] = s.q, yaw = Math.atan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z));
    const c = Math.cos(yaw), d = Math.sin(yaw), stern = -1.75;
    const here = { x: s.p[0] + stern * c, y: s.p[1] + stern * d, nx: -d, ny: c, t: s.t, strength: Math.min(1, Math.max(0, s.v[0]) / 2.2) };
    if (this.points.length && (s.t < this.points[0].t || Math.hypot(here.x - this.points[0].x, here.y - this.points[0].y) > 8)) this.points = [];
    if (!this.points.length || s.t - this.points[0].t > EVERY) this.points = [here, ...this.points].slice(0, TRAIL - 1);
    const p = this.mesh.geometry.attributes.position.array, f = this.mesh.geometry.attributes.fade.array;
    for (let i = 0; i < TRAIL; i++) {
      const q = i ? this.points[Math.min(i - 1, this.points.length - 1)] : here;
      const age = s.t - q.t, half = 0.2 + 0.05 * age;
      for (const k of [0, 1]) {
        const side = k ? 1 : -1, px = q.x + side * half * q.nx, py = q.y + side * half * q.ny;
        p.set([px, py, sea.elevation(px, py) + 0.02], 3 * (2 * i + k));
        f.set([q.strength * Math.exp(-age / 6), side], 2 * (2 * i + k));
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.fade.needsUpdate = true;
  }
}
