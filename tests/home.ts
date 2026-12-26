import type { Page } from "@playwright/test";

/** Opens the home page and skips the opening scene with a key, as a visitor can. */
export async function home(page: Page) {
  await page.goto("/");
  await page.keyboard.press("Shift");
}
