export type JunctionCode = "U" | "D" | "A" | "V" | "L" | "R" | "B";
export type JunctionSpec = [sector: number, code: JunctionCode, width: number];
export type Surface = { x: number; y: number; w: number; depth: number };
export type Prop = { x: number; y: number; type: number; size: number };
export type Junction = ReturnType<typeof junction>;

// Coordinates in tiles, with y increasing downwards. A shaft is open in
// both directions. Its alternating ledges never span the full opening.
export function junction(
  [sector, code, width]: JunctionSpec,
  left: number,
  entry: number,
) {
  const floors: Surface[] = [],
    props: Prop[] = [],
    enemies: { x: number; y: number; type: number }[] = [],
    signs: { x: number; y: number; angle: number }[] = [];
  const height = 12;
  const floor = (x: number, y: number, w: number, depth = 1) =>
    floors.push({ x: left + x, y, w, depth });
  const item = (x: number, y: number, type = 0, size = 16) =>
    props.push({ x: left + x, y, type, size });
  const guard = (x: number, y: number, type: number) =>
    enemies.push({ x: left + x, y, type });
  const sign = (x: number, y: number, angle: number) =>
    signs.push({ x: left + x, y: y - 2.3, angle });
  const shaft = (x: number, bottom: number, outerRight: boolean) => {
    for (let i = 1; i <= 3; i++) {
      const at = x + ((i % 2 === 1) === outerRight ? 6 : 0);
      floor(at, bottom - 3 * i, 4);
      item(at + 2, bottom - 3 * i - 0.45);
    }
  };
  const mid = Math.floor(width / 2);
  let exit = entry,
    base = entry;
  if (code === "U" || code === "D") {
    const up = code === "U";
    exit = entry + (up ? -2 : 2) * height;
    const top = Math.min(entry, exit),
      middle = top + height;
    base = top + height * 2;
    floor(0, base, width, 6);
    floor(up ? 0 : 10, middle, width - 10, 2);
    floor(up ? 10 : 0, top, width - 10, 2);
    // Seal the ends of the middle gallery, leaving opposing shafts.
    if (up) {
      floor(0, top - 12, 1, 25);
      floor(width - 1, top, 1, 24);
    } else {
      floor(0, top, 1, 24);
      floor(width - 1, top - 14, 1, 28);
    }
    shaft(width - 11, up ? base : middle, true);
    shaft(1, up ? middle : base, false);
    sign(width - 6, entry, up ? -90 : 90);
    sign(width - 14, middle, 180);
    sign(6, middle, up ? -90 : 90);
    sign(14, exit, 0);
    // A low passage or a two-jump crossing on the return gallery.
    const length = width - 30;
    floor(15, middle - 4, length, 1);
    floor(mid - 2, middle - 2, 4, 1);
    item(mid, middle - 4, 3, 25);
    item(mid - 5, middle, 6, 40);
    for (let i = 16; i < width - 15; i += 3) item(i, middle - 4.5);
    guard(mid, entry, sector % 2 ? 3 : 0);
    guard(mid + 3, exit, 4);
    for (const y of [entry, exit]) {
      for (let i = 6; i < width - 6; i += 4) item(i, y - 1.6);
      if (width >= 50) {
        floor(mid - 7, y - 3, 5);
        floor(mid + 2, y - 6, 6);
        item(mid + 5, y - 6, 2, 21);
      }
    }
  } else if (code === "A" || code === "V") {
    const up = code === "A";
    exit = entry + (up ? -height : height);
    const top = Math.min(entry, exit);
    base = top + height;
    const x = mid - 5;
    floor(0, base, width, 5);
    floor(up ? x + 10 : 0, top, up ? width - x - 10 : x, 2);
    floor(up ? width - 1 : 0, top, 1, height);
    shaft(x, base, !up);
    sign(mid, entry, up ? -90 : 90);
    sign(width - 3, exit, 0);
    // Reversing under the overhang leads to a supply cache.
    item(up ? width - 3 : 3, base, 3, 28);
    item(up ? width - 5 : 5, base, 6, 40);
    if (width >= 30) guard(up ? 4 : width - 4, base, 5);
  } else {
    // Two independent entrances to the tunnels. Leave the cross passages
    // open so a player arriving from either direction can climb out.
    base = entry + height;
    floor(0, base, width, 6);
    floor(0, entry, 12, 2);
    floor(width - 12, entry, 12, 2);
    floor(22, entry, width - 44, 2);
    floor(0, entry, 1, height);
    floor(width - 1, entry, 1, height);
    shaft(12, base, true);
    shaft(width - 22, base, false);
    for (const at of [12, width - 22]) {
      floor(at + 3, entry - 2, 4);
      item(at + 5, entry - 2.5);
      for (let i = 1; i <= 3; i++) item(at + 5, entry + 3 * i);
    }
    const right = code === "R";
    const mirror = (x: number) => (right ? width - x : x);
    for (const side of [0, width - 12]) {
      floor(side, base - 5, 12, 2);
      floor(side + 4, base - 4, 4, 2);
    }
    // Both blind passages have a narrow crawl space and a breakable seal.
    for (const pos of [10, width - 10]) {
      item(pos, base, 6, 46);
      item(pos, base - 1.9, 6, 27);
    }
    item(mirror(2.5), base, code === "B" ? 3 : 1, 28);
    item(mirror(width - 2.5), base, 2, 22);
    for (let i = 23; i < width - 22; i += 3) item(i, base - 1);
    guard(mid, base, 3);
    guard(mid, entry, sector % 2 ? 1 : 4);
    if (width >= 64) {
      floor(mid - 9, entry - 3, 5);
      floor(mid, entry - 6, 7);
      item(mid + 3, entry - 6, 3, 25);
      floor(mid - 6, base - 4, 12);
      item(mid, base - 4, 2, 22);
    }
    sign(width - 15, base, -90);
  }
  return {
    sector,
    code,
    left,
    width,
    entry,
    exit,
    base,
    floors,
    props,
    enemies,
    signs,
  };
}
