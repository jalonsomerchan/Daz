import type { Junction } from "../src/junctions";
import { tile } from "../src/maps";
import { gravity, jump, speed } from "../src/movement";

// Rasterize the actual solid rectangles. Search foot positions, checking
// approximate clearance over parabolic arcs within the double jump envelope.
export function paths(room: Junction) {
  const W = room.width,
    base = room.base;
  const rock = new Set<number>();
  for (const f of room.floors)
    for (let x = f.x - room.left; x < f.x - room.left + f.w; x++)
      for (let y = f.y - base; y < f.y - base + f.depth; y++)
        rock.add(y * 128 + x);
  const solid = (x: number, y: number) => rock.has(y * 128 + x);
  const nodes: { x: number; y: number }[] = [];
  for (let x = 0; x < W; x++)
    for (let y = -42; y <= 0; y++)
      if (solid(x, y) && !solid(x, y - 1) && !solid(x, y - 2))
        nodes.push({ x, y });
  function arc(a: (typeof nodes)[number], b: (typeof nodes)[number]) {
    const dx = b.x - a.x,
      dy = b.y - a.y;
    if (Math.abs(dx) > 9 || dy < -5 || dy > 7) return false;
    if (Math.abs(dx) === 1 && !dy) return true;
    for (const height of [0.8, 2, 3.35, 4.7, 6.1]) {
      if (height + dy < 0 || height * tile > jump * jump / gravity) continue;
      const duration =
        Math.sqrt((2 * height * tile) / gravity) +
        Math.sqrt((2 * (height + dy) * tile) / gravity);
      if (Math.abs(dx) * tile > duration * speed) continue;
      const peak =
        Math.sqrt(height) / (Math.sqrt(height) + Math.sqrt(height + dy));
      let valid = true;
      for (let j = 1; j < 24 && valid; j++) {
        const t = j / 24;
        const y =
          a.y -
          height +
          (t < peak
            ? height * (1 - t / peak) ** 2
            : (height + dy) * ((t - peak) / (1 - peak)) ** 2);
        const x = a.x + 0.5 + dx * t;
        for (let u = Math.floor(x - 0.47); u <= Math.floor(x + 0.47); u++)
          for (let v = Math.floor(y - 1.5); v < y - 0.001; v++)
            if (solid(u, v)) valid = false;
      }
      if (valid) return true;
    }
    return false;
  }
  const entry = nodes.find((n) => n.x === 0 && n.y === room.entry - base)!;
  const end = nodes.find((n) => n.x === W - 1 && n.y === room.exit - base)!;
  const edges = nodes.map((n) => nodes.filter((other) => arc(n, other)));
  function visit(from: typeof entry, forwardsOnly = false) {
    const seen = new Set([from]);
    for (const n of seen)
      for (const to of edges[nodes.indexOf(n)])
        if (!forwardsOnly || to.x >= n.x) seen.add(to);
    return seen;
  }
  const reachable = visit(entry),
    back = visit(end);
  return {
    through: reachable.has(end),
    reverse: back.has(entry),
    straight: visit(entry, true).has(end),
    bothRoutes:
      reachable.has(
        nodes.find((n) => n.x === Math.floor(W / 2) && n.y === 0)!,
      ) &&
      reachable.has(
        nodes.find(
          (n) => n.x === Math.floor(W / 2) && n.y === room.entry - base,
        )!,
      ),
    pockets: [2, W - 3].every((x) =>
      reachable.has(nodes.find((n) => n.x === x && n.y === 0)!),
    ),
  };
}
