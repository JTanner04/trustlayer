import { expect, test } from "@playwright/test";
import { newUser, PASSWORD, signUp, uniqueEmail } from "./helpers";

test("a public profile's invite link pre-fills the agreement form", async ({ browser }) => {
  const bob = await newUser(browser, "Bob Invitee");
  const alice = await newUser(browser, "Alice Inviter");

  await alice.page.goto(`/profiles/${bob.id}`);
  await alice.page.getByRole("link", { name: "Start an agreement with Bob" }).click();
  await expect(alice.page).toHaveURL(new RegExp(`/agreements/new\\?participant=${bob.id}$`));
  await expect(alice.page.getByLabel("Participant user ID")).toHaveValue(bob.id);
  await expect(alice.page.getByText("✓ Inviting Bob Invitee")).toBeVisible();

  await Promise.all([alice.context.close(), bob.context.close()]);
});

test("a signed-out visitor returns to the invite after signing up", async ({ browser, page }) => {
  const bob = await newUser(browser, "Bob Host");
  await page.goto(`/profiles/${bob.id}`);
  await page.getByRole("link", { name: "Start an agreement with Bob" }).click();
  await expect(page).toHaveURL(/\/login\?next=/);

  // Switching to sign-up keeps the destination.
  await page.getByRole("link", { name: /create an account/i }).click();
  await page.getByLabel("Full name").fill("Visitor Person");
  await page.getByLabel("Email address").fill(uniqueEmail("visitor"));
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(new RegExp(`/agreements/new\\?participant=${bob.id}$`));
  await expect(page.getByText("✓ Inviting Bob Host")).toBeVisible();
  await bob.context.close();
});

test("an unknown ID is flagged before submitting", async ({ page }) => {
  await signUp(page, "Gail Lookup");
  await page.goto("/agreements/new");
  await page.getByLabel("Participant user ID").fill("00000000-0000-4000-8000-000000000000");
  await expect(page.getByText("No TrustLayer member has this ID.")).toBeVisible();
});

test("unknown pages show the TrustLayer not-found page", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "We couldn’t find that page." })).toBeVisible();
});
