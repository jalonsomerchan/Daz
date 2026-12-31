import { chromium } from "playwright";
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    if (errors.length < 3) console.error(e.message);
  });
  await page.goto(process.env.URL || "http://127.0.0.1:5176");
  await page.waitForSelector("nav");
  await page.evaluate(async () => {
    const { save, restore, fresh, useStore } = await import("/src/store.ts");
    await save({ save: { ...fresh(), checkpoint: 3 } });
    useStore.setState({ save: null });
    await restore();
    if (useStore.getState().save.checkpoint !== 3) throw Error("Dexie");
    await save({ save: null });
  });
  for (let id = 0; id < 60; id++) {
    await page.evaluate(async (id) => {
      const { fresh } = await import("/src/store.ts"),
        { launch } = await import("/src/game.ts");
      const root = document.createElement("div");
      document.body.appendChild(root);
      const r = { ...fresh(), id };
      await new Promise((resolve, reject) => {
        const alarm = setTimeout(() => reject(Error("timeout " + id)), 9000);
        let finishing = false;
        const game = launch(
          root,
          r,
          false,
          () => {
            if (finishing) return;
            const scene = game.scene.scenes[0];
            if (!scene.p.body.blocked.down) return;
            finishing = true;
            if (scene.p.y < 2370 || scene.p.y > 2382)
              reject(Error("suelo " + id));
            if (
              scene.items.filter((i) => i.type === 1).length !==
              (id % 6 === 5 ? 0 : 3)
            )
              reject(Error("secretos " + id));
            if (id % 6 === 5) {
              const m = scene.mobs[0];
              scene.t = 100;
              scene.hit(m, 2);
              if (m.hp !== m.max) reject(Error("escudo"));
              for (let i = 0; i < 60 && m.hp > 0; i++) {
                const phase =
                  m.hp / m.max < 0.33 ? 3 : m.hp / m.max < 0.67 ? 2 : 1;
                scene.t = (4000 - phase * 450) * 0.8;
                scene.hit(m, 2);
              }
            } else {
              const ids = new Set(scene.mobs.map((m) => m.type));
              if (
                ids.size < 12 ||
                !scene.mobs.some((m) => m.s.texture.key === "land") ||
                !scene.mobs.some((m) => m.s.texture.key === "air")
              )
                reject(Error("reparto " + id));
              const portal = scene.items.find((i) => i.type === 15).s;
              scene.p.setPosition(portal.x, portal.y - 22);
            }
            scene.time.timeScale = 10;
          },
          (win) => {
            clearTimeout(alarm);
            if (!win || r.stars < 1) reject(Error("victoria " + id));
            game.destroy(true);
            setTimeout(() => {
              root.remove();
              resolve();
            }, 80);
          },
          () => {},
        );
      });
    }, id);
    if (id % 6 === 5) console.log("Mundo", 1 + Math.floor(id / 6), "OK");
  }
  if (errors.length) throw Error(errors[0]);
} finally {
  await browser.close();
}
