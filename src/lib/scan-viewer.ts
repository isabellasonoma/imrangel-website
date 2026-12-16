/**
 * A turntable viewer for the 3D Wardrobe Stickers scans, kept separate from the
 * component that mounts it, as `hero-scene.ts` is.
 *
 * `scripts/turntable.html` renders the looping video that stands in for this
 * viewer until it is clicked; it copies the framing below, so keep the two in
 * step.
 *
 * The models are GLBs built by `scripts/make_scan_models.py`: decimated
 * Scaniverse meshes with their texture atlas and no normals. Lighting is baked
 * into a scan's texture, so they render unlit; shading them again would light
 * every fold twice.
 */
import type * as THREE_NS from 'three';

export interface ScanViewerHandle {
  /**
   * Swap to another model. Resolves once it is on screen. `turn` starts the
   * camera that many radians round, in the direction auto-rotation turns.
   */
  show: (src: string, turn?: number) => Promise<void>;
  play: () => void;
  stop: () => void;
  destroy: () => void;
}

export interface ScanViewerOptions {
  /** Overrides the OS reduced-motion preference. Used by tests. */
  reducedMotion?: boolean;
  /** Turn on its own. Default true; off when the reader asked to hold it. */
  autoRotate?: boolean;
}

export async function createScanViewer(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  options: ScanViewerOptions = {},
): Promise<ScanViewerHandle> {
  const [THREE, { GLTFLoader }, { OrbitControls }] = await Promise.all([
    import('three') as Promise<typeof THREE_NS>,
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/controls/OrbitControls.js'),
  ]);

  const reducedMotion =
    options.reducedMotion ??
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.autoRotate = !reducedMotion && (options.autoRotate ?? true);
  controls.autoRotateSpeed = 1.2;

  const loader = new GLTFLoader();
  let current: THREE_NS.Object3D | undefined;
  let request = 0;

  const disposeObject = (object: THREE_NS.Object3D) => {
    object.traverse((child) => {
      const mesh = child as THREE_NS.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry.dispose();
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach((material) => {
        (material as THREE_NS.MeshBasicMaterial).map?.dispose();
        material.dispose();
      });
    });
  };

  const show = async (src: string, turn = 0) => {
    const mine = ++request;
    const gltf = await loader.loadAsync(src);
    // A newer request won the race; drop this one.
    if (mine !== request) {
      disposeObject(gltf.scene);
      return;
    }

    gltf.scene.traverse((child) => {
      const mesh = child as THREE_NS.Mesh;
      if (!mesh.isMesh) return;
      const old = mesh.material as THREE_NS.MeshStandardMaterial;
      mesh.material = new THREE.MeshBasicMaterial({ map: old.map, side: THREE.DoubleSide });
      old.dispose();
    });

    if (current) {
      scene.remove(current);
      disposeObject(current);
    }
    current = gltf.scene;
    scene.add(current);

    // Frame by bounding sphere, so every garment fills the view the same way.
    const box = new THREE.Box3().setFromObject(current);
    const size = box.getSize(new THREE.Vector3());
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    current.position.sub(sphere.center);
    const distance = sphere.radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2));
    // A flat-laid scan is a few centimetres tall; look down on it, not edge-on.
    const flat = size.y < 0.25 * Math.max(size.x, size.z);
    if (flat) camera.position.set(0, distance * 0.95, distance * 0.35);
    else camera.position.set(0, sphere.radius * 0.15, distance * 1.05);
    if (turn) {
      const orbit = new THREE.Spherical().setFromVector3(camera.position);
      orbit.theta -= turn;
      camera.position.setFromSpherical(orbit);
    }
    camera.near = distance / 100;
    camera.far = distance * 10;
    camera.updateProjectionMatrix();
    controls.target.set(0, 0, 0);
    controls.minDistance = distance * 0.4;
    controls.maxDistance = distance * 2.5;
    controls.update();
    render();
  };

  const resize = () => {
    const width = root.clientWidth;
    const height = root.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    render();
  };

  const render = () => renderer.render(scene, camera);

  let frame = 0;
  const loop = () => {
    controls.update();
    render();
    frame = requestAnimationFrame(loop);
  };
  const play = () => {
    if (!frame) frame = requestAnimationFrame(loop);
  };
  const stop = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };

  // Under reduced motion nothing spins, but dragging still has to redraw.
  const onControlsChange = () => {
    if (!frame) render();
  };
  controls.addEventListener('change', onControlsChange);

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(root);
  resize();
  if (!reducedMotion) play();

  return {
    show,
    play: () => {
      if (!reducedMotion) play();
    },
    stop,
    destroy: () => {
      stop();
      request += 1;
      resizeObserver.disconnect();
      controls.removeEventListener('change', onControlsChange);
      controls.dispose();
      if (current) disposeObject(current);
      renderer.dispose();
    },
  };
}
