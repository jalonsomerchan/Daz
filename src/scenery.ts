import type Phaser from "phaser";
import { tile as T } from "./maps";
import { view } from "./display";

// A cool atmospheric veil separates distant scenery from the collision plane.
// Bright skies need more attenuation than mines or indoor scenes.
export const atmosphere = [
  { color: 0x0c344a, opacity: 0.73, rim: 0xffe780 },
  { color: 0x183e67, opacity: 0.71, rim: 0xffedb2 },
  { color: 0x161b38, opacity: 0.84, rim: 0xffc777 },
  { color: 0x112341, opacity: 0.62, rim: 0xc2fa70 },
  { color: 0x22436a, opacity: 0.65, rim: 0xf2ffff },
  { color: 0x43304f, opacity: 0.71, rim: 0xffe197 },
  { color: 0x182444, opacity: 0.75, rim: 0x91ffff },
  { color: 0x132744, opacity: 0.74, rim: 0xa9fff5 },
  { color: 0x291937, opacity: 0.74, rim: 0xffba57 },
  { color: 0x181831, opacity: 0.78, rim: 0xffde80 },
];

export function loadScenery(load: Phaser.Loader.LoaderPlugin, world: number) {
  const sheet = (key: string, frameWidth: number, frameHeight: number) => {
    load.spritesheet(key, `/art/${world}/${key}.png`, {
      frameWidth,
      frameHeight,
    });
  };
  sheet("terrain", 384, 192);
  sheet("pillar", 48, 192);
  sheet("deck", 192, 48);
  sheet("props", 96, 96);
}
type Layer = "terrain" | "deck" | "props" | "pillar";
type Piece = {
  key: Layer;
  frame: number;
  x: number;
  y: number;
  width: number;
  height: number;
  alpha: number;
  flip: boolean;
  depth: number;
  cut?: number;
};
type Place = (piece: Piece) => void;
export type Role = "field" | "ledge" | "gallery" | "bridge" | "arena";

// Coordinates are logical pixels. The physical geometry remains in the tilemap.
export function paintSurface(
  place: Place,
  level: number,
  x: number,
  y: number,
  len: number,
  depth: number,
  role: Role,
) {
  const seed = x * 7 + y * 13 + level * 17;
  const left = x * T,
    top = y * T;
  if (depth === 1) {
    const frame =
      role === "bridge" ? 1 : role === "gallery" ? (level + y) % 2 : seed % 3;
    // Leaves and sprouts extend above the load-bearing edge of these decks.
    const overhang =
      frame === 0 && [0, 3, 5].includes(Math.floor(level / 6)) ? 5 : 0;
    const count = Math.max(1, Math.round(len / 5));
    for (let i = 0; i < count; i++) {
      const start = Math.round((i * len) / count),
        end = Math.round(((i + 1) * len) / count);
      place({
        key: "deck",
        frame,
        x: left + start * T,
        y: top - overhang,
        width: (end - start) * T,
        height: T + overhang,
        alpha: 1,
        depth: 0,
        flip: false,
      });
    }
    return;
  }
  if (len === 1) {
    const frame = seed % 3;
    for (let j = 0; j < depth; j += 4) {
      place({
        key: "pillar",
        frame,
        x: left,
        y: top + j * T,
        width: T,
        height: 4 * T,
        cut: Math.min(4, depth - j) * T,
        alpha: 1,
        depth: 0.3,
        flip: false,
      });
    }
    return;
  }
  const face =
    role === "gallery"
      ? 2
      : role === "arena"
        ? 0
        : seed % 5 === 0
          ? 2
          : seed % 3 === 0
            ? 1
            : 0;
  const chunks = Math.max(1, Math.round(len / 8));
  for (let i = 0; i < chunks; i++) {
    const start = Math.round((i * len) / chunks),
      end = Math.round(((i + 1) * len) / chunks);
    for (let j = 0; j < depth; j += 4) {
      place({
        key: "terrain",
        frame: j === 0 ? face : 3 + face,
        x: left + start * T,
        y: top + j * T,
        width: (end - start) * T,
        height: 4 * T,
        cut: Math.min(4, depth - j) * T,
        alpha: 1,
        depth: 0,
        flip: (i + seed) % 2 === 1,
      });
    }
  }
  // Dress only solid ground. Keep shafts, pickups, and the player's silhouette clear.
  if (depth < 4 || len < 5) return;
  const prop = (at: number, frame: number, size: number) => {
    place({
      key: "props",
      frame,
      x: Math.round(left + at * T - size / 2),
      y: top - size + 2,
      width: size,
      height: size,
      alpha: 0.94,
      depth: -0.2,
      flip: seed % 2 === 0,
    });
  };
  if (role === "arena") {
    prop(1.6, 3, 62);
    prop(len - 1.6, 2, 42);
    return;
  }
  if (x === 0) {
    prop(4.6, [1, 2, 0, 3, 1][level % 6], 39);
    prop(5.6, level % 2, 22);
    prop(16.65, [3, 0, 2, 1, 2][level % 6], 58);
    return;
  }
  if (role === "gallery") {
    for (let a = 7; a < len - 4; a += 11)
      prop(a, (seed + a) % 4, 32 + (a % 3) * 7);
    return;
  }
  const right = seed % 2 === 1;
  const anchor = right ? len - 1.4 : 1.4;
  const kind = (seed + Math.floor(x / 5)) % 4;
  prop(anchor, kind, [25, 35, 41, 54][kind]);
  if (len >= 10) {
    prop(right ? 1.6 : len - 1.6, (kind + 2) % 4, 32);
    if (len >= 14) prop(anchor + (right ? -1 : 1), (kind + 1) % 2, 24);
  }
}

