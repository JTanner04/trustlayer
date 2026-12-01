import { expect, test, type Page } from "@playwright/test";
import { newUser, PASSWORD, signUp, uniqueEmail } from "./helpers";

// Keyboard-only checks from the manual accessibility checklist in docs/MILESTONE_3_FRONTEND.md.
// Desktop only: phones are not operated with a hardware Tab key.
test.skip(({ isMobile }) => isMobile, "Keyboard navigation is checked on desktop");

/** Press Tab until the focused element's accessible text matches, like a keyboard user would. */
async function tabTo(page: Page, name: RegExp, max = 80) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    const label = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return "";
      const labelled = el.getAttribute("aria-label") ?? (el.id ? document.querySelector(`label[for="${el.id}"]`)?.textContent : null) ?? el.closest("label")?.textContent;
      return `${labelled ?? ""} ${el.textContent ?? ""} ${(el as HTMLInputElement).value ?? ""}`.trim();
    });
    if (name.test(label)) return;
  }
  throw new Error(`Could not reach ${name} with the Tab key`);
}

/** Every element that receives keyboard focus must show a visible focus indicator. */
async function focusIndicatorsOnTabPath(page: Page, stops = 40) {
  const missing: string[] = [];
  for (let i = 0; i < stops; i++) {
    await page.keyboard.press("Tab");
    const result = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const style = getComputedStyle(el);
      const outline = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
      const ring = style.boxShadow !== "none";
      return { ok: outline || ring, label: `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 40)}"` };
    });
    if (result && !result.ok) missing.push(result.label);
  }
  return [...new Set(missing)];
}

test("the skip link is the first stop and jumps to the main content", async ({ page }) => {
  for (const path of ["/login", "/signup"]) {
    await page.goto(path);
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveText(/skip to/i);
  }
  await signUp(page, "Kay Board");
  await page.keyboard.press("Tab");
  const skip = page.locator(":focus");
  await expect(skip).toHaveText(/skip to content/i);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#workspace-content$/);
});

test("focus is visible on every keyboard stop", async ({ page }) => {
  await page.goto("/login");
  expect(await focusIndicatorsOnTabPath(page, 15), "/login").toEqual([]);
  await signUp(page, "Fay Cuss");
  for (const path of ["/dashboard", "/agreements", "/agreements/new", "/settings"]) {
    await page.goto(path);
    expect(await focusIndicatorsOnTabPath(page), path).toEqual([]);
  }
});

test("the whole agreement flow works with only the keyboard", async ({ browser, page }) => {
  const bob = await newUser(browser, "Bob Keys");

  // Sign up using only Tab, typing, and Enter.
  await page.goto("/signup");
  await tabTo(page, /full name/i); await page.keyboard.type("Alice Keys");
  await tabTo(page, /email address/i); await page.keyboard.type(uniqueEmail("alicekeys"));
  await tabTo(page, /^password/i); await page.keyboard.type(PASSWORD);
  await tabTo(page, /confirm password/i); await page.keyboard.type(PASSWORD);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/dashboard$/);

  // Create an agreement.
  await page.goto("/agreements/new");
  await tabTo(page, /agreement title/i); await page.keyboard.type("Keyboard-only agreement");
  await tabTo(page, /participant user id/i); await page.keyboard.type(bob.id);
  await expect(page.getByText("✓ Inviting Bob Keys")).toBeVisible();
  await tabTo(page, /create agreement/i); await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/agreements\/[0-9a-f-]{36}$/);
  const agreementUrl = page.url();

  // Bob accepts and completes with the keyboard; confirmations are in live regions.
  await bob.page.goto(agreementUrl);
  // After each step, focus moves to the next control instead of jumping to the top of the page.
  await tabTo(bob.page, /accept agreement/i); await bob.page.keyboard.press("Enter");
  await expect(bob.page.getByRole("status").filter({ hasText: "Agreement accepted" })).toBeVisible();
  await expect(bob.page.getByRole("button", { name: "Mark complete" })).toBeFocused();
  await bob.page.keyboard.press("Enter");
  await expect(bob.page.getByRole("button", { name: "Confirm completion" })).toBeFocused();
  await bob.page.keyboard.press("Tab"); // Cancel returns focus to "Mark complete"
  await bob.page.keyboard.press("Enter");
  await expect(bob.page.getByRole("button", { name: "Mark complete" })).toBeFocused();
  await bob.page.keyboard.press("Enter");
  await bob.page.keyboard.press("Enter"); // Confirm completion
  await expect(bob.page.getByRole("status").filter({ hasText: "Marked complete" })).toBeVisible();
  await expect(bob.page.getByRole("link", { name: "Write a review" })).toBeFocused();

  // Rating stars are a radio group: arrow keys move between ratings.
  await bob.page.keyboard.press("Enter");
  await expect(bob.page).toHaveURL(/\/review$/);
  // Wait for the page to finish loading before tabbing, as a keyboard user would.
  await expect(bob.page.getByRole("heading", { name: "Share your experience" })).toBeVisible();
  await tabTo(bob.page, /1 star/i);
  await bob.page.keyboard.press("Space");
  await expect(bob.page.getByText("1 out of 5 stars")).toBeVisible();
  await bob.page.keyboard.press("ArrowRight");
  await bob.page.keyboard.press("ArrowRight");
  await bob.page.keyboard.press("ArrowRight");
  await expect(bob.page.getByText("4 out of 5 stars")).toBeVisible();
  await tabTo(bob.page, /your review/i); await bob.page.keyboard.type("Reviewed without a mouse.");
  await tabTo(bob.page, /submit review/i); await bob.page.keyboard.press("Enter");
  await expect(bob.page).toHaveURL(agreementUrl);

  // A validation error is announced through role="alert".
  await page.goto("/agreements/new");
  await tabTo(page, /create agreement/i);
  await page.evaluate(() => document.querySelector("form")?.setAttribute("novalidate", ""));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: "Add a title" })).toBeVisible();
  await bob.context.close();
});

test("pages reflow at 200% zoom without sideways scrolling", async ({ browser }) => {
  // 200% browser zoom on a 1280×800 window leaves a 640×400 CSS-pixel viewport (WCAG 1.4.4 / 1.4.10).
  const user = await newUser(browser, "Zoe Om");
  await user.page.setViewportSize({ width: 640, height: 400 });
  const overflowing: string[] = [];
  for (const path of ["/", "/login", "/dashboard", "/agreements", "/agreements/new", "/reviews", "/settings", `/profiles/${user.id}`]) {
    await user.page.goto(path);
    const wide = await user.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (wide > 1) overflowing.push(`${path} (+${wide}px)`);
  }
  expect(overflowing).toEqual([]);
  await user.context.close();
});
