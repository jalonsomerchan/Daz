import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.setDefaultTimeout(7500);
  await page.goto(process.env.URL || "http://127.0.0.1:5176");
  await page.waitForSelector("nav");
  await page.evaluate(async () => {
    const { launch } = await import("/src/game.ts");
    const { fresh } = await import("/src/store.ts");
    const { terrain, levels } = await import("/src/maps.ts");
    const root = document.createElement("main");
    root.style.zIndex = 100;
    document.body.appendChild(root);
    const { rooms } = terrain(levels[0]);
    const run = fresh();
    const game = launch(
      root,
      run,
      false,
      () => {},
      () => {},
      () => {},
    );
    const { held } = await import(
      performance
        .getEntriesByType("resource")
        .find((e) => e.name.includes("/src/controls.ts")).name
    );
    Object.assign(window, { game, rooms, run, held });
  });
  await page.waitForFunction(
    () => window.game.scene.scenes[0]?.p?.body?.blocked.down,
  );
  for (const [code, x, dy] of [
    ["U", 34, 0],
    ["U", 25, -12],
    ["L", 13, 12],
    ["D", 37, 12],
  ]) {
    await page.evaluate(
      ([code, x, dy]) => {
        const room = rooms.find((r) => r.code === code),
          s = game.scene.scenes[0];
        const X = (room.left + x) * 24,
          Y = (room.entry + dy) * 24 - 23;
        s.p.setPosition(X, Y).setVelocity(0);
        s.cameras.main.centerOn(X + 55, Y - 34);
      },
      [code, x, dy],
    );
    await page.waitForTimeout(500);
    await page.screenshot({ path: "/tmp/daz-" + code + x + ".png" });
    assert.equal(await page.evaluate(() => run.lives), 3);
  }
  // Run across the exit gap of a descending shaft. The entry is 12
  // tiles higher, so using the old floor would cost a life here.
  await page.evaluate(() => {
    const room = rooms.find((r) => r.code === "V"),
      s = game.scene.scenes[0];
    s.p
      .setPosition((room.left + room.width - 2) * 24, room.exit * 24 - 23)
      .setVelocity(0);
    held.add("ArrowRight");
  });
  await page.waitForFunction(() => {
    const room = rooms.find((r) => r.code === "V");
    return game.scene.scenes[0].p.x > (room.left + room.width) * 24;
  });
  await page.evaluate(() => held.clear());
  assert.equal(await page.evaluate(() => run.lives), 3);
  await page.evaluate(() => {
    const room = rooms.find((r) => r.code === "L"),
      s = game.scene.scenes[0];
    s.p.setPosition((room.left + 12) * 24, room.base * 24 - 23).setVelocity(0);
    held.add("ArrowLeft");
    held.add("KeyC");
  });
  await page.waitForFunction(() => run.secrets === 1);
  await page.evaluate(() => {
    held.delete("ArrowLeft");
    held.add("ArrowRight");
  });
  await page.waitForFunction(
    () =>
      game.scene.scenes[0].p.x >
      (rooms.find((r) => r.code === "L").left + 13) * 24,
  );
  assert.equal(await page.evaluate(() => run.lives), 3);
  console.log("Galerías superpuestas, rotura de sellos y regreso del túnel OK");
} finally {
  await browser.close();
}
