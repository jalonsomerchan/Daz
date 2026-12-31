type Motion =
  | "patrol"
  | "hover"
  | "breach"
  | "sentry"
  | "hop"
  | "turret"
  | "roll"
  | "leap"
  | "rush"
  | "drill"
  | "skitter"
  | "mortar"
  | "pounce"
  | "retreat"
  | "sting"
  | "dive"
  | "strafe"
  | "float"
  | "orbit"
  | "flutter"
  | "swoop"
  | "drift";
function enemy(
  name: string,
  move: Motion,
  frame: number,
  hp: number,
  fire = 0,
  reward = 1,
  sheet = "robots",
  altitude = 0,
  period = 2700,
) {
  return { name, move, frame, hp, fire, reward, sheet, altitude, period };
}
const elites: Motion[] = [
  "rush",
  "skitter",
  "drill",
  "leap",
  "hop",
  "retreat",
  "sentry",
  "hover",
  "swoop",
  "strafe",
];
export const bots = [
  enemy("Rodador", "patrol", 10, 4),
  enemy("Vigía", "hover", 11, 3, 2400, 1, "robots", 64),
  enemy("Piraña", "breach", 12, 3, 0, 1, "robots", 0, 2050),
  enemy("Guardia", "sentry", 13, 5, 3000),
  enemy("Resorte", "hop", 14, 4, 0, 1, "robots", 0, 1780),
  enemy("Torreta", "turret", 15, 6, 1750),
  ...elites.map((move, i) =>
    enemy(
      "Élite " + (i + 1),
      move,
      i,
      7 + i,
      2200 - i * 90,
      4,
      "robots",
      i >= 7 ? 62 : 0,
    ),
  ),
  enemy("Armadillo", "roll", 0, 5, 0, 2, "land", 0, 2600),
  enemy("Saltamontes", "leap", 2, 3, 0, 2, "land", 0, 2100),
  enemy("Rinoceronte", "rush", 4, 6, 0, 3, "land", 0, 2900),
  enemy("Topo", "drill", 6, 4, 0, 2, "land", 0, 2400),
  enemy("Araña", "skitter", 8, 3, 0, 1, "land", 0, 1400),
  enemy("Obús", "mortar", 10, 5, 2750, 3, "land"),
  enemy("Ninja", "pounce", 12, 4, 0, 3, "land", 0, 2350),
  enemy("Caracol", "retreat", 14, 5, 2350, 2, "land"),
  enemy("Avispa", "sting", 0, 3, 0, 2, "air", 68, 2200),
  enemy("Murciélago", "dive", 2, 3, 0, 2, "air", 80, 2750),
  enemy("Halcón", "strafe", 4, 4, 2500, 2, "air", 60, 3100),
  enemy("Medusa", "float", 6, 4, 2850, 2, "air", 52, 3300),
  enemy("Órbita", "orbit", 8, 4, 2300, 2, "air", 72, 2400),
  enemy("Polilla", "flutter", 10, 3, 0, 2, "air", 56, 2000),
  enemy("Tiburón", "swoop", 12, 5, 0, 3, "air", 61, 2400),
  enemy("Mina aérea", "drift", 14, 4, 3150, 2, "air", 62, 3800),
];
// Two signature pairs per world mixed with the regular patrols.
const pairs = [
  [16, 17, 24, 29],
  [23, 20, 30, 27],
  [19, 21, 25, 31],
  [17, 20, 27, 24],
  [18, 16, 26, 28],
  [19, 23, 24, 26],
  [22, 21, 28, 31],
  [20, 22, 27, 29],
  [18, 19, 30, 25],
  [21, 18, 26, 28],
];
export function encounter(
  world: number,
  stage: number,
  index: number,
  sector: number,
  low: boolean,
) {
  const group = pairs[world],
    n = index + stage + sector;
  if (low) return [0, group[0], 3, group[1], 5, 20][n % 6];
  if (index % 9 === 0) return 6 + world;
  const lineup = [
    group[0],
    group[2],
    4,
    group[1],
    group[3],
    0,
    16 + ((sector + stage) % 8),
    1,
    24 + ((sector + stage) % 8),
    3,
    5,
    2,
  ];
  return lineup[n % lineup.length];
}
export function brain(seed: number) {
  return {
    clock: seed % 185,
    locked: 0,
    cycle: -1,
    next: 0,
    x: 0,
    y: 0,
    angle: 0,
    pose: 0,
    warning: false,
    shoot: false,
  };
}
export type Brain = ReturnType<typeof brain>;
export type Bounds = { range: number; rise: number };
const clamp = (v: number, limit: number) =>
  Math.max(-limit, Math.min(limit, v));
const ramp = (t: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (t - a) / (b - a)));
const arc = (t: number) => 4 * t * (1 - t);

