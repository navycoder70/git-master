import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  timeout: 60000,
  workers: 1,
  use: {
    channel: process.env.BROWSER || "msedge",
    baseURL: process.env.BASE_URL || "http://127.0.0.1:4173/git-master/",
    viewport: { width: 1440, height: 960 },
  },
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "npm run preview -- --host 127.0.0.1",
        url: "http://127.0.0.1:4173/git-master/",
        reuseExistingServer: false,
      },
});
