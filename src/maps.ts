import { junction, type Junction, type JunctionSpec } from "./junctions";
export type Level = {
  title: string;
  world: number;
  arena: boolean;
  route: string;
  bridges?: number[];
  legacySlots?: number[];
  junctions?: JunctionSpec[];
};
export const levels = Object.values(
  import.meta.glob<Level>("./levels/*.json", {
    eager: true,
    import: "default",
  }),
);
export const worlds = Object.values(
  import.meta.glob<{ name: string; boss: string; decor: number }>(
    "./worlds/*.json",
    { eager: true, import: "default" },
  ),
);
export const tile = 24;
// Width, rise and gap in tiles. Each sector has a distinct traversal rhythm.
const patterns: Record<string, number[][]> = {
  r: [
    [22, 0, 0],
    [12, -1, 2],
    [18, -2, 3],
    [20, 1, 1],
  ],
  b: [
    [8, 1, 2],
    [6, 2, 3],
    [12, -2, 1],
    [9, 0, 4],
    [12, 1, 2],
  ],
  s: [
    [9, 0, 1],
    [8, 5, 2],
    [7, 2, 3],
    [12, -3, 4],
    [12, -4, 2],
  ],
  c: [
    [16, 0, 0],
    [8, 2, 1],
    [20, 0, 2],
    [12, -2, 1],
  ],
  t: [
    [14, 0, 0],
    [12, 0, 0],
    [9, -1, 1],
    [18, 1, 0],
  ],
  u: [
    [8, 2, 2],
    [8, 3, 2],
    [6, 2, 3],
    [10, 3, 1],
    [8, 2, 2],
  ],
  d: [
    [9, -3, 4],
    [6, -4, 3],
    [16, -2, 2],
    [10, -3, 3],
  ],
  f: [
    [7, 0, 2],
    [5, 2, 3],
    [6, -1, 4],
    [5, 2, 2],
    [8, -3, 4],
    [9, 0, 2],
  ],
  g: [
    [9, 0, 3],
    [10, 2, 2],
    [7, -2, 4],
    [10, 1, 3],
    [8, -1, 3],
  ],
  e: [
    [10, 1, 1],
    [18, 0, 0],
    [6, 2, 3],
    [16, -3, 2],
  ],
  l: [
    [8, 2, 3],
    [10, 3, 2],
    [9, -2, 3],
    [14, -3, 4],
  ],
  a: [
    [18, 0, 1],
    [15, 0, 2],
    [20, 0, 1],
  ],
};
export function terrain(level: Level) {
  const rooms: Junction[] = [];
  let x = 0,
    y = 100;
  const spans = [{ x, y, w: 18, k: "start", j: 0, sector: -1 }];
  x = 18;
  if (!level.arena)
    for (const [sector, k] of [...level.route].entries()) {
      const spec = level.junctions?.find(([at]) => at === sector);
      if (spec) {
        const room = junction(spec, x, y);
        rooms.push(room);
        x += room.width;
        y = room.exit;
      }
      for (const [j, [w, r, g]] of patterns[k].entries()) {
        x += g;
        y -= r;
        spans.push({ x, y, w, k, j, sector });
        x += w;
      }
    }
  spans.push({ x, y, w: level.arena ? 12 : 20, k: "end", j: 0, sector: 20 });
  const min = Math.min(
    ...spans.map((s) => s.y),
    ...rooms.flatMap((r) => r.floors.map((f) => f.y)),
  );
  if (min < 12) throw new Error(level.title + " fuera del mapa " + min);
  const height = Math.max(
    200,
    ...spans.map((s) => s.y + 18),
    ...rooms.map((r) => r.base + 18),
  );
  const bridges = (level.bridges ?? []).map((at) => bridge(spans, at));
  return { spans, rooms, height, bridges };
}

export const layout = (level: Level) => terrain(level).spans;

// A high path spans two whole sectors. Both ramps land inside the sectors;
// the lower route and checkpoint remain accessible from either end.
function bridge(
  spans: { x: number; y: number; w: number; sector: number }[],
  sector: number,
) {
  const below = spans.filter(
    (s) => s.sector === sector || s.sector === sector + 1,
  );
  const first = below[0],
    last = below.at(-1)!;
  const left = first.x + 2,
    right = last.x + last.w - 6;
  const count = Math.ceil((right - left) / 9);
  const summit = Math.min(...below.map((s) => s.y)) - 12;
  const platforms = Array.from({ length: count + 1 }, (_, i) => {
    const x = left + Math.round((i * (right - left)) / count);
    const y = Math.max(
      first.y - 3 * (i + 1),
      last.y - 3 * (count - i + 1),
      summit + Math.round(1.5 * Math.sin(i + sector)),
    );
    return { x, y, w: i === 0 || i === count ? 4 : 5 + (i % 2) };
  });
  return { sector, platforms };
}
