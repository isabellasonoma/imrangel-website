// Copied from autonomous-sail, ros2/autonomous_sail/web/sea.js: the drawing the race dashboard uses.
// The sea: a round grid that travels with the viewer, raised by the same sum of waves the physics uses.
import * as THREE from "three";

export const SKY = `
vec3 skyAt(vec3 d, vec3 sun) {
  float up = clamp(d.z, 0.0, 1.0);
  vec3 c = mix(vec3(0.76, 0.85, 0.91), vec3(0.24, 0.47, 0.72), pow(up, 0.55));
  float s = max(dot(d, sun), 0.0);
  return c + vec3(1.0, 0.86, 0.62) * (0.22 * pow(s, 10.0) + 0.5 * pow(s, 300.0));
}`;
export const SUN = new THREE.Vector3(0.45, -0.55, 0.62).normalize();

export class Sea {
  constructor(facts, wind) {
    this.waves = facts.components;
    const n = Math.max(1, this.waves.length);
    const column = (i) => Float32Array.from({ length: n }, (_, k) => (this.waves[k] ? this.waves[k][i] : 0));
    this.uniforms = {
      centre: { value: new THREE.Vector2() }, sun: { value: SUN }, t: { value: 0 }, wind: { value: new THREE.Vector2() },
      amplitude: { value: column(0) }, kx: { value: column(1) }, ky: { value: column(2) }, turn: { value: new Float32Array(n) },
      chop: { value: Math.min(1, wind.speed / 10) },
    };
    this.uniforms.wind.value.set(-Math.cos(wind.from), -Math.sin(wind.from));
    this.mesh = new THREE.Mesh(grid(), new THREE.ShaderMaterial({
      uniforms: this.uniforms, defines: { N: n }, transparent: true, vertexShader: VERTEX, fragmentShader: FRAGMENT,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
  }

  // Phases are advanced here, in double precision, so the shader stays exact however long the race.
  update(t, x, y) {
    this.t = t;
    this.uniforms.t.value = t % 3600;
    this.uniforms.centre.value.set(x, y);
    this.waves.forEach(([, kx, ky, omega, phase], i) => {
      this.uniforms.turn.value[i] = (kx * x + ky * y - omega * t + phase) % (2 * Math.PI);
    });
  }

  elevation(x, y, t = this.t) {
    let z = 0;
    for (const [a, kx, ky, omega, phase] of this.waves) z += a * Math.cos(kx * x + ky * y - omega * t + phase);
    return z;
  }
}

function grid(rings = 260, spokes = 360) {
  const p = [0, 0, 0], index = [];
  for (let i = 0; i < rings; i++) {
    const r = 0.25 * Math.pow(1500 / 0.25, i / (rings - 1));
    for (let j = 0; j < spokes; j++) p.push(r * Math.cos((2 * Math.PI * j) / spokes), r * Math.sin((2 * Math.PI * j) / spokes), 0);
  }
  const at = (i, j) => 1 + i * spokes + (j % spokes);
  for (let j = 0; j < spokes; j++) index.push(0, at(0, j), at(0, j + 1));
  for (let i = 0; i < rings - 1; i++)
    for (let j = 0; j < spokes; j++) index.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(index);
  return g;
}

const VERTEX = `
uniform vec2 centre;
uniform float amplitude[N], kx[N], ky[N], turn[N];
varying vec3 at;
varying vec2 local;
void main() {
  local = position.xy;
  float z = 0.0;
  for (int i = 0; i < N; ++i) z += amplitude[i] * cos(kx[i] * local.x + ky[i] * local.y + turn[i]);
  at = vec3(centre + local, z);
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}`;

// The slope of the waves is exact at every pixel. "Chop" adds ripples too small to move the boat: they
// are for the eye only and change the light, not the height.
const FRAGMENT = `
uniform float amplitude[N], kx[N], ky[N], turn[N];
uniform float t, chop;
uniform vec3 sun;
uniform vec2 wind;
varying vec3 at;
varying vec2 local;
${SKY}
// Slope of a dozen ripples, 12 to 70 cm long, fanned out round the wind and fading where they blur.
vec2 ripples(vec2 p, float range) {
  vec2 slope = vec2(0.0);
  for (int i = 0; i < 12; ++i) {
    float f = float(i), k = 9.0 * pow(1.165, f), turn = 1.1 * sin(2.4 * f + 0.7);
    vec2 d = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * wind;
    float gather = 0.5 + 0.5 * sin(dot(p, vec2(0.31 + 0.07 * f, 0.43 - 0.09 * f)) + 1.7 * f + 0.4 * t);
    slope += d * cos(k * dot(d, p) - sqrt(9.81 * k) * t + 2.1 * f) * gather * exp(-pow(range * k / 420.0, 2.0));
  }
  return slope;
}
void main() {
  vec3 look = at - cameraPosition;
  float range = length(look);
  look /= range;
  vec2 slope = vec2(0.0);
  float z = 0.0;
  for (int i = 0; i < N; ++i) {
    vec2 k = vec2(kx[i], ky[i]);
    float a = dot(k, local) + turn[i];
    slope -= exp(-pow(range * length(k) / 450.0, 2.0)) * k * amplitude[i] * sin(a);
    z += amplitude[i] * cos(a);
  }
  slope += chop * 0.06 * ripples(at.xy, range);
  vec3 n = normalize(vec3(-slope, 1.0));
  float facing = max(dot(n, -look), 0.0);
  float mirror = 0.02 + 0.98 * pow(1.0 - facing, 5.0);
  vec3 up = reflect(look, n);
  up.z = abs(up.z);
  vec3 water = mix(vec3(0.015, 0.115, 0.175), vec3(0.03, 0.27, 0.31), clamp(0.35 + 1.6 * z + 0.9 * dot(slope, -sun.xy), 0.0, 1.0));
  vec3 c = mix(water, skyAt(normalize(up), sun), mirror);
  c += vec3(1.0, 0.9, 0.7) * pow(max(dot(normalize(up), sun), 0.0), 420.0) * 1.3;
  float haze = smoothstep(120.0, 1100.0, range);
  c = mix(c, skyAt(vec3(look.xy, 0.0), sun), haze);
  gl_FragColor = vec4(c, mix(mix(0.80, 1.0, mirror), 1.0, max(haze, smoothstep(6.0, 40.0, range))));
  #include <colorspace_fragment>
}`;
