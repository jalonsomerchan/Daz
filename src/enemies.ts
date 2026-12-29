type Path = (t: number) => number;
const wave =
  (s: number, h: number): Path =>
  (t) =>
    Math.sin(t * s) * h;
const still = () => 0;
function enemy(
  frame: number,
  hp: number,
  x: Path,
  y: Path,
  fire = 0,
  reward = 1,
) {
  return { frame, hp, x, y, fire, reward };
}
export const bots = [
  enemy(10, 4, wave(3, 55), still),
  enemy(11, 3, wave(2, 50), wave(4, 27), 2400),
  enemy(12, 3, still, (t) => 35 - 120 * Math.max(0, Math.sin(t * 3))),
  enemy(13, 5, wave(1, 65), still, 3000),
  enemy(14, 4, wave(2, 32), (t) => -74 * Math.abs(Math.sin(t * 3))),
  enemy(15, 6, still, still, 1750),
  ...Array.from({ length: 10 }, (_, i) =>
    enemy(
      i,
      7 + i,
      wave(1 + i * 0.16, 40),
      wave(2 + i * 0.2, 16),
      2200 - i * 90,
      4,
    ),
  ),
];
