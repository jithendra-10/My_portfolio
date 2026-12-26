// Makes the share pictures and the resume file from the built site: `npm run build`, then `npm run assets`.
// Run it again after changing content/cv.ts, content/resume.ts or content/projects.ts; a test fails if you forget.
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { fingerprint, FINGERPRINT_FILE } from "./fingerprint.mjs";

const PORT = 3211;
const base = `http://localhost:${PORT}`;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", `${PORT}`], { stdio: "ignore" });
const browser = await chromium.launch({ channel: "chrome" });

try {
  for (let i = 0; ; i++) {
    if (await fetch(base).catch(() => null)) break;
    if (i > 60) throw new Error("The site did not start. Run `npm run build` first.");
    await new Promise((r) => setTimeout(r, 500));
  }

  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: "reduce" });
  await page.goto(`${base}/work`);
  const slugs = await page.$$eval("li[data-room]", (all) => all.map((n) => n.dataset.room));

  for (const slug of ["home", ...slugs]) {
    await page.goto(slug === "home" ? base : `${base}/work/${slug}`);
    await page.evaluate((home) => {
      const text = (s) => document.querySelector(s).textContent;
      const drawing = document.querySelector("main [data-stop] svg.blocks, main svg.blocks:not(.intro *)").cloneNode(true);
      drawing.setAttribute("class", "blocks");
      drawing.style.cssText = `position:absolute;right:64px;top:${home ? 330 : 75}px;width:${home ? 250 : 460}px;height:${home ? 250 : 480}px`;
      const name = text("h1");
      const summary = home ? "" : text("h1 + p");
      const card = document.createElement("div");
      card.style.cssText = "position:fixed;inset:0;z-index:99;background:var(--bg);color:var(--text);padding:56px 64px";
      const add = (words, css, className = "") => {
        const n = document.createElement("div");
        n.textContent = words;
        n.className = className;
        n.style.cssText = css;
        card.append(n);
        return n;
      };
      if (home) {
        // Both names at one size, so the longer one fills the picture.
        const lines = ["Jithendra", "Gudidha"].map((name, line) => {
          const word = add("", `display:flex;width:max-content;font-family:var(--font-display);font-size:200px;margin-bottom:18px;${line ? "color:var(--accent)" : ""}`, "squeeze");
          [...name].forEach((letter, i) => {
            const n = document.createElement("span");
            n.textContent = letter;
            n.style.fontStretch = `${50 + 100 * (i / (name.length - 1)) ** 2}%`;
            word.append(n);
          });
          return word;
        });
        add("I build AI that gets checked before it acts.", "font-family:var(--font-display);font-size:46px;line-height:1.05;max-width:560px;margin-top:40px", "narrow");
        card.append(drawing);
        document.body.append(card);
        const size = (200 * 860) / lines[0].getBoundingClientRect().width;
        lines.forEach((l) => (l.style.fontSize = `${size}px`));
      } else {
        const title = add(name, "font-family:var(--font-display);line-height:.95;width:max-content;font-size:100px", "wide");
        title.style.maxWidth = "590px";
        add(summary, "font-size:32px;line-height:1.3;font-weight:500;max-width:540px;margin-top:32px");
        card.append(drawing);
        document.body.append(card);
        const longest = Math.max(...name.split(" ").map((w) => {
          const probe = title.cloneNode();
          probe.textContent = w;
          probe.style.maxWidth = "none";
          card.append(probe);
          const { width } = probe.getBoundingClientRect();
          probe.remove();
          return width;
        }));
        title.style.fontSize = `${Math.min(100, (100 * 590) / longest)}px`;
      }
      if (!home) add("Jithendra Gudidha", "position:absolute;left:64px;bottom:52px;font-family:var(--font-display);font-size:28px", "wide");
    }, slug === "home");
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `public/share/${slug}.png` });
  }

  await page.goto(`${base}/resume`);
  // Links inside the site would point at this computer, so the file keeps only the outside ones.
  await page.$$eval("main a[href^='/']", (all) => all.forEach((a) => a.removeAttribute("href")));
  await page.pdf({ path: "public/Jithendra-Gudidha-Resume.pdf", preferCSSPageSize: true, tagged: true });
  writeFileSync(FINGERPRINT_FILE, `${fingerprint()}\n`);
  console.log(`Made ${slugs.length + 1} share pictures and the resume file.`);
} finally {
  await browser.close();
  server.kill();
}
