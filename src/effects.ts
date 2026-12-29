import Phaser from "phaser";
export class Sparks {
  pool: Phaser.GameObjects.Rectangle[] = [];
  emit(scene: Phaser.Scene, x: number, y: number, color: number, count = 7) {
    for (let i = 0; i < count; i++) {
      let dot = this.pool.find((s) => !s.active);
      if (!dot) {
        dot = scene.add.rectangle(0, 0, 3, 3).setDepth(9);
        this.pool.push(dot);
      }
      dot
        .setActive(true)
        .setVisible(true)
        .setPosition(x, y)
        .setAlpha(1)
        .setFillStyle(color);
      const theta = (i * 2 * Math.PI) / count;
      scene.tweens.add({
        targets: dot,
        x: x + Math.cos(theta) * (15 + i),
        y: y + Math.sin(theta) * (15 + i),
        alpha: 0,
        duration: 190,
        onComplete: () => dot?.setActive(false).setVisible(false),
      });
    }
  }
}
