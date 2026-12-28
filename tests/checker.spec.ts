import { expect, test, type Page } from "@playwright/test";
import { home } from "./home";

const scene = (page: Page) => page.locator("[data-checker][data-place]");
const place = async (page: Page) => Number(await scene(page).getAttribute("data-place"));
const faded = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll<SVGElement>("[data-stop] svg.blocks")].filter((s) => getComputedStyle(s).opacity !== "1").length);

test("the blocks travel to every diagram in order, then close again", async ({ page }) => {
  await home(page);
  await expect(scene(page)).toBeAttached();
  expect(await place(page)).toBe(0);
  expect(await faded(page)).toBe(9);
  const stops = page.locator("[data-stop]:has(svg.blocks)");
  await expect(stops).toHaveCount(9);
  for (let i = 1; i < 9; i++) {
    await stops.nth(i).evaluate((e) => e.scrollIntoView({ block: "center" }));
    await expect.poll(() => place(page), { message: `diagram ${i}` }).toBe(i);
  }
  await page.evaluate(() => scrollTo(0, 0));
  await expect.poll(() => place(page)).toBe(0);
});

test("the line under the object is there only while the object is", async ({ page }) => {
  await home(page);
  await expect(scene(page)).toBeAttached();
  const note = page.locator("[data-note]");
  const opacity = () => note.evaluate((e) => Number(getComputedStyle(e).opacity));
  await expect.poll(opacity).toBe(0);
  await page.locator("[data-stop=laptop]").evaluate((e) => e.scrollIntoView({ block: "center" }));
  await expect.poll(opacity).toBe(1);
  await page.locator("[data-stop=twiggy-genie]").evaluate((e) => e.scrollIntoView({ block: "center" }));
  await expect.poll(opacity).toBe(0);
});

test("the ends of the page are whole objects at every screen shape", async ({ browser }) => {
  for (const [width, height] of [[375, 667], [768, 1024], [1440, 700], [1440, 1600], [2560, 1300]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    await home(page);
    await expect(scene(page)).toBeAttached();
    expect(await place(page), `${width}x${height} top`).toBe(0);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(() => place(page), { message: `${width}x${height} bottom` }).toBe(8);
    await page.close();
  }
});

test("a device asking for less motion brings back the still drawings, and 3D returns after", async ({ page }) => {
  await home(page);
  await expect(scene(page)).toBeAttached();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect.poll(() => faded(page)).toBe(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(scene(page)).toBeAttached();
});

test("losing the graphics context brings back the still drawings", async ({ page }) => {
  await home(page);
  await expect(scene(page)).toBeAttached();
  await page.locator("canvas").evaluate((c: HTMLCanvasElement) => c.getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext());
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect.poll(() => faded(page)).toBe(0);
});

for (const [name, setup] of [
  ["reduced motion", (page: Page) => page.emulateMedia({ reducedMotion: "reduce" })],
  ["data saver", (page: Page) => page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true } }))],
  ["no WebGL", (page: Page) => page.addInitScript(() => (HTMLCanvasElement.prototype.getContext = () => null))],
] as const)
  test(`${name} keeps the still drawings and never downloads 3D`, async ({ page }) => {
    await setup(page);
    let bytes = 0;
    page.on("response", async (r) => {
      if (r.url().includes(".js")) bytes += (await r.body().catch(() => Buffer.alloc(0))).length;
    });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.waitForTimeout(2500);
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect.poll(() => faded(page)).toBe(0);
    // Three.js alone is about 700 KB before compression.
    expect(bytes).toBeLessThan(900_000);
  });

