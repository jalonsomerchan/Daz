import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  await page.goto(process.env.URL || "http://127.0.0.1:5176");
  await page.getByText("Jugar").click();
  await page.getByLabel("Pausa", { exact: true }).waitFor();
  for (const [width, height, zoom] of [
    [1280, 720, 3],
    [844, 390, 2],
    [1920, 1080, 4],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(650);
    const canvas = page.locator("canvas");
    const dimensions = await canvas.evaluate((c) => [c.width, c.height]);
    assert.deepEqual(dimensions, [480 * zoom, 270 * zoom]);
    const bounds = await canvas.boundingBox();
    assert.ok(Math.abs(bounds.width - Math.min(width, (height * 16) / 9)) < 2);
    await page.screenshot({ path: "/tmp/daz-" + width + ".png" });
  }
} finally {
  await browser.close();
}
