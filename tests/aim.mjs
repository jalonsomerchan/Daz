import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 540 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.URL || "http://127.0.0.1:5176");
  await page.getByText("Jugar").click();
  await page
    .getByLabel("Apuntar arriba", { exact: true })
    .waitFor({ timeout: 5000 });
  const rect = await page.getByLabel("Disparar", { exact: true }).boundingBox();
  const client = await page.context().newCDPSession(page);
  const finger = (type, x, y) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
    });
  await finger("touchStart", rect.x + rect.width / 2, rect.y + rect.height / 2);
  await finger("touchMove", rect.x - 40, rect.y - 40);
  await page.waitForFunction(
    async () => (await import("/src/controls.ts")).fireDrag.x === -1,
    null,
    { timeout: 2500 },
  );
  await page.screenshot({ path: "/tmp/daz-aim.png" });
  await finger("touchEnd");
  await page.waitForFunction(
    async () => !(await import("/src/controls.ts")).fireDrag.y,
    null,
    { timeout: 2500 },
  );
  await page.reload();
  await page.waitForSelector("nav");
  await page.evaluate(async () => {
    const { launch } = await import("/src/game.ts");
    const { fresh } = await import("/src/store.ts");
    const { held } = await import(
      performance
        .getEntriesByType("resource")
        .find((entry) => entry.name.includes("/src/controls.ts")).name
    );
    const root = document.createElement("div");
    document.body.appendChild(root);
    held.add("ArrowUp");
    held.add("KeyX");
    await new Promise((resolve, reject) => {
      const alarm = setTimeout(() => reject(Error("timeout")), 5000);
      let stage = 0;
      const game = launch(
        root,
        fresh(),
        false,
        () => {
          const scene = game.scene.scenes[0];
          if (!stage && scene.p.body.blocked.down) {
            if (!scene.shots.some((s) => s.vx === 0 && s.vy < 0))
              return reject(Error("vertical"));
            held.add("Space");
            held.add("ArrowRight");
            stage = 1;
          } else if (
            stage === 1 &&
            scene.cameras.main.followOffset.y < 25 &&
            scene.shots.some((s) => s.vx > 0 && s.vy < 0)
          ) {
            held.clear();
            stage = 2;
          } else if (
            stage === 2 &&
            scene.p.body.blocked.down &&
            scene.cameras.main.followOffset.y > 33
          ) {
            clearTimeout(alarm);
            game.destroy(true);
            resolve();
          }
        },
        () => {},
        () => {},
      );
    });
  });
  assert.deepEqual(errors, []);
  console.log(
    "Gestos, disparo vertical, diagonal, salto y recuperación de cámara OK",
  );
} finally {
  await browser.close();
}
