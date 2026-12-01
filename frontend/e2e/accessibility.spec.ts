import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { newUser } from "./helpers";

// Automated WCAG 2.1 A/AA checks. Axe catches roughly a third of accessibility issues;
// the manual keyboard checklist in docs/MILESTONE_3_FRONTEND.md covers the rest.
// Scan the settled page: entrance animations fade text in, which axe would measure mid-fade.
test.use({ reducedMotion: "reduce" });

async function expectNoViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s) — ${v.help}`);
  expect(summary, `${label} accessibility violations`).toEqual([]);
}

test("public pages have no detectable WCAG A/AA violations", async ({ page }) => {
  for (const path of ["/", "/login", "/signup", "/this-page-does-not-exist"]) {
    await page.goto(path);
    await expectNoViolations(page, path);
  }
});

test("workspace pages have no detectable WCAG A/AA violations", async ({ browser }) => {
  const bob = await newUser(browser, "Bob Axe");
  const alice = await newUser(browser, "Alice Axe");
  const { page } = alice;
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/dashboard", "/agreements", "/agreements/new", "/reviews", "/profile", "/settings", `/profiles/${bob.id}`]) {
    await page.goto(path);
    await expect(page.locator("main").first()).toBeVisible();
    await expect(page.getByText("Loading your workspace…")).toHaveCount(0);
    await expectNoViolations(page, path);
  }
  await Promise.all([alice.context.close(), bob.context.close()]);
});
