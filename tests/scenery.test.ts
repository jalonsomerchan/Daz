import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { levels, terrain, tile } from "../src/maps";
import { paintSurface } from "../src/scenery";

test("los diez mundos tienen sus propios atlas completos", () => {
  for (let i = 0; i < 10; i++)
    for (const [name, w, h] of [
      ["terrain", 2304, 192],
      ["props", 576, 96],
      ["deck", 576, 48],
      ["pillar", 144, 192],
    ] as const) {
      const png = readFileSync("public/art/" + i + "/" + name + ".png");
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([w, h]);
    }
});
test("las superficies visibles cubren las colisiones en los 60 mapas", () => {
  for (const [id, level] of levels.entries()) {
    const { rooms, spans, bridges } = terrain(level);
    const sections = [
      ...spans.map((s) => ({ ...s, depth: 12 })),
      ...rooms.flatMap((r) => r.floors),
      ...bridges.flatMap((b) => b.platforms.map((p) => ({ ...p, depth: 1 }))),
    ];
    for (const { x, y, w, depth } of sections) {
      let area = 0;
      paintSurface(
        (p) => {
          if (p.key !== "props")
            area +=
              p.width * ((p.cut ?? p.height) - Math.max(0, y * tile - p.y));
        },
        id,
        x,
        y,
        w,
        depth,
        "field",
      );
      if (area !== tile * tile * w * depth)
        throw Error(level.title + " " + x + "," + y);
    }
  }
});
