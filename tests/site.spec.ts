import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test } from "@playwright/test";
import { evidence, known, personal, skillGroups, usedElsewhere } from "../content/cv";
import { notes } from "../content/notes";
import { otherWork, projects } from "../content/projects";
import { fingerprint, FINGERPRINT_FILE } from "../scripts/fingerprint.mjs";
import { home } from "./home";
import { BLOCK_COUNT, getForm, type FormName } from "../lib/forms";

const axe = readFileSync(createRequire(__filename).resolve("axe-core/axe.min.js"), "utf8");
/** Words that must never reach the site. The list itself is private, so it is not in the repo. */
const privateWords = existsSync(".private-words") ? readFileSync(".private-words", "utf8").split(/\s+/).filter(Boolean) : [];
const pages = ["/", "/work", "/resume", "/notes", ...projects.map((p) => `/work/${p.slug}`), ...notes.map((n) => `/notes/${n.slug}`)];

test("every form uses the same number of blocks", () => {
  for (const name of ["whole", "laptop", "envelope", ...projects.map((p) => p.slug)] as FormName[])
    expect(getForm(name), name).toHaveLength(BLOCK_COUNT);
});

for (const path of pages)
  for (const theme of ["dark", "light"])
    test(`${path} in ${theme} has no accessibility violations`, async ({ browser }) => {
      const page = await browser.newPage({ reducedMotion: "reduce" });
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.goto(path);
      await page.evaluate(axe);
      const found = await page.evaluate(async () => {
        // @ts-expect-error axe is injected above
        const r = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"] });
        return r.violations.map((v: { id: string; nodes: { html: string }[] }) => `${v.id}: ${v.nodes[0].html.slice(0, 140)}`);
      });
      expect(found).toEqual([]);
    });

