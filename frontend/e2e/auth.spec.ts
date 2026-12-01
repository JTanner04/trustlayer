import { expect, test } from "@playwright/test";
import { PASSWORD, signOut, signUp } from "./helpers";

test("sign up, sign out, and log back in", async ({ page }) => {
  const email = await signUp(page, "Erin Lopez");
  await signOut(page);

  // Workspace pages are protected once the session cookie is cleared.
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("rejects a wrong password", async ({ page }) => {
  const email = await signUp(page, "Finn Park");
  await signOut(page);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("not-the-right-password");
  await page.getByRole("button", { name: "Log in" }).click();
  // Next.js adds its own empty role="alert" route announcer, so match the message text.
  await expect(page.getByRole("alert").filter({ hasText: /\w/ })).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("signed-out visitors are sent to login", async ({ page }) => {
  await page.goto("/agreements");
  await expect(page).toHaveURL(/\/login$/);
});
