import { paths } from "./traversal";
const checked = new Map<string, ReturnType<typeof paths>>();
import { expect, test } from "vitest";
import { levels, terrain, tile } from "../src/maps";
import { gravity, jump, speed, MotionState } from "../src/movement";
import { pattern } from "../src/bosses";
import { weapons, consume, cycle } from "../src/weapons";
import { buttons } from "../src/controls";
test("catálogo", () => {
  expect(levels.length).toBe(60);
  expect(new Set(levels.filter((l) => !l.arena).map((l) => l.route)).size).toBe(
    50,
  );
});
for (const l of levels)
  test(l.title, () => {
    if (l.arena) {
      for (const ratio of [1, 0.6, 0.2]) {
        const frames = Array.from({ length: 400 }, (_, i) =>
          pattern(l.world, i * 10, ratio),
        );
        for (const key of ["warn", "fire", "open"] as const)
          expect(frames.some((f) => f[key])).toBe(true);
      }
      return;
    }
    const { spans: a, rooms, height, bridges } = terrain(l);
    expect(bridges).toHaveLength(2);
    for (const { sector, platforms } of bridges) {
      expect(platforms.length).toBeGreaterThan(9);
      const under = a.filter(
        (s) => s.sector === sector || s.sector === sector + 1,
      );
      for (const [i, p] of platforms.entries()) {
        expect(p.y).toBeGreaterThan(2);
        for (const s of under)
          if (s.x + s.w > p.x && s.x < p.x + p.w)
            expect(s.y - p.y).toBeGreaterThanOrEqual(3);
        if (i) {
          const prev = platforms[i - 1];
          expect(Math.abs(p.y - prev.y)).toBeLessThanOrEqual(3);
          expect(p.x - prev.x - prev.w).toBeLessThanOrEqual(5);
        }
      }
    }
    expect(rooms.length).toBe(16);
    expect(rooms.filter((r) => r.code === "U").length).toBeGreaterThanOrEqual(
      2,
    );
    expect(rooms.filter((r) => r.code === "D").length).toBeGreaterThanOrEqual(
      2,
    );
    expect(
      rooms.flatMap((r) => r.props).filter((p) => p.type === 1),
    ).toHaveLength(3);
    for (const room of rooms) {
      const key = room.code + room.width;
      let result = checked.get(key);
      if (!result) {
        result = paths(room);
        checked.set(key, result);
      }
      expect(result.through, key + " entrada").toBe(true);
      expect(result.reverse, key + " vuelta").toBe(true);
      if (["U", "D"].includes(room.code))
        expect(result.straight, key + " retroceso").toBe(false);
      if (["L", "R", "B"].includes(room.code)) {
        expect(result.bothRoutes, key + " pasos").toBe(true);
        expect(result.pockets, key + " recovecos").toBe(true);
      }
    }

    expect(a.length).toBeGreaterThan(70);
    for (let i = 1; i < a.length; i++) {
      const previous = a[i - 1];
      const room = rooms.find((room) => room.left === previous.x + previous.w);
      if (room) expect(room.entry).toBe(previous.y);
      const p = room ? { x: room.left, y: room.exit, w: room.width } : previous,
        s = a[i],
        rise = (p.y - s.y) * tile,
        gap = (s.x - p.x - p.w) * tile;
      const peak = (jump * jump) / (2 * gravity);
      expect(rise).toBeLessThan(2 * peak - 15);
      expect(gap + 25).toBeLessThan(
        speed * (jump / gravity + Math.sqrt((2 * (2 * peak - rise)) / gravity)),
      );
      expect(s.y).toBeGreaterThan(10);
      expect(s.y).toBeLessThan(height - 12);
    }
  });
test("salto tardío y doble salto", () => {
  const m = new MotionState(),
    v = { x: 0, y: 0 },
    key = [false, false, false, true];
  m.step(0, 0.016, [], true, v);
  expect(m.step(80, 0.016, key, false, v)).toBe(true);
  m.step(96, 0.016, [], false, v);
  expect(v.y).toBe(-180);
  expect(m.step(145, 0.016, key, false, v)).toBe(true);
  m.step(200, 0.016, [], false, v);
  expect(m.step(245, 0.016, key, false, v)).toBe(false);
  expect(m.step(280, 0.016, key, true, v)).toBe(true);
});
test("munición y cambio", () => {
  const ammo = weapons.map((w) => w.cap);
  for (let i = 1; i < 8; i++) {
    expect(cycle(ammo, 0)).toBe(i);
    while (ammo[i] > 1) expect(consume(ammo, i)).toBe(i);
    expect(consume(ammo, i)).toBe(0);
  }
  expect(cycle(ammo, 0)).toBe(0);
});
test("mando", () =>
  expect(
    buttons({ axes: [-1, 0], buttons: [{ pressed: true }] } as Gamepad).slice(
      0,
      4,
    ),
  ).toEqual([true, false, false, true]));
