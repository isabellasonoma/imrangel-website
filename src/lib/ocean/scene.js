// The sailing scene: sky, light, sea, buoys, boats and the cameras. From autonomous-sail's web/scene.js, playing a
// recorded race instead of a live one. scripts/ocean.html renders the film with it, so film and page look the same.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { COLOURS, makeBoats } from "./boat.js";
import { SKY, SUN, Sea } from "./sea.js";
import { Race } from "./race.js";

const UP = new THREE.Vector3(0, 0, 1);             // set on each object: the site's other 3D viewer has y up
const LEAD_IN = 16;                                // s sailed unseen before a jump, so that sails and wakes are formed
export const PAINT = { red: 0xc9221a, yellow: 0xe8c312, green: 0x15883a };

export class Scene {
  // `folder` holds boat.glb and race.json.
  static async create(canvas, folder, options) {
    const [model, race] = await Promise.all([
      new GLTFLoader().loadAsync(`${folder}/boat.glb`),
      fetch(`${folder}/race.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`race.json: ${r.status}`)))),
    ]);
    const parts = {};
    model.scene.traverse((m) => { if (m.isMesh) parts[m.name] = m.geometry; });
    return new Scene(canvas, new Race(race), parts, options);
  }

  constructor(canvas, race, parts, { labels = null, ratio = Math.min(devicePixelRatio, 2) } = {}) {
    const { facts } = race, boats = makeBoats(parts, facts.boats.length);
    this.race = race;
    this.ratio = ratio;
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.05, 4000);
    this.camera.up.copy(UP);
    this.sea = new Sea(facts.sea, facts.wind);
    this.boats = boats;
    this.boat = boats[0];                             // the one the camera follows
    this.tags = labels ? tags(facts.boats, labels) : [];
    this.sun = new THREE.DirectionalLight(0xfff0d8, 2.7);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -5, right: 5, top: 6, bottom: -4, near: 1, far: 40 });
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.02;
    this.sky = dome();
    const air = new THREE.HemisphereLight(0xcfe3f2, 0x2a5a70, 1.5);
    air.position.copy(UP);
    boats.forEach((b) => b.group.add(b.outline = outline()));
    this.scene.add(this.sky, air, this.sun, this.sun.target,
      this.sea.mesh, ...boats.flatMap((b) => [b.group, b.wake.mesh]), ...facts.marks.map(buoy), ...finish(facts.finish));
    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, { enablePan: false, minDistance: 3, maxDistance: 160, maxPolarAngle: Math.PI / 2 - 0.02 });
    this.controls.addEventListener("start", () => (this.held = true));
    // The page has to scroll past: a finger moving up or down scrolls it, and the wheel zooms only with Ctrl held, which
    // is also what a pinch on a trackpad sends.
    canvas.style.touchAction = "pan-y";
    canvas.addEventListener("wheel", (e) => { if (!e.ctrlKey) e.stopImmediatePropagation(); }, { capture: true });
    this.last = null;
    this.show("chase");
    this.jump(0);
  }

  // Goes to a moment of the race, with the sails set and the wakes as they were then.
  jump(seconds) {
    this.fresh = true;
    this.seconds = seconds;
    for (let s = Math.max(0, seconds - LEAD_IN); s < seconds; s += 0.2) this.sail(s);
  }

  sail(seconds) {
    const { t, boats } = this.race.at(seconds), i = this.boats.indexOf(this.boat);
    this.sea.update(t, boats[i].p[0], boats[i].p[1]);
    this.boats.forEach((b, k) => b.update(boats[k], this.sea, t));
    return boats[i];
  }

  // Sails on by `dt` seconds, from the start again after the finish.
  advance(dt) {
    if (this.seconds + dt > this.race.length) this.jump(0);
    else this.seconds += dt;
  }

  destroy() {
    this.controls.dispose();
    this.scene.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [o.material ?? []].flat()) { m.map?.dispose(); m.dispose(); }
    });
    this.sun.shadow.dispose();
    this.renderer.dispose();
    this.tags.forEach((e) => e.remove());
  }

  follow(i) {
    this.boat = this.boats[i];
    this.fresh = true;
    this.show(this.view);
  }

  // The boat drawn at a point of the canvas, in CSS pixels, or -1. A near miss counts: far boats are only a few pixels.
  boatAt(x, y) {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((2 * x) / this.w - 1, 1 - (2 * y) / this.h), this.camera);
    const others = this.view === "deck" ? this.boats.filter((b) => b !== this.boat) : this.boats;       // aboard, she is all round us
    const hits = ray.intersectObjects(others.map((b) => b.group));
    const hit = hits.find((h) => !h.object.userData.outline) ?? hits[0];
    return hit ? this.boats.findIndex((b) => hit.object === b.outline || b.group.getObjectById(hit.object.id)) : -1;
  }

  show(view) {
    this.view = view;
    this.held = false;
    this.fresh = true;
    this.controls.enabled = view !== "deck";
    this.camera.fov = view === "deck" ? 71.1 : 42;               // the skipper's camera: 1.5 rad across at 4:3
    this.camera.updateProjectionMatrix();
  }

  draw(dt) {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (this.w !== w || this.h !== h) {
      this.w = w; this.h = h;
      this.renderer.setPixelRatio(this.ratio);
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    const s = this.sail(this.seconds), [x, y] = s.p;
    this.sun.target.position.set(x, y, 1.5);
    this.sun.position.copy(this.sun.target.position).addScaledVector(SUN, 18);
    this.aim(s, dt);
    this.sky.position.copy(this.camera.position);
    this.renderer.render(this.scene, this.camera);
    this.label(w, h);
  }

  // Names over the boats. Hers stays in sight even when her masthead does not.
  label(w, h) {
    if (!this.tags.length) return;
    this.boats.forEach((b, i) => {
      const p = new THREE.Vector3(0.6, 0, 5.6).applyQuaternion(b.group.quaternion).add(b.group.position), far = p.distanceTo(this.camera.position);
      p.project(this.camera);
      const hers = b === this.boat;
      const seen = p.z < 1 && (hers ? this.view !== "deck" : Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && far < 260);
      if (hers) p.set(Math.min(0.9, Math.max(-0.9, p.x)), Math.min(1 - 60 / h, Math.max(-0.9, p.y)), p.z);
      this.tags[i].hidden = !seen;
      if (seen) this.tags[i].style.transform = `translate(${(((p.x + 1) * w) / 2).toFixed(1)}px, ${(((1 - p.y) * h) / 2).toFixed(1)}px) translate(-50%, -100%)`;
    });
  }

  swing(heart, want, k) {
    const [a, r, z] = polar(this.camera.position.clone().sub(heart)), [b, s, w] = polar(want);
    const turn = a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, out = r + (s - r) * k;
    this.camera.position.set(heart.x + out * Math.cos(turn), heart.y + out * Math.sin(turn), heart.z + z + (w - z) * k);
  }

  // The camera travels with the boat. Until someone takes hold of it, it also swings round with her.
  aim(s, dt) {
    const heart = new THREE.Vector3(s.p[0], s.p[1], 1.55);
    const [x, y, z, w] = s.q, yaw = Math.atan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z));
    if (this.view === "deck") {
      const eye = new THREE.Vector3(2.32, 0, 1.27).applyQuaternion(this.boat.group.quaternion).add(this.boat.group.position);
      const ahead = new THREE.Vector3(12, 0, 1.27).applyQuaternion(this.boat.group.quaternion).add(this.boat.group.position);
      this.camera.up.set(0, 0, 1).applyQuaternion(this.boat.group.quaternion);
      this.camera.position.copy(eye);
      this.camera.lookAt(ahead);
      return;
    }
    this.camera.up.copy(UP);
    const from = { chase: [-9.5, -4.2, 2.6], above: [-0.1, 0, 32] }[this.view];
    if (this.view === "above") heart.z = 0;
    const turn = this.view === "above" ? Math.PI / 2 : yaw;                       // above is north up
    const want = new THREE.Vector3(...from).applyAxisAngle(new THREE.Vector3(0, 0, 1), turn);
    if (this.fresh || !this.last) this.camera.position.copy(heart).add(want);
    else {
      this.camera.position.add(heart).sub(this.last);
      if (!this.held) this.swing(heart, want, 1 - Math.exp(-dt * 0.9));
    }
    this.fresh = false;
    this.last = heart;
    this.controls.target.copy(heart);
    this.controls.update();
    const floor = this.sea.elevation(this.camera.position.x, this.camera.position.y) + 0.35;
    this.camera.position.z = Math.max(this.camera.position.z, floor);
  }
}

// How far round, how far away and how high: eased separately, so the camera goes round the boat, never through her.
const polar = (v) => [Math.atan2(v.y, v.x), Math.hypot(v.x, v.y), v.z];

function dome() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { sun: { value: SUN } },
    vertexShader: "varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 d; uniform vec3 sun; ${SKY}
      void main() {
        vec3 v = normalize(d);
        vec3 c = v.z > 0.0 ? skyAt(v, sun) : mix(skyAt(vec3(v.xy, 0.0), sun), vec3(0.015, 0.10, 0.15), smoothstep(0.0, 0.03, -v.z));
        c += vec3(1.0, 0.95, 0.85) * smoothstep(0.99955, 0.99975, dot(v, sun));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  m.renderOrder = -1;
  m.frustumCulled = false;
  return m;
}

function tags(boats, parent) {
  return boats.map((b, i) => {
    const e = document.createElement("button");
    e.type = "button";
    e.title = `Follow ${b.name}, ${b.helm} helm`;
    e.className = "ocean__tag";
    e.textContent = b.name;
    e.style.setProperty("--boat", COLOURS[i]);
    e.hidden = true;
    parent.append(e);
    return e;
  });
}

// A white pole at each end of the finish line. Only drawn here: the boats are told where the line is.
function finish(line) {
  const poles = [];
  for (let i = 0; i < line.length; i += 2) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }));
    m.position.set(line[i], line[i + 1], 1);
    poles.push(m);
  }
  return poles;
}

// Moored pillars, as in Gazebo: one metre across, standing a metre and a half out of the water.
function buoy([colour, x, y]) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 3, 40).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: PAINT[colour], roughness: 0.5 }));
  m.position.set(x, y, 0);
  return m;
}

// An unseen box round a boat and her sails, for the pointer.
function outline() {
  const m = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.6, 5.8), new THREE.MeshBasicMaterial());
  m.position.set(0, 0, 3);
  m.visible = false;
  m.userData.outline = true;
  return m;
}
