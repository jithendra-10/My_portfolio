import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  workers: 4,
  timeout: 30_000,
  use: {
    baseURL: "http://localhost:3210", channel: "chrome",
    // Use the real graphics card, so the 3D tests run the way visitors see it.
    launchOptions: { args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] },
  },
  webServer: { command: "npm run start -- -p 3210", url: "http://localhost:3210", reuseExistingServer: true },
});
