import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1100, height: 760 },
    hasTouch: true,
  });
  page.setDefaultTimeout(4500);
  await page.goto(process.env.URL || "http://127.0.0.1:5176");
  const openMap = async () => {
    await page.getByText("Mapa de mundos").click();
    await page.getByRole("button", { name: "Fortaleza de Acero" }).click();
  };
  await openMap();
  const card = page.getByRole("button", { name: /Fundición/ });
  const neighbor = page.getByRole("button", { name: /Engranajes/ });
  await card.tap();
  await neighbor.tap();
  for (let n = 0; n < 14; n++) await card.tap();
  assert.match(await card.textContent(), /14\/15/);
  assert.equal(await page.locator("canvas").count(), 0);
  await card.tap();
  await page.getByText("¡Abierto!").waitFor();
  await page.reload();
  await openMap();
  assert.ok(!(await card.evaluate((b) => b.classList.contains("locked"))));
  assert.ok(await neighbor.evaluate((b) => b.classList.contains("locked")));
  await card.click();
  await page.getByLabel("Pausa", { exact: true }).waitFor();
  await page.keyboard.press("Escape");
  await page.getByText("Volver al inicio").click();
  await page.getByText("Jugar").waitFor();
  console.log(
    "15 pulsaciones, persistencia, acceso independiente y progreso de campaña OK",
  );
} finally {
  await browser.close();
}
