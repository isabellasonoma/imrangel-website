/**
 * The hero's WebGL scene, kept separate from the component that mounts it.
 *
 * Living in its own module means the scene can be imported and driven directly
 * — by a test, or by a future page that wants a different arrangement — rather
 * than being reachable only through the component's scroll observer. Adding a
 * new scene means writing another module with this same shape.
 *
 * The forms are built from primitives rather than loaded as models: a ribbed
 * barrel, a spiked anemone, and a fluted column. Every one is faceted
 * (`flatShading`) so it reads as geometry inspired by a barrel cactus, not as
 * an attempt at a photoreal plant.
 */
import type * as THREE_NS from 'three';

/** Tears down everything the scene allocated. Always call it. */
export type Cleanup = () => void;

export interface SceneHandle {
  /** Resume the animation loop. No-op under reduced-motion. */
  play: () => void;
  /** Halt the animation loop without disposing resources. */
  stop: () => void;
  /** Dispose GPU resources and detach every listener. */
  destroy: Cleanup;
  /** True when the loop is running. */
  readonly isRunning: boolean;
}

/**
 * Sampled from the golden-barrel-cactus reference: olive bodies, chartreuse
 * ridges, straw-coloured spines, and the rust crown at the top of each barrel.
 */
const PALETTE = {
  bodyDeep: 0x3f6b2c,
  bodyMid: 0x6f9a2f,
  bodyBright: 0x9fbf34,
  ridge: 0xc9d84a,
  spine: 0xe6dd7a,
  crown: 0x8a5a1f,
} as const;

/** Whether this browser can give us a WebGL context at all. */
export function supportsWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (probe.getContext('webgl2') || probe.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

export interface HeroSceneOptions {
  /** Overrides the OS reduced-motion preference. Used by tests. */
  reducedMotion?: boolean;
}

/** Collects every geometry and material built, so teardown can dispose them. */
interface Allocations {
  geometries: THREE_NS.BufferGeometry[];
  materials: THREE_NS.Material[];
}

/**
 * A sphere whose radius is modulated by azimuth, giving the vertical ribs of a
 * barrel cactus. The displacement is baked into the positions rather than done
 * in a shader so the geometry stays disposable like any other primitive.
 */
function ribbedSphere(
  THREE: typeof THREE_NS,
  radius: number,
  ribs: number,
  depth: number,
): THREE_NS.BufferGeometry {
  // Two segments per rib is the minimum that renders a crest and a valley.
  const geometry = new THREE.SphereGeometry(radius, ribs * 2, 14);
  const position = geometry.attributes.position as THREE_NS.BufferAttribute;

  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const azimuth = Math.atan2(z, x);
    const scale = 1 + depth * Math.cos(ribs * azimuth);
    position.setXYZ(i, x * scale, y, z * scale);
  }

  geometry.computeVertexNormals();
  return geometry;
}

/** A ribbed barrel with a rust-coloured crown sunk into its top. */
function makeBarrel(
  THREE: typeof THREE_NS,
  alloc: Allocations,
  ribs: number,
  bodyColor: number,
): THREE_NS.Group {
  const group = new THREE.Group();

  const bodyGeometry = ribbedSphere(THREE, 1, ribs, 0.07);
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: bodyColor,
    flatShading: true,
    roughness: 0.7,
    metalness: 0.02,
    transparent: true,
    opacity: 0.95,
  });
  group.add(new THREE.Mesh(bodyGeometry, bodyMaterial));

  // The crown: a shallow faceted disc pressed just below the pole, so the
  // silhouette keeps the flattened top the reference photo has.
  const crownGeometry = new THREE.CircleGeometry(0.34, ribs);
  const crownMaterial = new THREE.MeshStandardMaterial({
    color: PALETTE.crown,
    flatShading: true,
    roughness: 0.9,
  });
  const crown = new THREE.Mesh(crownGeometry, crownMaterial);
  crown.rotation.x = -Math.PI / 2;
  crown.position.y = 0.93;
  group.add(crown);

  // Spines, drawn as radial line segments rather than cone meshes: one draw
  // call for the whole halo instead of dozens, and the thin strokes read
  // closer to real areole spines than any low-poly cone would.
  const spineGeometry = new THREE.BufferGeometry();
  const points: number[] = [];
  const rows = 9;
  for (let row = 1; row < rows; row += 1) {
    const phi = (row / rows) * Math.PI;
    for (let rib = 0; rib < ribs; rib += 1) {
      const theta = (rib / ribs) * Math.PI * 2;
      // Sit each spine on a rib crest, where the areoles run.
      const r = 1 + 0.07 * Math.cos(ribs * theta);
      const dir = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi),
        Math.sin(phi) * Math.sin(theta),
      );
      const base = dir.clone().multiplyScalar(r * 0.98);
      const tip = dir.clone().multiplyScalar(r + 0.16);
      points.push(base.x, base.y, base.z, tip.x, tip.y, tip.z);
    }
  }
  spineGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(points, 3),
  );
  const spineMaterial = new THREE.LineBasicMaterial({
    color: PALETTE.spine,
    transparent: true,
    opacity: 0.75,
  });
  group.add(new THREE.LineSegments(spineGeometry, spineMaterial));

  alloc.geometries.push(bodyGeometry, crownGeometry, spineGeometry);
  alloc.materials.push(bodyMaterial, crownMaterial, spineMaterial);
  return group;
}

