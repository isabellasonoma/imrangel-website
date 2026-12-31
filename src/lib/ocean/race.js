// One recorded race: where every boat was, and how she was set, ten times a second.
// Written by scripts/make_ocean_scene.py from what the simulator streamed.

const SCALE = 1000;

export class Race {
  constructor(data) {
    this.facts = data.facts;
    this.start = data.start;                          // the simulator's clock at the start: the waves go by it
    this.step = data.step;
    // Every column is stored as differences, in thousandths.
    this.boats = data.boats.map((columns) => columns.map((steps) => {
      let sum = 0;
      return Float32Array.from(steps, (d) => (sum += d) / SCALE);
    }));
    this.length = (this.boats[0][0].length - 1) * this.step;
  }

  // Every boat, `seconds` after the start.
  at(seconds) {
    const x = Math.min(this.length, Math.max(0, seconds)) / this.step;
    const i = Math.min(Math.floor(x), this.boats[0][0].length - 2), k = x - i;
    const t = this.start + seconds;
    const boats = this.boats.map((columns) => {
      const [px, py, pz, qx, qy, qz, qw, speed, rudder, boom, jib, ax, ay] = columns.map((c) => c[i] + (c[i + 1] - c[i]) * k);
      const n = Math.hypot(qx, qy, qz, qw);
      return { t, p: [px, py, pz], q: [qx / n, qy / n, qz / n, qw / n], v: [speed], set: [rudder, 0, boom], jib, apparent: [ax, ay] };
    });
    return { t, boats };
  }
}
