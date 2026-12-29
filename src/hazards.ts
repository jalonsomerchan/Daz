import type Phaser from "phaser";
type Trap = {
  sprite: Phaser.GameObjects.Sprite;
  x: number;
  y: number;
  offset: number;
};
export class Hazards {
  traps: Trap[] = [];
  add(scene: Phaser.Scene, x: number, y: number, offset: number) {
    const sprite = scene.add
      .sprite(x, y, "props", 5)
      .setDisplaySize(29, 29)
      .setDepth(3);
    this.traps.push({ sprite, x, y, offset });
  }
  update(
    w: number,
    t: number,
    p: Phaser.Physics.Arcade.Sprite,
    hurt: () => void,
  ) {
    for (const { sprite: s, x, y, offset } of this.traps) {
      if (Math.abs(p.x - x) > 390) continue;
      const u = (t / 3000 + offset * 0.17) % 1;
      s.setAlpha(u < 0.25 ? 0.3 + u * 2 : 1);
      if ([1, 3].includes(w)) {
        s.y =
          y -
          13 -
          Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.25) * 2))) * 106;
      } else if ([4, 8].includes(w)) {
        s.y = y - 180 + Math.max(0, u - 0.25) * 310;
        s.angle = u * 400;
        if (u < 0.25) s.y = y - 14;
      } else if ([2, 6].includes(w)) {
        s.y = y - 14;
        s.x = x + Math.sin(u * Math.PI * 2) * 76;
      } else if (w === 7 || w === 9) {
        s.y = y - 14;
        s.setDisplaySize(18, u > 0.3 && u < 0.65 ? 84 : 15);
      } else {
        s.y = y - 14;
      }
      if (
        u > 0.25 &&
        Math.abs(p.x - s.x) < 18 &&
        Math.abs(p.y - s.y) < s.displayHeight / 2 + 12
      )
        hurt();
    }
  }
}
