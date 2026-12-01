import { expect, test } from "@playwright/test";

test("homepage loads with a path to sign up", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/TrustLayer/);
  await expect(page.getByRole("link", { name: /sign up|get started|create/i }).first()).toBeVisible();
});

test("an unknown public profile shows not found", async ({ page }) => {
  const response = await page.goto("/profiles/00000000-0000-4000-8000-000000000000");
  expect(response?.status()).toBe(404);
});
