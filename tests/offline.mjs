import { chromium } from "playwright";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
  });
  await page.goto(process.env.URL || "http://127.0.0.1:4179");
  await page.evaluate(async () => {
    await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((_, no) => setTimeout(() => no(Error("SW")), 12000)),
    ]);
  });
  await page.context().setOffline(true);
  await page.reload();
  await page.getByText("Jugar").tap({ timeout: 4000 });
  await page.getByLabel("Saltar", { exact: true }).waitFor({ timeout: 5000 });
  await page.getByLabel("Pausa", { exact: true }).tap();
  await page.getByText("Continuar", { exact: true }).waitFor({ timeout: 2000 });
  console.log("Offline y controles táctiles OK");
} finally {
  await browser.close();
}
