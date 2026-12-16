/**
 * One WebGL canvas, many specimens. Every element with `data-specimen` on the
 * page is an empty slot; the stage renders a small scene into each slot's
 * rectangle (scissored viewports on one fixed canvas), so the 3D pieces sit in
 * the layout like pictures while costing one context between them.
 *
 * Specimens, by `data-specimen`:
 *   abalone       the hero shell; `[data-pore]` links inside the slot ride its holes
 *   anemone       one anemone; `data-kind` names the species
 *   colony        a cluster of aggregating anemones
 *   shells        three abalone nested end to end, like pieces in a marker
 *   jacket        the isolated polka-dot jacket scan; `data-src` is the GLB
 *
 * Anemones open as their slot scrolls into view and close under the pointer.
 * Shells and the jacket can be dragged round. Under reduced motion nothing
 * sways or turns on its own and anemones are simply open.
 */
import type * as THREE_NS from 'three';
import { buildAnemones, type AnemoneField, type AnemonePlacement, type SpeciesKey, SPECIES } from './anemone';
import { abaloneKit } from './abalone';
import { mulberry32 } from './noise';

type Three = typeof THREE_NS;

interface Slot {
  el: HTMLElement;
  scene: THREE_NS.Scene;
  camera: THREE_NS.PerspectiveCamera;
  /** Turned by drag and idle motion. */
  pivot: THREE_NS.Group;
  field?: AnemoneField;
  closeUntil: number[];
  seen: boolean;
  spin: number;
  spinVelocity: number;
  idle: (clock: number) => void;
  afterRender?: () => void;
  lazy?: () => void;
  fit?: (aspect: number) => void;
}

export interface StageHandle {
  destroy: () => void;
}

