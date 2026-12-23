import { test, expect } from "@playwright/test";
test("El pingüino baila solo en portada", async ({ page }) => {
  await page.addInitScript(() => {
    const draw = WebGL2RenderingContext.prototype.drawElements;
    let count = 0;
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      document.documentElement.dataset.draw = String(++count);
      return draw.apply(this, args);
    };
  });
  await page.goto("/");
  const bird = page.locator(".mascot.rendered");
  await expect(bird).toBeVisible({ timeout: 20000 });
  const frames = async () =>
    Number(await page.locator("html").getAttribute("data-draw"));
  const initial = await frames();
  await expect.poll(frames).toBeGreaterThan(initial);
  await page.screenshot({ path: "test-results/baile.png" });
  await page
    .locator("#crear")
    .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  await page.waitForTimeout(400);
  const paused = await frames();
  await page.waitForTimeout(450);
  expect(await frames()).toBe(paused);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(frames).toBeGreaterThan(paused);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".mascot canvas")).toHaveCount(0);
  await expect(page.locator(".mascot img")).toBeVisible();
});
