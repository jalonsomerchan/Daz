export const gravity = 1260,
  jump = 455,
  speed = 302;
export class MotionState {
  face = 1;
  edge = -1;
  queue = -1;
  air = true;
  boost = true;
  dash = 0;
  spin = 0;
  cool = 0;
  prev: boolean[] = [];
  step(
    t: number,
    dt: number,
    a: boolean[],
    ground: boolean,
    v: { x: number; y: number },
    ice = false,
  ) {
    const press = (i: number) => a[i] && !this.prev[i];
    const dir = Number(!!a[1]) - Number(!!a[0]);
    if (dir) this.face = dir;
    if (ground) {
      this.edge = t + 100;
      this.air = this.boost = true;
    }
    if (press(3)) this.queue = t + 125;
    let jumped = false;
    if (this.queue >= t && (this.edge >= t || this.air)) {
      if (this.edge < t) this.air = false;
      this.edge = this.queue = -1;
      v.y = -jump;
      jumped = true;
      this.dash = 0;
    }
    if (!a[3] && this.prev[3] && v.y < -180) v.y = -180;
    if (press(6) && !ground && this.boost) {
      this.boost = false;
      this.dash = t + 145;
    }
    if (a[5] && t > this.cool) {
      this.spin = t + 320;
      this.cool = t + 520;
    }
    const step = dt * (ice && ground ? 670 : dir ? 1900 : 2400);
    v.x += Math.max(-step, Math.min(step, dir * speed - v.x));
    if (t < this.dash) {
      v.x = this.face * 570;
      v.y = 0;
    }
    this.prev = a;
    return jumped;
  }
}
