import { chromium } from "playwright";
const b = await chromium.launch();
try {
  const p = await b.newPage({ viewport: { width: 1080, height: 620 } });
  p.on("pageerror", (e) => console.log(e.stack?.slice(0, 600)));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  await p.goto(process.env.URL || "http://127.0.0.1:5176");
  await p.waitForTimeout(1400);
  await p.screenshot({ path: "/tmp/title.png" });
  await p.getByText("Jugar").click({ timeout: 3000 });
  await p.waitForTimeout(2600);
  await p.screenshot({ path: "/tmp/game.png" });
  await p.keyboard.down("ArrowRight");
  await p.keyboard.down("x");
  await p.waitForTimeout(2100);
  await p.screenshot({ path: "/tmp/run.png" });
  await p.keyboard.up("ArrowRight");
  await p.keyboard.up("x");
  await p.keyboard.press("Escape");
  await p.getByText("Pausa", { exact: true }).waitFor({ timeout: 2000 });
  await p.getByText("Continuar", { exact: true }).click();
  await p.waitForTimeout(300);
  await p.getByLabel("Pausa", { exact: true }).click({ timeout: 2000 });
  await p.getByText("Volver al inicio").click();
  await p.getByText("Mapa de mundos").click();
  await p
    .getByText("Senda esmeralda", { exact: false })
    .waitFor({ timeout: 2000 });
} finally {
  await b.close();
}
