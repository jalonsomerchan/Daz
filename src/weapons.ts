export const weapons = [
  {
    name: "Básica",
    color: 0xffe548,
    damage: 2,
    delay: 180,
    cap: 0,
    kind: "normal",
  },
  {
    name: "Ráfaga",
    color: 0xff9944,
    damage: 1,
    delay: 56,
    cap: 120,
    kind: "rapid",
  },
  {
    name: "Dispersión",
    color: 0xff55bb,
    damage: 2,
    delay: 350,
    cap: 32,
    kind: "spread",
  },
  {
    name: "Rebote",
    color: 0x55ff66,
    damage: 3,
    delay: 250,
    cap: 40,
    kind: "bounce",
  },
  {
    name: "Explosiva",
    color: 0xff4a22,
    damage: 6,
    delay: 520,
    cap: 18,
    kind: "blast",
  },
  {
    name: "Hielo",
    color: 0x55ffff,
    damage: 2,
    delay: 220,
    cap: 40,
    kind: "freeze",
  },
  {
    name: "Eléctrica",
    color: 0xaf78ff,
    damage: 4,
    delay: 320,
    cap: 28,
    kind: "chain",
  },
  {
    name: "Láser",
    color: 0xff2856,
    damage: 5,
    delay: 300,
    cap: 26,
    kind: "laser",
  },
];
export function cycle(ammo: number[], id: number) {
  for (let j = 1; j <= 8; j++) {
    const i = (j + id) % 8;
    if (!i || ammo[i] > 0) return i;
  }
  return 0;
}
export function consume(ammo: number[], id: number) {
  return id && ammo[id] > 0 && --ammo[id] ? id : 0;
}

export function volley(id: number, direction: { x: number; y: number }) {
  const { kind } = weapons[id];
  const speed = kind === "laser" ? 980 : 570;
  const side = direction.x < 0 ? -1 : 1;
  const offsets =
    kind === "spread"
      ? [-180, -85, 0, 85, 180]
      : [kind === "bounce" && !direction.y ? -130 : 0];
  return offsets.map((offset) => ({
    vx: direction.x * speed - direction.y * side * offset,
    vy: direction.y * speed + direction.x * side * offset,
  }));
}