export async function createStage(canvas: HTMLCanvasElement): Promise<StageHandle> {
  const [THREE, { GLTFLoader }] = await Promise.all([
    import('three') as Promise<Three>,
    import('three/examples/jsm/loaders/GLTFLoader.js'),
  ]);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);
  renderer.setScissorTest(true);

  const uTime = { value: 0 };

  /* A warm studio for reflections: pearl sky, rose horizon, sand floor. */
  const environment = (() => {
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
            vec3 floor = vec3(0.55, 0.45, 0.36);
            vec3 horizon = vec3(1.0, 0.78, 0.78);
            vec3 sky = vec3(0.92, 0.97, 1.0);
            vec3 c = mix(floor, horizon, smoothstep(-0.5, 0.05, y));
            c = mix(c, sky, smoothstep(0.05, 0.6, y));
            c += vec3(0.4, 0.9, 0.85) * 0.35 * exp(-pow((vDir.x + 0.5) / 0.3, 2.0)) * step(0.0, y);
            float s = pow(max(dot(vDir, normalize(vec3(-0.4, 1.0, 0.5))), 0.0), 60.0);
            c += vec3(1.0, 0.95, 0.88) * s * 6.0;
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

  /* A soft contact shadow, shared by every specimen. */
  const shadowTexture = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    // Fades out well inside the plane, so no edge can ever show.
    grad.addColorStop(0, 'rgba(40, 28, 20, 0.4)');
    grad.addColorStop(0.35, 'rgba(40, 28, 20, 0.16)');
    grad.addColorStop(0.7, 'rgba(40, 28, 20, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false });
  const shadow = (w: number, d = w) => {
    const m = new THREE.Mesh(shadowGeo, shadowMat);
    m.scale.set(w, 1, d);
    m.position.y = 0.002;
    m.renderOrder = -1;
    return m;
  };

  const shells = abaloneKit(THREE);

  function baseScene(): { scene: THREE_NS.Scene; pivot: THREE_NS.Group } {
    const scene = new THREE.Scene();
    scene.environment = environment.texture;
    scene.add(new THREE.HemisphereLight('#fff6ea', '#7a5a44', 0.9));
    const key = new THREE.DirectionalLight('#fff1dc', 2.2);
    key.position.set(-3, 6, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight('#9fe8dc', 0.9);
    rim.position.set(4, 2, -4);
    scene.add(rim);
    const pivot = new THREE.Group();
    scene.add(pivot);
    return { scene, pivot };
  }

  function frame(camera: THREE_NS.PerspectiveCamera, x: number, y: number, z: number, lookY: number) {
    camera.position.set(x, y, z);
    camera.lookAt(0, lookY, 0);
  }

  /* Specimen builders ----------------------------------------------------- */

  function anemoneSlot(placements: AnemonePlacement[], seed: number): Partial<Slot> {
    const { scene, pivot } = baseScene();
    const field = buildAnemones(THREE, placements, uTime, seed);
    pivot.add(field.object);
    let extent = 0;
    for (const a of field.anemones) extent = Math.max(extent, Math.hypot(a.center.x, a.center.z) + a.radius * 1.6);
    pivot.add(shadow(extent * 2.4));
    const tallest = Math.max(...placements.map((p) => SPECIES[p.kind].colH));
    const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
    const dist = extent * 3.9 + tallest * 0.9;
    frame(camera, 0, dist * 0.62 + tallest * 0.5, dist * 0.82, tallest * 0.55);
    return {
      scene,
      camera,
      pivot,
      field,
      closeUntil: field.anemones.map(() => 0),
      idle: (clock) => {
        pivot.rotation.y = Math.sin(clock * 0.12) * 0.25;
      },
    };
  }

  function makeSlot(el: HTMLElement): Slot | null {
    const type = el.dataset.specimen;
    const seed = Number(el.dataset.seed ?? 11);
    const rand = mulberry32(seed);
    let partial: Partial<Slot> | null = null;

    if (type === 'anemone') {
      const kind = (el.dataset.kind ?? 'giantGreen') as SpeciesKey;
      partial = anemoneSlot([{ kind, x: 0, z: 0, radius: SPECIES[kind].radius[1] }], seed);
    } else if (type === 'colony') {
      const kinds = (el.dataset.kind ?? 'aggregating').split(',') as SpeciesKey[];
      const placements: AnemonePlacement[] = [];
      const count = Number(el.dataset.count ?? 9);
      for (let tries = 0; placements.length < count && tries < 400; tries++) {
        const kind = kinds[placements.length % kinds.length];
        const radius = SPECIES[kind].radius[0] + rand() * (SPECIES[kind].radius[1] - SPECIES[kind].radius[0]);
        const a = rand() * Math.PI * 2;
        const d = Math.sqrt(rand()) * 1.15;
        const x = Math.cos(a) * d, z = Math.sin(a) * d * 0.8;
        if (placements.some((p) => Math.hypot(p.x - x, p.z - z) < (p.radius! + radius) * 0.95)) continue;
        placements.push({ kind, x, z, radius, lean: d * 0.25, leanDir: a + Math.PI / 2 });
      }
      partial = anemoneSlot(placements, seed);
    } else if (type === 'abalone') {
      const { scene, pivot } = baseScene();
      const shell = shells.make(el.querySelectorAll('[data-pore]').length || 7, 2.5, -0.2);
      shell.group.rotation.x = Math.PI; // nacre up
      shell.group.position.y = 0.36;
      // Turn the row of holes to face the reader.
      const yaw = new THREE.Group();
      yaw.add(shell.group);
      const yawBase = Math.PI + 0.65;
      yaw.rotation.y = yawBase;
      const tilt = new THREE.Group();
      tilt.add(yaw);
      tilt.rotation.x = 0.55;
      tilt.position.x = -0.05;
      pivot.add(tilt);
      const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 50);
      frame(camera, 0, 1.6, 4.2, 0.2);
      partial = {
        scene,
        camera,
        pivot,
        // Narrow slots (phones) step back so the shell and its labels fit.
        fit: (aspect) => {
          const k = aspect < 1.15 ? 1.15 / aspect : 1;
          frame(camera, 0, 1.6 * k, 4.2 * k, 0.2);
        },
        idle: (clock) => {
          tilt.rotation.x = 0.55 + Math.sin(clock * 0.4) * 0.05;
          yaw.rotation.y = yawBase + Math.sin(clock * 0.22) * 0.28;
          shell.group.position.y = 0.36 + Math.sin(clock * 0.7) * 0.02;
        },
        afterRender: poreLabels(el, shell.holes, camera),
      };
    } else if (type === 'shells') {
      const { scene, pivot } = baseScene();
      const layout: [number, number, boolean, number][] = [
        [-1.05, 0.15, true, 0.0],
        [0.0, -0.2, false, Math.PI],
        [1.05, 0.15, true, 0.0],
      ];
      for (const [x, z, nacreUp, yaw] of layout) {
        const s = shells.make(7);
        const holder = new THREE.Group();
        if (nacreUp) {
          s.group.rotation.x = Math.PI;
          s.group.position.y = 0.36;
        }
        s.group.rotation.y = yaw;
        holder.add(s.group);
        holder.scale.setScalar(0.62);
        holder.position.set(x, 0, z);
        pivot.add(holder);
      }
      pivot.add(shadow(4.6, 2.6));
      const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
      frame(camera, 0, 4.3, 4.9, 0);
      partial = { scene, camera, pivot, idle: (clock) => { pivot.rotation.y = Math.sin(clock * 0.15) * 0.2; } };
    } else if (type === 'jacket') {
      const { scene, pivot } = baseScene();
      pivot.add(shadow(1.9));
      const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
      frame(camera, 0, 1.7, 5.0, 1.05);
      let requested = false;
      partial = {
        scene,
        camera,
        pivot,
        idle: () => {},
        lazy: () => {
          if (requested || !el.dataset.src) return;
          requested = true;
          new GLTFLoader().load(el.dataset.src, (gltf) => {
            const model = gltf.scene;
            model.traverse((o) => {
              const mesh = o as THREE_NS.Mesh;
              if (!mesh.isMesh) return;
              const old = mesh.material as THREE_NS.MeshStandardMaterial;
              // A scan carries its own lighting in the texture: show it unlit.
              mesh.material = new THREE.MeshBasicMaterial({ map: old.map ?? null });
              old.dispose();
            });
            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            const scale = 2.2 / Math.max(size.x, size.y, size.z);
            model.scale.setScalar(scale);
            model.position.set(-center.x * scale, -box.min.y * scale + 0.02, -center.z * scale);
            pivot.add(model);
            el.classList.add('is-loaded');
          });
        },
      };
    }

    if (!partial) return null;
    const slot: Slot = {
      el,
      scene: partial.scene!,
      camera: partial.camera!,
      pivot: partial.pivot!,
      field: partial.field,
      closeUntil: partial.closeUntil ?? [],
      seen: false,
      spin: 0,
      spinVelocity: type === 'jacket' || type === 'shells' ? 0.25 : 0,
      idle: partial.idle ?? (() => {}),
      afterRender: partial.afterRender,
      lazy: partial.lazy,
      fit: partial.fit,
    };
    attachPointer(slot, type === 'jacket' || type === 'abalone' || type === 'shells');
    return slot;
  }

  /* Pores: the hero's nav links ride the shell's holes. ------------------- */

  function poreLabels(el: HTMLElement, holes: THREE_NS.Object3D[], camera: THREE_NS.PerspectiveCamera) {
    const links = [...el.querySelectorAll<HTMLElement>('[data-pore]')];
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.classList.add('pore-leaders');
    svg.setAttribute('aria-hidden', 'true');
    const lines = links.map(() => {
      const line = document.createElementNS(svgNS, 'line');
      svg.appendChild(line);
      return line;
    });
    el.appendChild(svg);
    el.classList.add('is-live');

    const p = new THREE.Vector3();
    const c = new THREE.Vector3();
    const minGap = 0.24; // radians between neighbouring labels
    const edge = 12; // px kept clear between a label and the page's side
    let labelWidths: number[] = [];
    let measuredAt = -1;
    return () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      // Label widths only change with the layout: measure once per width.
      if (measuredAt !== w) {
        labelWidths = links.map((link) => link.querySelector<HTMLElement>('.pore__label')?.offsetWidth ?? 0);
        measuredAt = w;
      }
      // Where the page's sides are, in the shell's own coordinates.
      const left = el.getBoundingClientRect().left;
      const minX = edge - left;
      const maxX = document.documentElement.clientWidth - edge - left;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      holes[0].parent!.getWorldPosition(c).project(camera);
      const cx = (c.x * 0.5 + 0.5) * w;
      const cy = (-c.y * 0.5 + 0.5) * h;
      const pts = links.map((_, i) => {
        holes[i].getWorldPosition(p).project(camera);
        const x = (p.x * 0.5 + 0.5) * w;
        const y = (-p.y * 0.5 + 0.5) * h;
        return { x, y, angle: Math.atan2(y - cy, x - cx), i };
      });
      // Spread the labels round a ring so neighbours never collide, keeping order.
      const order = [...pts].sort((a, b) => a.angle - b.angle);
      const angles = order.map((o) => o.angle);
      for (let pass = 0; pass < 12; pass++) {
        for (let k = 1; k < angles.length; k++) {
          const gap = angles[k] - angles[k - 1];
          if (gap < minGap) {
            const push = (minGap - gap) / 2;
            angles[k - 1] -= push;
            angles[k] += push;
          }
        }
      }
      const rx = w < 600 ? w * 0.3 : Math.min(w * 0.47, w / 2 - 20);
      const ry = h * 0.43;
      order.forEach((o, k) => {
        const a = angles[k];
        const side = Math.cos(a) < -0.2 ? 'left' : Math.cos(a) > 0.2 ? 'right' : 'middle';
        // Keep the whole label on the page, so it never makes the page scroll sideways.
        const lw = labelWidths[o.i];
        const lo = side === 'right' ? minX : side === 'left' ? minX + lw : minX + lw / 2;
        const hi = side === 'right' ? maxX - lw : side === 'left' ? maxX : maxX - lw / 2;
        const lx = Math.min(Math.max(cx + Math.cos(a) * rx, lo), hi);
        const ly = cy + Math.sin(a) * ry;
        const link = links[o.i];
        link.style.setProperty('--x', `${o.x.toFixed(1)}px`);
        link.style.setProperty('--y', `${o.y.toFixed(1)}px`);
        link.style.setProperty('--lx', `${lx.toFixed(1)}px`);
        link.style.setProperty('--ly', `${ly.toFixed(1)}px`);
        link.dataset.side = side;
        const line = lines[o.i];
        line.setAttribute('x1', o.x.toFixed(1));
        line.setAttribute('y1', o.y.toFixed(1));
        line.setAttribute('x2', lx.toFixed(1));
        line.setAttribute('y2', ly.toFixed(1));
        line.dataset.pore = String(o.i);
      });
    };
  }

  /* Pointer: anemones close under it; shells and the jacket turn with a drag. */

  const ndc = new THREE.Vector2();
  const projected = new THREE.Vector3();

  function attachPointer(slot: Slot, draggable: boolean) {
    let dragging = false;
    let lastX = 0;
    slot.el.addEventListener('pointermove', (event) => {
      const box = slot.el.getBoundingClientRect();
      ndc.set(((event.clientX - box.left) / box.width) * 2 - 1, -((event.clientY - box.top) / box.height) * 2 + 1);
      if (slot.field) {
        slot.field.anemones.forEach((a, i) => {
          projected.copy(a.center);
          slot.pivot.localToWorld(projected).project(slot.camera);
          const reach = 0.18 + a.radius * 0.35;
          if (Math.hypot(projected.x - ndc.x, (projected.y - ndc.y) * (box.height / box.width)) < reach) {
            slot.closeUntil[i] = clock + 1.5;
          }
        });
      }
      if (dragging) {
        const dx = event.clientX - lastX;
        lastX = event.clientX;
        slot.spin += dx * 0.01;
        slot.spinVelocity = dx * 0.5;
      }
    });
    if (!draggable) return;
    slot.el.addEventListener('pointerdown', (event) => {
      if ((event.target as Element).closest('a, button')) return;
      dragging = true;
      lastX = event.clientX;
      slot.el.setPointerCapture(event.pointerId);
      slot.el.classList.add('is-dragging');
    });
    const end = () => {
      dragging = false;
      slot.el.classList.remove('is-dragging');
    };
    slot.el.addEventListener('pointerup', end);
    slot.el.addEventListener('pointercancel', end);
  }

  /* Loop ------------------------------------------------------------------ */

  const slots = [...document.querySelectorAll<HTMLElement>('[data-specimen]')]
    .map(makeSlot)
    .filter((s): s is Slot => s !== null);

  let clock = 0;
  let last = performance.now();
  let raf = 0;

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  }

  function tick(now: number) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    clock += dt;
    if (!reduced) uTime.value = clock;

    const vh = window.innerHeight;
    const vw = window.innerWidth;
    renderer.setScissor(0, 0, vw, vh);
    renderer.clear();

    for (const slot of slots) {
      const box = slot.el.getBoundingClientRect();
      if (box.top < vh * 2.5) slot.lazy?.();
      const visible = box.bottom > 0 && box.top < vh && box.right > 0 && box.left < vw && box.width > 0;
      if (!visible) continue;

      // Anemones open once their slot is well into view, a little staggered.
      if (!slot.seen && box.top < vh * 0.78) {
        slot.seen = true;
        slot.el.classList.add('is-open');
      }
      if (slot.field) {
        slot.field.anemones.forEach((a, i) => {
          a.goal = clock < slot.closeUntil[i] ? 1 : slot.seen ? 0 : 1;
          if (reduced && a.goal === 0) a.retract = 0.0001;
        });
        slot.field.step(dt);
      }

      if (!reduced) {
        slot.idle(clock);
        slot.spin += slot.spinVelocity * dt;
        const cruise = { jacket: 0.35, shells: 0.08 }[slot.el.dataset.specimen ?? ''] ?? 0;
        slot.spinVelocity += (cruise - slot.spinVelocity) * (1 - Math.exp(-dt * 1.5));
      }
      if (slot.el.dataset.specimen !== 'anemone' && slot.el.dataset.specimen !== 'colony') {
        slot.pivot.rotation.y = slot.spin;
      }

      slot.camera.aspect = box.width / box.height;
      slot.fit?.(slot.camera.aspect);
      slot.camera.updateProjectionMatrix();
      const bottom = vh - box.bottom;
      renderer.setViewport(box.left, bottom, box.width, box.height);
      renderer.setScissor(box.left, bottom, box.width, box.height);
      renderer.render(slot.scene, slot.camera);
      slot.afterRender?.();
    }
  }

  function onVisibility() {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', onVisibility);
  raf = requestAnimationFrame(tick);
  document.documentElement.classList.add('stage-ready');

  return {
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      for (const slot of slots) {
        slot.scene.traverse((o) => {
          const mesh = o as THREE_NS.Mesh;
          mesh.geometry?.dispose();
          const mat = mesh.material as THREE_NS.Material | THREE_NS.Material[] | undefined;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        });
      }
      shells.dispose();
      shadowTexture.dispose();
      environment.dispose();
      renderer.dispose();
    },
  };
}
