import { test, expect } from "vitest";
import { advance, bots, brain, patrolBounds } from "../src/enemies";

const bounds = { range: 85, rise: 110 };
test("las 16 parejas de fotogramas tienen movimiento o ataque propios", () => {
  const paths = new Set<string>();
  for (let id = 16; id < bots.length; id++) {
    const ai = brain(0),
      frames = new Set<number>(),
      samples = [];
    let fired = false,
      warning = false;
    for (let i = 0; i < 300; i++) {
      advance(ai, id, 16, 75, 0, bounds);
      frames.add(ai.pose);
      if (ai.warning) warning = true;
      if (ai.shoot) {
        expect(warning).toBe(true);
        fired = true;
      }
      samples.push([Math.round(ai.x), Math.round(ai.y), ai.pose]);
    }
    expect(frames.size, bots[id].name).toBe(2);
    expect(fired).toBe(Boolean(bots[id].fire));
    paths.add(JSON.stringify(samples));
  }
  expect(paths.size).toBe(16);
});
test("la embestida conserva el objetivo marcado y permite esquivar", () => {
  const ai = brain(0);
  advance(ai, 18, 16, -65, 0, bounds);
  expect(ai.warning).toBe(true);
  for (let i = 0; i < 90; i++) advance(ai, 18, 16, 75, 0, bounds);
  expect(ai.x).toBe(-65);
  expect(ai.warning).toBe(false);
});
test("una plataforma con techo bajo limita el vuelo y la patrulla", () => {
  const room = patrolBounds(
    0,
    0,
    (x, y) => (Math.abs(x) < 60 && y >= 18) || y <= -48,
  );
  expect(room.range).toBe(44);
  expect(room.rise).toBe(28);
  for (let id = 0; id < bots.length; id++) {
    const ai = brain(id);
    for (let i = 0; i < 260; i++) {
      advance(ai, id, 18, 180, 0, room);
      if (
        Math.abs(ai.x) > 44 ||
        ai.y < 0 ||
        ai.y > 28 ||
        !Number.isFinite(ai.x + ai.y)
      )
        throw Error(bots[id].name);
    }
  }
});