for (const width of [320, 375, 768, 1440])
  test(`nothing overflows sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of pages) {
      await page.goto(path);
      const wide = await page.evaluate(() =>
        [...document.querySelectorAll("h1,h2,h3,p,a,dt,dd,li,img")]
          .filter((e) => !e.closest(".sr-only") && e.getBoundingClientRect().right > innerWidth + 1)
          .map((e) => e.textContent?.slice(0, 40)),
      );
      expect(wide, path).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
    }
  });

test("the site reads without JavaScript", async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await home(page);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const p of projects) {
    await expect(page.getByRole("heading", { name: p.name })).toBeVisible();
    await expect(page.getByRole("img", { name: p.diagramAlt })).toBeVisible();
  }
});

test("the object turns by keyboard and by dragging", async ({ page }) => {
  await home(page);
  const object = page.getByRole("slider", { name: "Turn the object" });
  await object.focus();
  await page.keyboard.press("ArrowRight");
  await expect(object).toHaveAttribute("aria-valuenow", "15");
  const box = (await object.boundingBox())!;
  await page.mouse.move(box.x + 100, box.y + 100);
  await page.mouse.down();
  await page.mouse.move(box.x + 180, box.y + 100, { steps: 4 });
  await page.mouse.up();
  await expect(object).not.toHaveAttribute("aria-valuenow", "15");
});

test("the theme switch recolours the page, and is remembered", async ({ page }) => {
  await home(page);
  const look = () =>
    page.evaluate(() => ({
      bg: getComputedStyle(document.documentElement).backgroundColor,
    }));
  await expect(page.locator("[data-checker][data-place] canvas")).toBeAttached();
  const dark = await look();
  await page.getByRole("switch", { name: "Light theme" }).click();
  await expect.poll(async () => (await look()).bg).not.toBe(dark.bg);
  await page.reload();
  await expect(page.getByRole("switch", { name: "Light theme" })).toHaveAttribute("aria-checked", "true");
  expect((await look()).bg).not.toBe(dark.bg);
  await page.getByRole("switch", { name: "Light theme" }).click();
  await expect.poll(async () => (await look()).bg).toBe(dark.bg);
});

test("the theme changes every page", async ({ page }) => {
  for (const path of pages) {
    await page.goto(path);
    const bg = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
    const dark = await bg();
    await page.evaluate(() => (document.documentElement.dataset.theme = "light"));
    expect(await bg(), path).not.toBe(dark);
  }
});

test("a wall of blocks covers page changes, and is skipped with reduced motion", async ({ page }) => {
  await page.goto("/work");
  await page.getByRole("link", { name: "Tribunal", exact: true }).click();
  await expect(page.locator(".curtain[data-room=tribunal]")).toBeAttached();
  await expect(page).toHaveURL("/work/tribunal");
  await expect(page.locator(".curtain")).toHaveCount(0);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  // Contact is a place on another page.
  await page.getByRole("link", { name: "Contact" }).click();
  await expect(page).toHaveURL("/#contact");
  await expect(page.locator(".curtain")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Talk to me, or read the code" })).toBeInViewport();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Tribunal" })).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("link", { name: "Resume", exact: true }).click();
  expect(await page.locator(".curtain").count()).toBe(0);
  await expect(page).toHaveURL("/resume");
});

test("the headline letters follow the pointer and always fill the same line", async ({ page }) => {
  await home(page);
  const word = page.locator(".squeeze").first();
  const widths = () => word.locator("[data-letter]").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
  const sum = (n: number[]) => n.reduce((a, b) => a + b, 0);
  await page.waitForTimeout(2500); // the opening wave
  const rest = await widths();
  const box = (await word.boundingBox())!;
  await page.mouse.move(box.x + 25, box.y + box.height / 2);
  await expect.poll(async () => (await widths())[0]).toBeGreaterThan(rest[0] * 1.5);
  await page.waitForTimeout(400);
  expect(Math.abs(sum(await widths()) / sum(rest) - 1)).toBeLessThan(0.08);
});

test("unknown projects show the not-found page", async ({ page }) => {
  expect((await page.goto("/work/nope"))?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "There’s no page here" })).toBeVisible();
});

test("the work page lists every project and leads to its case study", async ({ page }) => {
  await home(page);
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Work" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "All the work" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Work", exact: true })).toHaveAttribute("aria-current", "page");
  for (const { name } of [...projects, ...otherWork]) await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Redline", exact: true }).click();
  await expect(page).toHaveURL("/work/redline");
});

test("every skill on the CV says where it was used, and every stack item is on the CV", () => {
  const onCv = skillGroups.flatMap((g) => g.skills);
  const used = projects.flatMap((p) => p.stack);
  expect(onCv.filter((s) => !used.includes(s) && !usedElsewhere[s] && !known.includes(s))).toEqual([]);
  // Nothing is claimed about where these were used.
  expect(known.filter((s) => used.includes(s) || usedElsewhere[s])).toEqual([]);
  expect(used.filter((s) => !onCv.includes(s))).toEqual([]);
  expect(Object.keys(evidence).sort()).toEqual(projects.map((p) => p.slug).sort());
});

test("the CV shows each section and keeps private details off the site", async ({ page }) => {
  await page.goto("/resume");
  for (const title of ["Experience", "Projects", "Hackathons", "Skills", "Education", "Certificates"])
    await expect(page.locator("[data-details]").getByRole("heading", { level: 2, name: title, exact: true })).toBeVisible();
  await expect(page.locator("[data-resume]").getByRole("link", { name: personal.email })).toHaveAttribute("href", `mailto:${personal.email}`);
  for (const path of ["/", "/work", "/resume"]) {
    await page.goto(path);
    const html = await page.content();
    expect(html, path).not.toMatch(/\+91[-\s]?\d{3}|\b\d{5}[-\s]?\d{5}\b/);
    for (const word of privateWords) expect(html.toLowerCase(), path).not.toContain(word);
  }
});

test("the CV prints on light paper without site controls, even in dark mode", async ({ browser }) => {
  const page = await browser.newPage({ colorScheme: "dark" });
  await page.goto("/resume");
  await page.evaluate(() => (document.documentElement.dataset.theme = "light"));
  await page.emulateMedia({ media: "print", colorScheme: "dark" });
  await expect(page.getByRole("button", { name: "Print" })).toBeHidden();
  await expect(page.locator("header nav")).toBeHidden();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)).toBe("rgb(255, 255, 255)");
});

test("every page has a share picture, and the address search engines should keep", async ({ page, request }) => {
  const seen = new Set<string>();
  for (const path of pages) {
    await page.goto(path);
    const meta = (key: string) => page.locator(`meta[property="${key}"]`).getAttribute("content");
    const picture = new URL((await meta("og:image"))!).pathname;
    expect(await meta("og:title"), path).toBe(await page.title());
    expect(await meta("og:description"), path).toBeTruthy();
    expect(new URL((await page.locator('link[rel="canonical"]').getAttribute("href"))!).pathname).toBe(path);
    const file = await (await request.get(picture)).body();
    expect([file.readUInt32BE(16), file.readUInt32BE(20)], picture).toEqual([1200, 630]);
    seen.add(picture);
  }
  expect(seen.size).toBe(projects.length + 1);
  const map = await (await request.get("/sitemap.xml")).text();
  expect([...map.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname)).toEqual(expect.arrayContaining(pages));
  expect(await (await request.get("/robots.txt")).text()).toContain("/sitemap.xml");
  await home(page);
  const about = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(about["@graph"][1].mainEntity.name).toBe("Jithendra Gudidha");
  for (const p of projects) {
    await page.goto(`/work/${p.slug}`);
    const [code, trail] = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)["@graph"];
    expect(code.codeRepository, p.slug).toMatch(/^https:\/\/github\.com\//);
    // Team projects must not name Jithendra as the only author.
    expect(Boolean(code.author), p.slug).toBe(p.credit.startsWith("Solo"));
    expect(trail.itemListElement).toHaveLength(3);
  }
});

test("AI agents can read the site as plain text", async ({ request }) => {
  for (const path of ["/llms.txt", "/llms-full.txt"]) {
    const answer = await request.get(path);
    expect(answer.headers()["content-type"]).toContain("text/plain");
    const text = await answer.text();
    expect(text.startsWith("# Jithendra Gudidha\n\n> ")).toBe(true);
    for (const p of projects) expect(text, path).toContain(`/work/${p.slug}`);
    expect(text, path).not.toMatch(/undefined|\[object|\+91|\b\d{5}[-\s]?\d{5}\b/);
    for (const word of privateWords) expect(text.toLowerCase(), path).not.toContain(word);
  }
});

test("the resume downloads, is one page, holds no phone number, and is up to date", async ({ page }) => {
  expect(readFileSync(FINGERPRINT_FILE, "utf8").trim(), "Run: npm run build, then npm run assets").toBe(fingerprint());
  await page.goto("/resume");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download resume" }).click()]);
  expect(file.suggestedFilename()).toBe("Jithendra-Gudidha-Resume.pdf");
  const pdf = readFileSync((await file.path())!, "latin1");
  // The file holds outside links only, never an address on this computer.
  expect(pdf).not.toContain("localhost");
  expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  await page.goto("/cv#skills");
  await expect(page).toHaveURL("/resume#skills");
  const old = await page.request.get("/Jithendra-Gudidha-CV.pdf");
  expect(old.url()).toContain("Gudidha-Resume.pdf");
  await page.emulateMedia({ media: "print" });
  const text = await page.locator("[data-resume]").innerText();
  expect(text).toContain("AI Developer Intern");
  expect(text).not.toMatch(/\+91[-\s]?\d{3}|\b\d{5}[-\s]?\d{5}\b/);
  for (const word of privateWords) expect(text.toLowerCase()).not.toContain(word);
});

test("the header stays on one line on phones, so late fonts can't push the page down", async ({ page }) => {
  for (const width of [320, 360, 375, 390]) {
    await page.setViewportSize({ width, height: 700 });
    await page.goto("/work");
    await page.evaluate(() => document.fonts.ready);
    const [logo, nav, edge] = await page.evaluate(() => {
      const [a, b] = [...document.querySelectorAll("header .shell > *")].map((e) => e.getBoundingClientRect());
      return [a.right, b.left, b.right];
    });
    expect(nav - logo, `${width}px`).toBeGreaterThanOrEqual(8);
    expect(edge, `${width}px`).toBeLessThanOrEqual(width - 12);
    expect(await page.evaluate(() => document.querySelector("header")!.offsetHeight)).toBeLessThan(90);
  }
});

for (const [path, width] of [["/", 1440], ["/", 375], ["/work", 375]] as const)
  test(`the header follows while ${path} moves, and leaves when it rests, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    if (path === "/") await home(page);
    else await page.goto(path, { waitUntil: "load" });
    const bar = page.locator("body > header");
    const seen = () => bar.evaluate((e) => e.getBoundingClientRect().bottom > 1);
    const start = await bar.evaluate((e) => e.getBoundingClientRect().top + scrollY);
    await page.mouse.move(width / 2, 500);
    const wheel = async () => {
      for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 300);
    };
    await expect(async () => {
      await wheel();
      await expect(bar).toHaveAttribute("data-bar", "shown", { timeout: 300 });
    }).toPass();
    await expect.poll(() => bar.evaluate((e) => Math.round(e.getBoundingClientRect().top))).toBe(0);
    await expect.poll(seen).toBe(false);
    // It waits for a pointer that is on it, and comes back for the keyboard.
    await wheel();
    await expect.poll(seen).toBe(true);
    // The page can be reached beside it.
    const tag = (await bar.locator(".shell").boundingBox())!;
    expect(tag.width).toBeLessThan(400);
    expect(await page.evaluate(() => Boolean(document.elementFromPoint(4, 20)?.closest("header")))).toBe(false);
    await page.mouse.move(tag.x + 10, tag.y + 10);
    await page.waitForTimeout(1800);
    expect(await seen()).toBe(true);
    await page.mouse.move(width / 2, 500);
    await expect.poll(seen).toBe(false);
    await page.keyboard.press("Tab");
    await bar.getByRole("link", { name: "Work" }).focus();
    await expect.poll(seen).toBe(true);
    // Back at the top it is in its own place again.
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await expect(bar).not.toHaveAttribute("data-bar");
    expect(await bar.evaluate((e) => e.getBoundingClientRect().top + scrollY)).toBeCloseTo(start, 0);
  });

