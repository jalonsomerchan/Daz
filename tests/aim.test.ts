import { test, expect } from "vitest";
import { aim, buttons } from "../src/controls";
import { verticalOffset } from "../src/display";
import { volley, weapons } from "../src/weapons";
const actions = (...indices: number[]) =>
  Array.from({ length: 10 }, (_, i) => indices.includes(i));
test("dirección de tiro con teclado y mando", () => {
  expect(aim(actions(9), -1, true)).toEqual({ x: 0, y: -1 });
  expect(aim(actions(2), -1, true)).toEqual({ x: -1, y: 0 });
  expect(aim(actions(2), 1, false)).toEqual({ x: 0, y: 1 });
  for (const x of [-1, 1]) {
    const keys = buttons({ axes: [x, -1], buttons: [] } as unknown as Gamepad);
    expect(aim(keys, 1, true)).toEqual(aim(actions(9, x < 0 ? 0 : 1), 1, true));
    expect(aim(keys, 1, true).x).toBeCloseTo(x * Math.SQRT1_2);
  }
});
test("arrastrar el disparo permite apuntar sin cambiar de marcha", () => {
  const d = aim(actions(0, 4), -1, true, { x: 1, y: -1 });
  expect(d.y).toBeCloseTo(-Math.SQRT1_2);
  expect(d.x).toBeCloseTo(Math.SQRT1_2);
});
test("todas las armas mantienen el eje y velocidad de tiro en diagonal", () => {
  weapons.forEach((_, id) => {
    const shots = volley(id, aim(actions(0, 9), -1, true));
    const center = shots[Math.floor(shots.length / 2)];
    expect(center.vx).toBeCloseTo(center.vy);
    expect(Math.hypot(center.vx, center.vy)).toBeCloseTo(id === 7 ? 980 : 570);
    expect(volley(id, { x: 0, y: -1 }).every((s) => s.vy < 0)).toBe(true);
  });
});
test("la cámara muestra más suelo al subir o caer y limita el desplazamiento", () => {
  expect(verticalOffset(22, 0)).toBe(34);
  expect(verticalOffset(110, 0)).toBeLessThan(verticalOffset(60, 0));
  expect(verticalOffset(125, 300)).toBeLessThan(verticalOffset(125, 0));
  expect(verticalOffset(600, 1500)).toBe(-18);
});
