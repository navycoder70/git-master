import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) =>
    console.log("PAGEERROR", error.message.slice(0, 1100)),
  );
  page.on("console", (msg) => {
    if (msg.type() === "error") console.log(msg.text().slice(0, 1200));
  });
  page.on("dialog", (d) => d.accept());
  await page.goto("./");
  await expect(page.locator(".graph g")).toHaveCount(5, { timeout: 9000 });
});
test("graph, merge, reload, language and file editor", async ({ page }) => {
  await page.waitForTimeout(1200);
  if (process.env.SHOTS) await page.screenshot({ path: "docs/desktop.png" });
  await page.locator(".action .primary").click();
  await expect(page.locator(".graph g")).toHaveCount(6);
  await page.reload();
  await expect(page.locator(".graph g")).toHaveCount(6);
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.locator("h1")).toHaveText("Git Playground");
  await page.locator(".pipeline button").first().click();
  await page.getByText("README.md ✎").click();
  await page.locator("dialog textarea").fill("Hello");
  await page.getByText("Save", { exact: true }).click();
  await expect(page.locator(".action code")).toHaveText("git add .");
});
test("guided rejection and repair on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByText("Adım adım öğren").click();
  for (let i = 0; i < 13; i++) {
    await expect(page.locator(".mission b")).toContainText(i + 1 + "/13");
    await page.locator(".tour .primary").click();
    if (i === 10)
      await expect(page.locator(".mentor p")).toContainText("reddedildi");
  }
  await expect(page.locator(".mission b")).toContainText("İki çalışma");
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(390);
  if (process.env.SHOTS)
    await page.screenshot({ path: "docs/mobile.png", fullPage: true });
});
test("resolve a conflict and earn XP", async ({ page }) => {
  await page.locator("nav button").nth(2).click();
  await page.locator(".row").nth(2).click();
  const run = async (cmd: string) => {
    await page.locator("#line").fill(cmd);
    await page.locator("#line").press("Enter");
  };
  await expect(page.locator("h1")).toHaveText("Renk çakışması");
  await run("git merge dev");
  await expect(page.locator("dialog textarea")).toBeVisible();
  if (process.env.SHOTS) await page.screenshot({ path: "docs/conflict.png" });
  await page.locator(".merge button").last().click();
  await page.getByText("Kaydet ve hazırla").click();
  await expect(page.locator(".action .primary")).toBeEnabled();
  await run("git commit -m Red");
  await expect(page.locator(".xp")).toContainText("50 XP");
  await page.reload();
  await expect(page.locator(".xp")).toContainText("50 XP");
});
test("lesson alternative solution and command palette", async ({ page }) => {
  await page.locator("nav button").nth(1).click();
  await page.locator(".row").nth(3).click();
  await expect(page.locator("h1")).toHaveText("Kayda hazırla");
  await page.locator("#line").fill("git add .");
  await page.locator("#line").press("Enter");
  await expect(page.locator(".xp")).toContainText("20 XP");
  await page.keyboard.press("Control+k");
  await page.locator("#search").fill("git status");
  await expect(page.locator("dialog details[open] summary code")).toHaveText(
    "git status",
  );
  await page.getByText("Terminalde dene").first().click();
  await expect(page.locator("#line")).toHaveValue("git status");
});
