import { expect, test, type Page } from "@playwright/test";

const state = (page: Page) => page.evaluate(() => document.documentElement.dataset.intro);
const intro = (page: Page) => page.locator(".intro");
/** Every letter stands at its full height and the dot of the "i" is there. */
const standing = (page: Page) =>
  page.evaluate(() => {
    const letters = [...document.querySelectorAll("[data-letter]")];
    return letters.every((l) => ["none", "1"].includes(getComputedStyle(l).scale)) && getComputedStyle(document.querySelector("[data-dot]")!).visibility === "visible";
  });

for (const width of [375, 1440])
  test(`the opening scene plays once, ends by itself, and hands over to 3D at ${width}px`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/");
    await expect.poll(() => state(page)).toBe("play");
    await expect(page.locator("[data-checker]")).toHaveCount(0);
    expect(await standing(page)).toBe(false);
    await expect(intro(page)).toHaveCount(0, { timeout: 9000 });
    expect(await state(page)).toBeUndefined();
    expect(await standing(page)).toBe(true);
    await expect(page.locator("[data-checker][data-place]")).toBeAttached();
    expect(errors).toEqual([]);
  });

for (const [how, act] of [
  ["a key", (page: Page) => page.keyboard.press("Tab")],
  ["a click", (page: Page) => page.mouse.click(300, 300)],
  ["the wheel", (page: Page) => page.mouse.wheel(0, 200)],
] as const)
  test(`${how} skips the opening scene`, async ({ page }) => {
    await page.goto("/");
    await expect.poll(() => state(page)).toBe("play");
    await act(page);
    await expect(intro(page)).toHaveCount(0, { timeout: 500 });
    expect(await standing(page)).toBe(true);
  });

test("skipping before the scene has started still brings in 3D", async ({ page }) => {
  // Straight after the 3D has asked to be told, and before the scene has had a quiet moment to start.
  // Set up before the page loads: once it has loaded, it is too late to listen for that.
  await page.addInitScript(() => {
    window.requestIdleCallback = (run) => window.setTimeout(() => run({ didTimeout: false, timeRemaining: () => 9 }), 400);
    window.addEventListener("load", () =>
      setTimeout(() => {
        (window as unknown as { skippedAt?: string }).skippedAt = document.documentElement.dataset.intro;
        window.dispatchEvent(new KeyboardEvent("keydown"));
      }, 50),
    );
  });
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => (window as unknown as { skippedAt?: string }).skippedAt)).toBe("wait");
  await expect(page.locator("[data-checker][data-place]")).toBeAttached();
  expect(await standing(page)).toBe(true);
});

test("no opening scene for less motion, section links, or a visitor coming back", async ({ page, browser }) => {
  const calm = await browser.newPage({ reducedMotion: "reduce" });
  await calm.goto("/");
  await expect(intro(calm)).toBeHidden();
  expect(await standing(calm)).toBe(true);
  await calm.close();

  await page.goto("/#work");
  await expect(intro(page)).toBeHidden();
  await page.goto("/resume");
  await page.getByRole("link", { name: "Jithendra", exact: true }).click();
  await expect(page.locator(".name-screen")).toBeVisible();
  await expect(intro(page)).toBeHidden();
  expect(await standing(page)).toBe(true);
});

test("the name shows even if the page's code never arrives", async ({ page }) => {
  await page.route(/\.js/, (route) => route.abort());
  await page.goto("/");
  expect(await state(page)).toBe("wait");
  // The waiting cubes are drawn in the room's colours.
  expect(await page.locator(".intro .cube-x").first().evaluate((e) => getComputedStyle(e).fill)).not.toBe("rgb(0, 0, 0)");
  await expect.poll(() => state(page), { timeout: 6000 }).toBeUndefined();
  await expect(intro(page)).toBeHidden();
  expect(await standing(page)).toBe(true);
});