test("a failed 3D download leaves the still drawings", async ({ page }) => {
  let blocked = 0;
  await page.goto("/", { waitUntil: "commit" });
  await page.route(/\.js/, async (route) => {
    // The reload drops files the first visit was still loading. Those can't be read, and don't matter.
    const response = await route.fetch().catch(() => null);
    const text = await response?.text().catch(() => null);
    if (!response || text == null) return route.abort().catch(() => {});
    if (text.includes("InstancedMesh")) {
      blocked++;
      await route.abort();
    } else await route.fulfill({ response });
  });
  await page.reload({ waitUntil: "networkidle" });
  // The 3D is only asked for once the opening scene is over.
  await page.keyboard.press("Shift");
  await expect.poll(() => blocked, { timeout: 10_000 }).toBeGreaterThan(0);
  await page.waitForTimeout(500);
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect.poll(() => faded(page)).toBe(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("3D survives leaving the page and coming back", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await home(page);
  await expect(scene(page)).toBeAttached();
  await page.getByRole("link", { name: "How Tribunal works" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Tribunal" })).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.getByRole("link", { name: "Jithendra", exact: true }).click();
  await expect(scene(page)).toBeAttached();
  expect(errors).toEqual([]);
});

test("starting 3D never freezes the page for long", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { longest: number };
    w.longest = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) w.longest = Math.max(w.longest, e.duration);
    }).observe({ type: "longtask", buffered: true });
  });
  await home(page);
  await expect(scene(page)).toBeAttached();
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as unknown as { longest: number }).longest)).toBeLessThan(400);
});

test("a slow device goes back to the still drawings", async ({ page }) => {
  // Pretend the screen can only refresh about 20 times a second.
  await page.addInitScript(() => {
    window.requestAnimationFrame = (draw) => window.setTimeout(() => draw(performance.now()), 50);
    window.cancelAnimationFrame = (id) => window.clearTimeout(id);
  });
  await home(page);
  await expect(scene(page)).toBeAttached();
  await page.evaluate(() => {
    let y = 0;
    window.setInterval(() => scrollTo(0, (y = (y + 25) % 5000)), 50);
  });
  await expect(page.locator("canvas")).toHaveCount(0, { timeout: 20_000 });
  await expect.poll(() => faded(page)).toBe(0);
});

