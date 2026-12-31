import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e.stack?.slice(0, 320));
    errors.push(e.message);
  });
  await page.goto(process.env.URL || "http://127.0.0.1:5176");
  await page.waitForSelector("nav");
  const shots = [];
  for (let id = 0; id < 60; id += 6) {
    await page.evaluate(async (id) => {
      const { fresh } = await import("/src/store.ts");
      const { launch } = await import("/src/game.ts");
      const root = document.createElement("main");
      root.style.zIndex = 100;
      document.body.appendChild(root);
      window.game = launch(
        root,
        { ...fresh(), id },
        false,
        () => {},
        () => {},
        () => {},
      );
    }, id);
    await page.waitForFunction(
      () => window.game.scene.scenes[0]?.p?.body?.blocked.down,
      null,
      { timeout: 9000 },
    );
    const count = await page.evaluate(() => {
      const scene = game.scene.scenes[0];
      if (!scene.textures.exists("air") || !scene.textures.exists("land"))
        throw Error("Faltan sprites");
      return new Set(scene.mobs.map((m) => m.type)).size;
    });
    console.log(id, count);
    assert.ok(count >= 12);
    await page.waitForFunction(() => window.game.scene.scenes[0].t > 1100);
    shots.push((await page.screenshot()).toString("base64"));
    if (id === 0) {
      await page.evaluate(() => {
        const scene = game.scene.scenes[0],
          m = scene.mobs[0];
        scene.p.setPosition(m.x - 158, m.y - 6);
        scene.cameras.main.centerOn(m.x - 103, m.y - 36);
      });
      await page.waitForTimeout(210);
      await page.screenshot({ path: "/tmp/daz-encounter.png" });
    }
    await page.evaluate(() => {
      game.destroy(true);
      document.querySelector("main:last-of-type").remove();
    });
    await page.waitForTimeout(100);
  }
  await page.setViewportSize({ width: 800, height: 1125 });
  await page.setContent(
    "<style>body{display:grid;grid-template-columns:1fr 1fr;margin:0}img{width:400px;height:225px}</style>" +
      shots.map((s) => '<img src="data:image/png;base64,' + s + '">').join(""),
  );
  await page.screenshot({ path: "/tmp/daz-contrast.png" });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
