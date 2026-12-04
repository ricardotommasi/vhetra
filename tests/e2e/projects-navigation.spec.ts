import { expect, test } from "@playwright/test";

test("project arrows keep their direction across repeated complete revolutions", async ({ page }) => {
  await page.goto("/es#proyectos");
  const ring = page.locator(".orbit-ring");
  const angle = () => ring.evaluate((element) => parseFloat(element.style.transform.slice(8)));
  await expect.poll(angle).toBe(0);
  const count = await page.locator(".orbit-tile").count();
  for (let index = 1; index <= count + 2; index++) {
    await page.locator(".orbit-controls button").last().click();
    await expect.poll(angle).toBeCloseTo(-index * 360 / count);
  }
  await page.locator(".orbit-controls button").first().click();
  await expect.poll(angle).toBeCloseTo(-(count + 1) * 360 / count);
});

test("trackpad pans the ring and vertical scrolling completes a revolution before leaving", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto("/es#proyectos");
  const ring = page.locator(".orbit-ring");
  const angle = () => ring.evaluate((element) => parseFloat(element.style.transform.slice(8)));
  await expect.poll(angle).toBe(0);
  await page.locator(".orbit-stage").dispatchEvent("wheel", { deltaX: 100, deltaY: 2 });
  await expect.poll(angle).toBeCloseTo(-22);
  for (let index = 1; index <= 8; index++) {
    await page.locator("#deck-panel-proyectos").dispatchEvent("wheel", { deltaY: 100 });
    await expect.poll(angle).toBeCloseTo(-22 - index * 45);
    await expect(page).toHaveURL(/#proyectos$/);
    await page.waitForTimeout(1000);
  }
  await page.locator("#deck-panel-proyectos").dispatchEvent("wheel", { deltaY: 100 });
  await expect(page).toHaveURL(/#filosofia$/);
});

for (const size of [540, 768, 900, 1024]) {
  test(`square projects fit without scrolling at ${size}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: size, height: size });
    await page.goto("/es#proyectos");
    const content = page.locator("#deck-panel-proyectos");
    await expect(content).toBeVisible();
    expect(await content.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeLessThanOrEqual(1);
    await expect(page.locator(".orbit-tile")).toHaveCount(10);
    const footer = await page.locator(".orbit-footer").boundingBox();
    expect(footer!.height).toBeLessThan(90);
    expect(footer!.y + footer!.height).toBeLessThan(size);
    await page.screenshot({ path: testInfo.outputPath("square-projects.png") });
  });
}

test("collapsed sections hide their content and the intro leaves after two seconds", async ({ page }) => {
  await page.clock.install();
  await page.goto("/es");
  await expect(page.locator(".section-deck")).toHaveClass(/is-overview/);
  for (const content of await page.locator(".deck-sheet-content").all()) await expect(content).toBeHidden();
  await expect(page.locator(".deck-hero-background")).toHaveCount(0);
  await page.clock.fastForward(2100);
  await expect(page).toHaveURL(/#inicio$/);
});