// Index by screen-sized strips. Only the visible strips acquire Phaser images.
export class Scenery {
  private strips = new Map<number, Piece[]>();
  private pool: Phaser.GameObjects.Image[] = [];
  private last = "";
  private rims: Phaser.GameObjects.Graphics;
  private scene: Phaser.Scene;
  private id: number;
  constructor(scene: Phaser.Scene, id: number) {
    this.scene = scene;
    this.id = id;
    this.rims = scene.add.graphics().setDepth(0.4);
  }
  add = (piece: Piece) => {
    const strip = Math.floor(piece.x / view.width);
    const list = this.strips.get(strip) ?? [];
    list.push(piece);
    this.strips.set(strip, list);
  };
  floor(x: number, y: number, len: number, depth: number, role: Role) {
    paintSurface(this.add, this.id, x, y, len, depth, role);
  }
  show(x: number, y: number) {
    const col = Math.floor(x / view.width),
      row = Math.floor(y / view.height);
    const key = col + "," + row;
    if (key === this.last) return;
    this.last = key;
    let used = 0;
    const edge = this.rims.clear();
    const rim = atmosphere[Math.floor(this.id / 6)].rim;
    for (let i = col - 1; i <= col + 2; i++) {
      for (const p of this.strips.get(i) ?? []) {
        if (
          p.y + p.height < (row - 1) * view.height ||
          p.y > (row + 3) * view.height
        )
          continue;
        if (p.key === "terrain" && p.frame < 3) {
          edge.fillStyle(0x0e1224, 0.93).fillRect(p.x, p.y - 1.5, p.width, 2);
          edge.fillStyle(rim, 0.83).fillRect(p.x, p.y + 0.5, p.width, 1);
        }
        const image = (this.pool[used] ??= this.scene.add
          .image(0, 0, p.key, p.frame)
          .setOrigin(0));
        used++;
        image
          .setCrop()
          .setTexture(p.key, p.frame)
          .setPosition(p.x, p.y)
          .setDisplaySize(p.width, p.height)
          .setDepth(p.depth)
          .setFlipX(p.flip)
          .setAlpha(p.alpha)
          .setVisible(true);
        if (p.cut && p.cut < p.height)
          image.setCrop(
            0,
            0,
            image.width,
            Math.round((image.height * p.cut) / p.height),
          );
      }
    }
    for (let i = used; i < this.pool.length; i++)
      this.pool[i].setVisible(false);
  }
}