for (const width of [375, 1440])
  test(`the blocks have landed by the time you read about a project at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await home(page);
    await expect(scene(page)).toBeAttached();
    const names = page.locator("article h3");
    for (let i = 0; i < 6; i++) {
      // The project's name is a third of the way down the screen.
      await names.nth(i).evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - innerHeight / 3));
      await expect.poll(() => place(page), { message: `project ${i}` }).toBeCloseTo(i + 2, 0);
      if (width > 1000) await expect.poll(() => place(page), { message: `project ${i} has landed` }).toBe(i + 2);
    }
  });

test("the object coasts after a flick, but not with reduced motion", async ({ page }) => {
  await home(page);
  const object = page.getByRole("slider", { name: "Turn the object" });
  const angle = async () => Number(await object.getAttribute("aria-valuenow"));
  // Starting 3D keeps the page busy for a moment, and a flick needs a free one.
  await expect(scene(page)).toBeAttached();
  await object.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1000);
  const flick = async () => {
    const box = (await object.boundingBox())!;
    await page.mouse.move(box.x + 300, box.y + 150);
    await page.mouse.down();
    await page.mouse.move(box.x + 180, box.y + 150, { steps: 6 });
    await page.mouse.up();
    return angle();
  };
  const released = await flick();
  await expect.poll(angle).not.toBe(released);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForTimeout(1500);
  const still = await flick();
  await page.waitForTimeout(300);
  expect(await angle()).toBe(still);
});

test("the AI coding tools stand up in 3D on their shelf, and are flat logos without it", async ({ page }) => {
  await home(page);
  await expect(scene(page)).toBeAttached();
  const shelf = page.locator("[data-shelf]");
  await expect(shelf.locator("li")).toHaveText(["Claude Code", "Codex", "Cursor", "Antigravity", "GitHub Copilot"]);
  const flat = () => shelf.locator("svg").evaluateAll((all) => all.filter((s) => getComputedStyle(s).opacity === "1").length);
  await shelf.scrollIntoViewIfNeeded();
  await expect.poll(flat).toBe(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(flat).toBe(5);
});

const portrait = (page: Page) => page.getByRole("img", { name: /^Portrait of Jithendra/ });
const built = async (page: Page) => Number(await page.locator("[data-checker][data-built]").getAttribute("data-built"));

test("small cubes build the portrait, then leave for the contact section", async ({ page }) => {
  await home(page);
  await expect(page.locator("[data-checker][data-built]")).toBeAttached();
  expect(await built(page)).toBe(0);
  await portrait(page).evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect.poll(() => built(page)).toBe(1);
  await expect(portrait(page)).toHaveCSS("opacity", "0");
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await expect.poll(() => built(page)).toBeLessThan(1);
});

test("less motion keeps the still portrait, and brings it back", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await portrait(page).scrollIntoViewIfNeeded();
  await expect(portrait(page)).toHaveCSS("opacity", "1");
  expect(await portrait(page).evaluate((e: HTMLImageElement) => e.naturalWidth)).toBe(112);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(portrait(page)).toHaveCSS("opacity", "0");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(portrait(page)).toHaveCSS("opacity", "1");
});

test("cubes come loose under the pointer, and the portrait is exactly the same after", async ({ page }) => {
  await home(page);
  await expect(page.locator("[data-checker][data-built]")).toBeAttached();
  await portrait(page).evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect.poll(() => built(page)).toBe(1);
  const clip = (await portrait(page).boundingBox())!;
  const look = async () => (await page.screenshot({ clip })).toString("base64");
  // Wait for the header to leave and the last cube to land.
  await page.waitForTimeout(1800);
  const perfect = await look();
  await page.mouse.move(clip.x + clip.width * 0.3, clip.y + clip.height * 0.4);
  await page.mouse.move(clip.x + clip.width * 0.6, clip.y + clip.height * 0.5, { steps: 8 });
  await page.waitForTimeout(250);
  expect(await look()).not.toBe(perfect);
  await page.mouse.move(clip.x + clip.width + 60, clip.y + 20);
  await expect.poll(look, { timeout: 8000 }).toBe(perfect);
});

const crew = async (page: Page) =>
  ((await page.locator("[data-checker]").getAttribute("data-crew")) ?? "").split(" ").filter(Boolean).map((c) => {
    const [mode, x, y] = c.split(":");
    return { mode, x: Number(x), y: Number(y) };
  });

test("the tool logos can be picked up and thrown, climb back, and move on to the next laptop", async ({ page }) => {
  await home(page);
  await expect(scene(page)).toBeAttached();
  const show = (n: number) => page.locator(".device").nth(n).evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
  const settled = async () => {
    const all = await crew(page);
    return all.length === 5 && all.every((c) => ["walk", "peek", "flip"].includes(c.mode));
  };
  await show(0);
  await expect.poll(settled, { timeout: 8000 }).toBe(true);
  // They walk about, so keep trying until one is in the hand.
  let k = -1;
  await expect(async () => {
    const all = await crew(page);
    k = all.findIndex((c) => c.mode === "walk");
    await page.mouse.move(all[k].x, all[k].y);
    await page.mouse.down();
    const held = (await crew(page)).findIndex((c) => c.mode === "held");
    if (held < 0) await page.mouse.up();
    expect(held).toBeGreaterThanOrEqual(0);
    k = held;
  }).toPass({ timeout: 8000 });
  const { x, y } = (await crew(page))[k];
  await page.mouse.move(x - 60, y - 90, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await crew(page))[k].mode).toBe("fly");
  await expect.poll(settled, { timeout: 12_000 }).toBe(true);
  // The project's page did not open, and nothing was selected.
  expect(new URL(page.url()).pathname).toBe("/");
  expect(await page.evaluate(() => getSelection()?.toString())).toBe("");
  await show(1);
  await expect.poll(async () => (await crew(page)).some((c) => c.mode === "leap")).toBe(true);
  await expect.poll(settled, { timeout: 8000 }).toBe(true);
});
