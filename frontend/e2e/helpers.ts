import { expect, type Browser, type Page } from "@playwright/test";

export const PASSWORD = "e2e-password-2026";

/** A fresh email per call so the suite can run repeatedly against the same database. */
export function uniqueEmail(label: string) {
  return `${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@e2e.trustlayer.test`;
}

export async function signUp(page: Page, name: string, email = uniqueEmail(name.split(" ")[0].toLowerCase())) {
  await page.goto("/signup");
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: `Welcome back, ${name.split(" ")[0]}.` })).toBeVisible();
  return email;
}

export async function userId(page: Page) {
  await page.goto("/settings");
  const code = page.locator("code").filter({ hasText: /^[0-9a-f-]{36}$/ });
  await expect(code).toBeVisible();
  return (await code.textContent())!.trim();
}

/** A separate browser context is a separate person with their own session cookie. */
export async function newUser(browser: Browser, name: string) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await signUp(page, name);
  return { context, page, id: await userId(page) };
}

export async function signOut(page: Page) {
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
}