test("the first screen holds only the name, and it fits", async ({ page }) => {
  for (const [width, height] of [[320, 640], [375, 812], [768, 1024], [1440, 700], [1440, 900], [2560, 1300]]) {
    await page.setViewportSize({ width, height });
    await home(page);
    await page.evaluate(() => document.fonts.ready);
    const seen = await page.evaluate(() => {
      const texts = [...document.querySelectorAll("body :is(a, p, button, h1, h2, h3, header)")];
      return texts.filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 1 && r.bottom > 1 && r.top < innerHeight - 1 && !e.closest("h1") && e.checkVisibility({ visibilityProperty: true });
      }).length;
    });
    expect(seen, `${width}x${height}: other things on the first screen`).toBe(0);
    for (const word of await page.locator(".squeeze").all()) {
      const box = (await word.boundingBox())!;
      expect(box.x + box.width, `${width}x${height}`).toBeLessThanOrEqual(width);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(height);
    }
  }
});

test("every project shows a real screen that loads", async ({ page }) => {
  await home(page);
  await expect(page.locator("a[data-open] img")).toHaveCount(projects.length);
  for (const p of projects) {
    await page.goto(`/work/${p.slug}`);
    for (const s of [...p.shots, ...(p.phones ?? [])]) {
      const picture = page.getByRole("img", { name: s.alt });
      await picture.scrollIntoViewIfNeeded();
      await expect.poll(() => picture.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(300);
    }
  }
});

for (const width of [375, 1440])
  test(`nothing on the home page jumps while it loads at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.addInitScript(() => {
      const w = window as unknown as { shift: number };
      w.shift = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) w.shift += (e as unknown as { value: number }).value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await home(page);
    await page.waitForTimeout(3000); // the opening wave
    expect(await page.evaluate(() => (window as unknown as { shift: number }).shift)).toBeLessThan(0.05);
    // Each letter starts where the one before it ends.
    const gaps = await page.locator(".squeeze").evaluateAll((words) =>
      words.flatMap((word) => {
        const size = parseFloat(getComputedStyle(word).fontSize);
        const boxes = [...word.querySelectorAll("[data-letter]")].map((l) => l.getBoundingClientRect());
        return boxes.slice(1).map((b, i) => Math.abs(b.left - boxes[i].right) / size);
      }),
    );
    expect(Math.max(...gaps)).toBeLessThan(0.02);
  });

test("the timeline is drawn as you read, and stays complete with reduced motion", async ({ page }) => {
  await home(page);
  const line = page.locator(".timeline-line");
  const drawn = () => line.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).d);
  expect(await drawn()).toBe(0);
  await line.evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY + e.clientHeight / 2 - innerHeight / 2));
  await expect.poll(drawn).toBeGreaterThan(0.4);
  expect(await drawn()).toBeLessThan(0.6);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(drawn).toBe(1);
});

for (const width of [375, 1440])
  test(`a project's screen opens into its page and closes back into the laptop at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await home(page);
    await page.waitForLoadState("load");
    const link = page.locator("a[data-open=saans]");
    await link.evaluate((e) => e.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(300);
    // Playwright may scroll a little before it clicks, so note the place at the click itself.
    await page.evaluate(() => document.addEventListener("click", () => Object.assign(window, { place: scrollY }), true));
    // Notes how large the picture is on every frame.
    await page.evaluate(() => {
      const w = window as unknown as { sizes: number[] };
      w.sizes = [];
      const look = () => {
        const e = document.querySelector<HTMLElement>(".opening")!;
        if (!e.hidden) w.sizes.push(e.getBoundingClientRect().width / innerWidth);
        requestAnimationFrame(look);
      };
      look();
    });
    const sizes = () => page.evaluate(() => (window as unknown as { sizes: number[] }).sizes.splice(0));
    await link.click();
    const place = await page.evaluate(() => (window as unknown as { place: number }).place);
    await expect(page).toHaveURL("/work/saans");
    await expect(page.locator(".opening")).toBeHidden();
    expect(await page.locator(".curtain").count()).toBe(0);
    const grew = await sizes();
    expect(grew[0]).toBeLessThan(0.95);
    expect(Math.max(...grew)).toBeCloseTo(1, 2);
    await expect(page.getByRole("heading", { level: 1, name: "Saans" })).toBeInViewport();

    await page.goBack();
    await expect.poll(async () => (await page.locator(".opening").isHidden()) && (await link.count())).toBe(1);
    await page.waitForTimeout(900);
    await expect(page.locator(".opening")).toBeHidden();
    const shrank = await sizes();
    expect(shrank[0]).toBeCloseTo(1, 2);
    expect(shrank.at(-1)!).toBeLessThan(0.95);
    expect(Math.abs((await page.evaluate(() => scrollY)) - place)).toBeLessThan(5);
  });

test("with reduced motion a project's screen is a plain link", async ({ browser }) => {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await home(page);
  await page.locator("a[data-open=tribunal]").click();
  await expect(page).toHaveURL("/work/tribunal");
  await expect(page.locator(".opening")).toBeHidden();
});

test("the squares at the edge show where you are, take you there, and never touch the text", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1536, height: 800 });
  await page.goto("/");
  const guide = page.getByRole("navigation", { name: "On this page" });
  await expect(guide).toHaveCount(0); // hidden on the name screen
  await page.locator("#skills").evaluate((e) => e.scrollIntoView());
  await expect(guide.locator("[aria-current]")).toHaveText("Skills");
  await guide.getByRole("link", { name: "Contact" }).click();
  await expect(guide.locator("[aria-current]")).toHaveText("Contact");
  for (const width of [1472, 1536, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const [left, right] = await page.evaluate(() => [document.querySelector(".guide")!.getBoundingClientRect().left, document.querySelector("#contact .shell")!.getBoundingClientRect().right]);
    expect(left, `${width}px`).toBeGreaterThanOrEqual(right);
  }
  await page.setViewportSize({ width: 1440, height: 800 });
  await expect(guide).toHaveCount(0);
});

test("every note links to its results, and can be answered by email", async ({ page }) => {
  await page.goto("/notes");
  for (const n of notes) await expect(page.getByRole("link", { name: n.title })).toHaveAttribute("href", `/notes/${n.slug}`);
  for (const n of notes) {
    await page.goto(`/notes/${n.slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(n.title);
    for (const s of n.sources) await expect(page.getByRole("link", { name: s.label })).toHaveAttribute("href", s.href);
    expect(await page.getByRole("link", { name: "Reply by email" }).getAttribute("href")).toMatch(/^mailto:/);
  }
});