/**
 * An anemone: a faceted core with a tentacle rising from each vertex of an
 * icosahedron. Twelve tentacles share one geometry and one material, so the
 * whole form costs two disposables.
 */
function makeAnemone(
  THREE: typeof THREE_NS,
  alloc: Allocations,
  coreColor: number,
  tentacleColor: number,
): THREE_NS.Group {
  const group = new THREE.Group();

  const coreGeometry = new THREE.IcosahedronGeometry(0.62, 1);
  const coreMaterial = new THREE.MeshStandardMaterial({
    color: coreColor,
    flatShading: true,
    roughness: 0.65,
  });
  group.add(new THREE.Mesh(coreGeometry, coreMaterial));

  const tentacleGeometry = new THREE.ConeGeometry(0.12, 0.75, 5);
  const tentacleMaterial = new THREE.MeshStandardMaterial({
    color: tentacleColor,
    flatShading: true,
    roughness: 0.5,
    transparent: true,
    opacity: 0.92,
  });

  // The 12 vertices of a base icosahedron give an even spread of directions.
  // This one is only read for its positions, so it is disposed below rather
  // than handed to `alloc` — nothing ever renders it.
  const directionSource = new THREE.IcosahedronGeometry(1, 0);
  const directions = directionSource.attributes
    .position as THREE_NS.BufferAttribute;
  const seen = new Set<string>();
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < directions.count; i += 1) {
    const dir = new THREE.Vector3(
      directions.getX(i),
      directions.getY(i),
      directions.getZ(i),
    ).normalize();
    // IcosahedronGeometry is non-indexed, so each vertex repeats per face.
    const key = dir.toArray().map((n) => n.toFixed(3)).join(',');
    if (seen.has(key)) continue;
    seen.add(key);

    const tentacle = new THREE.Mesh(tentacleGeometry, tentacleMaterial);
    tentacle.position.copy(dir).multiplyScalar(0.85);
    tentacle.quaternion.setFromUnitVectors(up, dir);
    group.add(tentacle);
  }

  directionSource.dispose();

  alloc.geometries.push(coreGeometry, tentacleGeometry);
  alloc.materials.push(coreMaterial, tentacleMaterial);
  return group;
}

/** A fluted column cactus: a tapered, low-segment cylinder with a domed cap. */
function makeColumn(
  THREE: typeof THREE_NS,
  alloc: Allocations,
  flutes: number,
): THREE_NS.Group {
  const group = new THREE.Group();

  const material = new THREE.MeshStandardMaterial({
    color: PALETTE.bodyDeep,
    flatShading: true,
    roughness: 0.75,
    transparent: true,
    opacity: 0.94,
  });

  const shaftGeometry = new THREE.CylinderGeometry(0.42, 0.5, 2.4, flutes, 1);
  group.add(new THREE.Mesh(shaftGeometry, material));

  const capGeometry = new THREE.SphereGeometry(
    0.42,
    flutes,
    5,
    0,
    Math.PI * 2,
    0,
    Math.PI / 2,
  );
  const cap = new THREE.Mesh(capGeometry, material);
  cap.position.y = 1.2;
  group.add(cap);

  alloc.geometries.push(shaftGeometry, capGeometry);
  alloc.materials.push(material);
  return group;
}

/**
 * Build and start the hero scene.
 *
 * `three` is behind a dynamic import so it lands in its own bundle chunk and is
 * only fetched when a scene is actually going to be shown.
 */
