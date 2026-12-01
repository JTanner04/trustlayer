import { expect, test } from "@playwright/test";
import { newUser } from "./helpers";

// The core TrustLayer flow (US-03 to US-06) across two real accounts.
test("create, accept, complete, review, and show on the public profile", async ({ browser }) => {
  const alice = await newUser(browser, "Alice Tester");
  const bob = await newUser(browser, "Bob Tester");
  const title = `Logo design ${Date.now()}`;

  // Alice invites Bob.
  await alice.page.goto("/agreements/new");
  await alice.page.getByLabel("Agreement title").fill(title);
  await alice.page.getByLabel("Participant user ID").fill(bob.id);
  await alice.page.getByLabel(/Description/).fill("Three logo concepts and one revision.");
  await alice.page.getByRole("button", { name: "Create agreement" }).click();
  await expect(alice.page).toHaveURL(/\/agreements\/[0-9a-f-]{36}$/);
  await expect(alice.page.getByRole("heading", { name: "Waiting for acceptance" })).toBeVisible();
  const agreementUrl = alice.page.url();

  // Bob accepts and completes it.
  await bob.page.goto(agreementUrl);
  await expect(bob.page.getByRole("heading", { name: title })).toBeVisible();
  await bob.page.getByRole("button", { name: "Accept agreement" }).click();
  await bob.page.getByRole("button", { name: "Mark complete" }).click();
  await bob.page.getByRole("button", { name: "Confirm completion" }).click();
  await expect(bob.page.getByRole("link", { name: "Write a review" })).toBeVisible();

  // Bob reviews Alice.
  await bob.page.getByRole("link", { name: "Write a review" }).click();
  await bob.page.getByRole("radio", { name: "5 stars" }).check({ force: true });
  await bob.page.getByLabel("Your review").fill("Clear communication and delivered early.");
  await bob.page.getByRole("button", { name: "Submit review" }).click();
  await expect(bob.page).toHaveURL(agreementUrl);

  // The review has a verification record page (Failed without a Devnet signer, Verified with one).
  await bob.page.getByRole("link", { name: "View your review record" }).click();
  await expect(bob.page.getByRole("heading", { name: "Review verification" })).toBeVisible();

  // Anyone can see Alice's reputation without logging in.
  const visitor = await browser.newContext();
  const page = await visitor.newPage();
  await page.goto(`/profiles/${alice.id}`);
  await expect(page.getByRole("heading", { level: 1, name: "Alice Tester" })).toBeVisible();
  await expect(page.getByText("Clear communication and delivered early.")).toBeVisible();

  await Promise.all([alice.context.close(), bob.context.close(), visitor.close()]);
});

test("cannot create an agreement with yourself", async ({ browser }) => {
  const carol = await newUser(browser, "Carol Tester");
  await carol.page.goto("/agreements/new");
  await carol.page.getByLabel("Agreement title").fill("Solo work");
  await carol.page.getByLabel("Participant user ID").fill(carol.id);
  await carol.page.getByRole("button", { name: "Create agreement" }).click();
  // The browser check catches this once the workspace has loaded; before that the API rejects it.
  await expect(carol.page.getByRole("alert").filter({ hasText: /valid user ID|agreement with yourself/ })).toBeVisible();
  await expect(carol.page).toHaveURL(/\/agreements\/new$/);
  await carol.context.close();
});