// Time advances only while active. A wind-up locks a destination, so dodging
// after the signal works even when the player reverses direction.
export function advance(
  b: Brain,
  type: number,
  ms: number,
  dx: number,
  dy: number,
  bounds: Bounds,
) {
  const d = bots[type],
    range = bounds.range;
  b.clock += ms;
  const cycle = Math.floor(b.clock / d.period),
    t = b.clock / d.period - cycle;
  const wave = Math.sin(t * Math.PI * 2),
    cross = Math.cos(t * Math.PI * 2);
  const near = Math.abs(dx) < 245 && Math.abs(dy) < 126;
  if (cycle !== b.cycle) {
    b.cycle = cycle;
    b.locked = near ? clamp(dx, range) : (cycle % 2 ? 1 : -1) * range * 0.65;
  }
  const attack = ramp(t, 0.22, 0.46) - ramp(t, 0.65, 0.99);
  const active = t > 0.2 && t < 0.67;
  const target = b.locked;
  const h = Math.min(d.altitude, bounds.rise);
  let x = 0,
    y = h,
    angle = 0,
    pose = active,
    signal = false;
  b.shoot = false;
  if (d.fire) {
    if (!near) b.next = 0;
    else if (!b.next) b.next = b.clock + Math.min(d.fire, 1050);
    else if (b.clock >= b.next) {
      b.shoot = true;
      b.next = b.clock + d.fire;
    }
  }
  const charging = b.next > 0 && b.next - b.clock < 340;
  switch (d.move) {
    case "patrol":
      x = range * (1 - 4 * Math.abs(0.5 - t));
      break;
    case "sentry":
      x = range * 0.7 * (ramp(t, 0, 0.32) - ramp(t, 0.48, 0.8));
      break;
    case "turret":
      angle = charging ? -6 : 0;
      break;
    case "breach":
      y = 96 * arc(ramp(t, 0.18, 0.84));
      signal = true;
      break;
    case "hop":
      y = 65 * arc(ramp(t, 0.22, 0.78));
      x = range * wave * 0.65;
      break;
    case "hover":
      x = range * wave;
      y += 18 * cross;
      angle = 6 * cross;
      break;
    case "roll":
      x = target * attack;
      angle = 360 * Math.sign(target) * attack;
      signal = true;
      break;
    case "leap":
      x = target * (ramp(t, 0.22, 0.56) - ramp(t, 0.66, 1));
      y = 86 * arc(ramp(t, 0.22, 0.56)) + 40 * arc(ramp(t, 0.66, 1));
      pose = y > 1;
      signal = true;
      break;
    case "rush":
      x = target * (attack - 0.13 * arc(ramp(t, 0, 0.22)));
      signal = true;
      break;
    case "drill":
      x =
        target *
        (0.55 * ramp(t, 0.22, 0.34) +
          0.45 * ramp(t, 0.45, 0.56) -
          ramp(t, 0.65, 0.95));
      angle = active ? wave * 5 : 0;
      signal = true;
      break;
    case "skitter":
      x =
        range *
        (ramp(t, 0, 0.16) -
          1.75 * ramp(t, 0.3, 0.55) +
          0.75 * ramp(t, 0.63, 0.79));
      pose = Math.floor(b.clock / 86) % 2 === 1;
      break;
    case "mortar":
      pose = charging;
      angle = b.shoot ? -8 : 0;
      break;
    case "pounce":
      x = target * attack;
      y = 96 * arc(ramp(t, 0.22, 0.52)) + 58 * arc(ramp(t, 0.65, 0.99));
      pose = y > 2;
      signal = true;
      break;
    case "retreat": {
      const withdrawing = b.next - b.clock > d.fire - 830;
      x =
        b.x +
        clamp(
          (near && withdrawing ? -clamp(dx, range) : 0) - b.x,
          ms * (withdrawing ? 0.106 : 0.046),
        );
      pose = !near || charging;
      break;
    }
    case "sting":
      x = target * attack;
      y = h * (1 - attack);
      angle = attack * -24;
      signal = true;
      break;
    case "dive":
      x = target * arc(ramp(t, 0.22, 0.98));
      y = h * (1 - arc(ramp(t, 0.22, 0.98)));
      signal = true;
      break;
    case "strafe":
      x = range * (2 * ramp(t, 0.12, 0.43) - 2 * ramp(t, 0.54, 0.91) - 1);
      y += wave * 21;
      angle = wave * 12;
      break;
    case "float":
      x = range * wave * 0.48;
      y += 31 * cross;
      break;
    case "orbit":
      x = range * cross;
      y += 32 * wave;
      break;
    case "flutter":
      x = range * wave;
      y += 24 * Math.sin(t * Math.PI * 4);
      angle = wave * 13;
      break;
    case "swoop":
      x = range * wave;
      y = h * (1 - Math.max(0, -cross));
      angle = wave * -17;
      break;
    case "drift":
      x = range * 0.65 * wave;
      y += Math.sin(t * Math.PI * 6) * 12;
      break;
  }
  b.x = clamp(x, range);
  b.y = Math.min(bounds.rise, Math.max(0, y));
  b.angle = angle;
  b.warning = charging || (signal && t < 0.22);
  b.pose = Number(
    d.altitude
      ? Math.floor(b.clock / (d.move === "drift" ? 420 : 125)) % 2 === 1
      : pose,
  );
}

export function patrolBounds(
  x: number,
  y: number,
  solid: (x: number, y: number) => boolean,
): Bounds {
  let range = 0;
  const safe = (px: number) =>
    solid(px, y + 22) && !solid(px, y) && !solid(px, y - 14);
  for (let d = 0; d <= 96; d += 4) {
    if (!safe(x - d - 15) || !safe(x + d + 15)) break;
    range = d;
  }
  let rise = 0;
  for (let h = 4; h <= 112; h += 4) {
    let blocked = false;
    for (let dx = -range - 15; dx < range + 16; dx += 6)
      if (solid(x + dx, y - 16 - h)) {
        blocked = true;
        break;
      }
    if (blocked) break;
    rise = h;
  }
  return { range, rise };
}
