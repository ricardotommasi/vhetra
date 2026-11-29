import { expect, test, type Page } from "@playwright/test";

async function wheel(page: Page, deltaY: number) {
  await page.locator(".is-active .deck-sheet-content").dispatchEvent("wheel", { deltaY });
}

async function nextGesture(page: Page) {
  // Allow the dial animation and the previous wheel gesture to settle.
  await page.waitForTimeout(1000);
}

test("wheel advances principles before leaving philosophy and supports reverse navigation", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es#filosofia");
  const tabs = page.locator("#filosofia").getByRole("tab");
  await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
  await wheel(page, 100);
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  // Momentum from the same gesture must not skip another principle.
  await wheel(page, 40);
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await nextGesture(page);
  await wheel(page, 100);
  await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true");
  await nextGesture(page);
  await wheel(page, 100);
  await expect(page).toHaveURL(/#contacto$/);
  await nextGesture(page);
  await wheel(page, -100);
  await expect(page).toHaveURL(/#filosofia$/);
  await nextGesture(page);
  await wheel(page, -100);
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await nextGesture(page);
  await wheel(page, -100);
  await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
  await nextGesture(page);
  await wheel(page, -100);
  await expect(page).toHaveURL(/#proyectos$/);
});

test("scrollable sheets keep native scrolling until their boundary", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/es#contacto");
  const content = page.locator("#deck-panel-contacto");
  await expect(content).toBeVisible();
  await content.evaluate((element) => { element.scrollTop = 40; });
  expect(await content.evaluate((element) => element.scrollTop)).toBeGreaterThan(2);
  await wheel(page, -20);
  await expect(page).toHaveURL(/#contacto$/);
  await content.evaluate((element) => { element.scrollTop = 0; });
  await wheel(page, -100);
  await expect(page).toHaveURL(/#filosofia$/);
});

test("non-scrollable sheets advance and horizontal or zoom gestures are ignored", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es#servicios");
  const content = page.locator("#deck-panel-servicios");
  await expect(content).toBeVisible();
  await content.dispatchEvent("wheel", { deltaX: 100, deltaY: 10 });
  await content.dispatchEvent("wheel", { deltaY: 100, ctrlKey: true });
  await expect(page).toHaveURL(/#servicios$/);
  await wheel(page, 100);
  await expect(page).toHaveURL(/#proyectos$/);
});

test("vertical swipes advance one principle per gesture", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es#filosofia");
  const content = page.locator("#deck-panel-filosofia");
  await expect(content).toBeVisible();
  await content.dispatchEvent("touchstart", { touches: [{ identifier: 0, clientX: 300, clientY: 500 }] });
  await content.dispatchEvent("touchmove", { touches: [{ identifier: 0, clientX: 300, clientY: 430 }] });
  await content.dispatchEvent("touchmove", { touches: [{ identifier: 0, clientX: 300, clientY: 300 }] });
  await content.dispatchEvent("touchend", { touches: [] });
  await expect(page.locator("#filosofia").getByRole("tab").nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/#filosofia$/);
});
