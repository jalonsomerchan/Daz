const paths = [
  // horizontal charge
  (u: number, t: number) => [
    510 - 370 * Math.max(0, Math.sin((u - 0.48) * 6.04)),
    Math.sin(t / 80) * 3,
  ],
  // lateral scuttle
  (_u: number, t: number) => [
    400 + 215 * Math.sin(t / 780),
    -16 * Math.abs(Math.sin(t / 125)),
  ],
  // drilling lunge
  (u: number) => [
    530 - 410 * Math.max(0, 1 - Math.abs(u - 0.65) * 6),
    u < 0.3 ? 20 : 0,
  ],
  // leap
  (u: number, t: number) => [
    400 + 220 * Math.sin(t / 900),
    -124 * Math.max(0, Math.sin((u - 0.2) * 5)),
  ],
  // heavy stomp
  (u: number, t: number) => [
    440 + 130 * Math.sin(t / 970),
    u < 0.5 ? -110 * Math.sin(u * Math.PI * 2) : 0,
  ],
  // low sweep
  (u: number, t: number) => [
    415 + 195 * Math.cos(t / 510),
    -24 * Math.sin(u * Math.PI),
  ],
  // sentinel hover
  (u: number, t: number) => [440 + 160 * Math.cos(t / 650), -85 * (1 - u)],
  // erratic orbital flight
  (u: number, t: number) => [
    410 + 210 * Math.sin(t / 560),
    -110 * Math.sin(u * Math.PI) ** 2,
  ],
  // swoop
  (u: number, t: number) => [
    365 + 255 * Math.sin(t / 630),
    -106 * Math.abs(Math.cos((u - 0.18) * Math.PI)),
  ],
  // imperial dive
  (u: number, t: number) => [
    390 + 245 * Math.sin(t / 740),
    -100 * Math.max(0, Math.sin(u * 6.28)),
  ],
];
export function pattern(i: number, t: number, ratio: number) {
  const phase = ratio < 0.33 ? 3 : ratio < 0.67 ? 2 : 1;
  const period = 4000 - phase * 450;
  const u = (t % period) / period;
  const [x, y] = paths[i](u, t);
  return {
    phase,
    warn: u > 0.3 && u < 0.52,
    open: u > 0.62,
    cycle: Math.floor(t / period),
    fire: u >= 0.52,
    count: phase + (i % 4),
    x,
    y,
    spread: 0.17 + i * 0.035,
  };
}