export async function createHeroScene(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  options: HeroSceneOptions = {},
): Promise<SceneHandle> {
  const THREE = (await import('three')) as typeof THREE_NS;

  const reducedMotion =
    options.reducedMotion ??
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  // Capping at 2 avoids rendering nine times the pixels on a 3x phone screen.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  scene.add(new THREE.AmbientLight(0xffffff, 1.4));
  // A warm key from above picks out the chartreuse ridges; a cool fill from
  // below keeps the shaded side from going flat black.
  const key = new THREE.DirectionalLight(0xfff3c4, 2.2);
  key.position.set(4, 6, 8);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfe08a, 0.9);
  fill.position.set(-5, -3, 4);
  scene.add(fill);

  const alloc: Allocations = { geometries: [], materials: [] };

  // Clustered off to either side, clear of the centred heading.
  const layout: Array<{
    build: () => THREE_NS.Group;
    x: number;
    y: number;
    scale: number;
    spin: number;
  }> = [
    {
      build: () => makeBarrel(THREE, alloc, 16, PALETTE.bodyMid),
      x: -4.2,
      y: 0.5,
      scale: 1.15,
      spin: 0.1,
    },
    {
      build: () => makeAnemone(THREE, alloc, PALETTE.bodyDeep, PALETTE.ridge),
      x: 4.3,
      y: -0.3,
      scale: 0.95,
      spin: -0.14,
    },
    {
      build: () => makeBarrel(THREE, alloc, 12, PALETTE.bodyBright),
      x: -3.3,
      y: -1.7,
      scale: 0.6,
      spin: 0.18,
    },
    {
      build: () => makeColumn(THREE, alloc, 9),
      x: 3.4,
      y: 1.4,
      scale: 0.7,
      spin: 0.07,
    },
    {
      build: () => makeAnemone(THREE, alloc, PALETTE.bodyBright, PALETTE.spine),
      x: -5.1,
      y: -0.9,
      scale: 0.45,
      spin: -0.2,
    },
  ];

  const shapes: Array<{ object: THREE_NS.Group; baseY: number; spin: number }> =
    [];

  layout.forEach((spot, index) => {
    const object = spot.build();
    object.position.set(spot.x, spot.y, 0);
    object.scale.setScalar(spot.scale);
    object.rotation.set(index * 0.5, index * 0.8, index * 0.12);
    scene.add(object);
    shapes.push({ object, baseY: spot.y, spin: spot.spin });
  });

  const pointer = { x: 0, y: 0 };
  const onPointerMove = (event: PointerEvent) => {
    const bounds = root.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
    pointer.y = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;
  };

  const resize = () => {
    // Fall back to the canvas box when the root has not been laid out yet,
    // so the renderer never gets a zero-sized drawing buffer.
    const width = root.clientWidth || canvas.clientWidth;
    const height = root.clientHeight || canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(root);
  resize();

  let frame = 0;
  let elapsed = 0;
  let last = performance.now();

  const step = (delta: number) => {
    elapsed += delta;
    shapes.forEach((shape, index) => {
      shape.object.rotation.y += delta * shape.spin;
      shape.object.rotation.x += delta * shape.spin * 0.35;
      // Set rather than accumulate, so the bob cannot drift over a long visit.
      shape.object.position.y =
        shape.baseY + Math.sin(elapsed * 0.6 + index) * 0.12;
    });

    // Gentle parallax toward the pointer.
    camera.position.x += (pointer.x * 0.6 - camera.position.x) * 0.04;
    camera.position.y += (-pointer.y * 0.4 - camera.position.y) * 0.04;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  };

  const renderFrame = () => {
    const now = performance.now();
    const delta = Math.min((now - last) / 1000, 0.05);
    last = now;
    step(delta);
    frame = requestAnimationFrame(renderFrame);
  };

  const stop = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };

  const play = () => {
    if (frame || reducedMotion) return;
    last = performance.now();
    frame = requestAnimationFrame(renderFrame);
  };

  // Draw one frame immediately, so the canvas is never blank between becoming
  // visible and the first animation tick — and so reduced-motion readers get a
  // complete, still image.
  step(0);

  if (!reducedMotion) {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    play();
  }

  root.setAttribute('data-scene-active', '');

  return {
    play,
    stop,
    get isRunning() {
      return frame !== 0;
    },
    destroy: () => {
      stop();
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      alloc.geometries.forEach((geometry) => geometry.dispose());
      alloc.materials.forEach((material) => material.dispose());
      renderer.dispose();
      root.removeAttribute('data-scene-active');
    },
  };
}
