# AI-assisted workflow disclosure (Milestone 3)

Milestone 3 asks for one feature or refactor built with a disclosed AI-assisted
workflow, plus a record of what the AI was asked, what was accepted, edited, or
rejected, and why. This record covers Jailin West's frontend work, done with
**Claude Code** (Anthropic) running in the project repository.

**Disclosed feature: the participant picker.** It covers the invite link, the
live member lookup, the copy-ID buttons, and the safe return path after login.
The frontend test suite and UI hardening in the same branches were also built
in this workflow, and they are recorded here too.

## How the AI was used

- The AI read the course milestone PDF, `docs/MILESTONE_3_DEPLOYMENT.md`, and
  the existing code, then proposed a written plan. Jailin approved the plan
  before any code was written.
- The AI ran commands in the repository: tests, builds, Docker, and Playwright
  against a disposable PostgreSQL container. It worked on feature branches
  only. Jailin opened the pull requests and decides what merges to `main`.
- Every change reached `main` only through a pull request, with CI and human
  review.

## Prompts and outcomes

| # | What Jailin asked | What the AI produced | Outcome and why |
| --- | --- | --- | --- |
| 1 | "Plan out what needs to be done for [my Milestone 3 responsibilities]." | A prioritized plan: frontend tests, UI/UX polish, deployment readiness, docs. | **Accepted.** It matched the course rubric. The rubric needs automated tests on every PR, and the frontend had none. |
| 2 | Approve the plan and start with testing. | Vitest + Testing Library unit tests, Playwright E2E tests on desktop and mobile, and CI jobs. | **Accepted with fixes.** See "Errors caught" 1–4. |
| 3 | "Push this to a branch so I can test it before merging." | Commit and push to `milestone-3/frontend-tests`. It pointed out that CI only runs on pull requests, not branch pushes. | **Accepted.** Jailin opened the PR in GitHub to keep control of what merges. |
| 4 | "This test failed, why?" (pasted CI log: `Cannot find name 'LayoutProps'`) | Diagnosed its own earlier mistake (error 5) and added `npm run typecheck` (`next typegen && tsc`). | **Accepted.** The fix was checked by reproducing the failure on a clean checkout first. |
| 5 | "Make a branch with all those updates." | The participant picker, loading/error/404 pages, accessibility fixes, standalone Docker image, CSP, and docs. | **Accepted with fixes.** See errors 6–7 and the rejected suggestions below. |

## Errors caught during the work

These are mistakes the AI made, or that its tests exposed, and how each was handled.

1. **Infinite render loop in a test mock.** The `useRouter` mock returned a new
   object on every render, so the workspace provider kept refetching until
   Node ran out of memory. **Edited:** the mock now returns a stable object, as
   the real Next.js router does. The app itself was not affected.
2. **Brittle selectors.** Next.js adds its own empty `role="alert"` route
   announcer, which made "find the alert" selectors ambiguous. **Edited:**
   selectors now match the message text.
3. **Real bug found, not hidden: sign-out was unavailable on phones.** The
   mobile CSS hid the button below 760px. **Fixed in the app**, and checked
   with screenshots at both sizes.
4. **Flaky E2E test.** Under parallel load, pages took more than 5 seconds to
   render. **Edited:** a 10-second assertion timeout and two CI workers. The
   proper fix, a workspace loading state, was delivered in the next branch.
5. **CI type check ran before the build.** The AI moved `tsc` ahead of
   `next build`, which breaks on a clean CI machine because Next generates the
   `LayoutProps` type during the build. It passed locally only because `.next/`
   was left over. **Caught by CI**, then fixed with `next typegen`. Lesson
   recorded: check from a clean checkout, not a warm one.
6. **Accessibility scan reported false failures from animations.** Axe measured
   text while it was still fading in. **Edited:** scans run with reduced motion,
   which the CSS already supports. The real contrast failures were fixed by
   slightly darkening 11 text colors.
7. **`next start` and standalone output.** Enabling `output: "standalone"` made
   `next start` print an unsupported-config warning. **Edited:** `npm run start`
   now runs the standalone server through a small script, the same way Docker does.

8. **Vulnerable framework version found while gathering metrics.** `npm audit`
   flagged a critical Next.js advisory in 16.3.6. **Accepted:** an upgrade to the
   patched 16.4.6, after checking that release's docs for breaking changes. All
   lint, type, unit, build, E2E, and Docker checks were re-run on the new version.

## AI suggestions rejected or deferred

| Suggestion | Decision | Reason |
| --- | --- | --- |
| Add profile search (US-09), which needs a new API route. | **Deferred** | It is a backend change owned by Jeremiah. The invite link removes most of the pain of pasting IDs without touching the API. |
| Nonce-based Content-Security-Policy. | **Rejected for now** | Nonces force every page to render dynamically and need extra proxy code. A static policy (`'unsafe-inline'` for Next's inline bootstrap scripts) already blocks third-party script origins, framing, and plugins. |
| Replace the Milestone 2 screenshots in place. | **Rejected** | They are evidence for an already-submitted milestone. New screenshots went in `docs/screenshots/milestone-3/`. |
| Edit the submitted Milestone 2 report to say `npm run typecheck`. | **Rejected** | Submitted milestone documents stay unchanged. Only current docs were updated. |

## How AI output was verified

- Every change ran through lint, the type check, 82 unit tests with coverage
  floors, the production build, and 26 Playwright tests (13 flows × 2
  viewports), repeated to check for flakiness.
- The Docker image was built and started, and the container was checked to run
  as the non-root `node` user.
- Screenshots were reviewed by eye at desktop, tablet, and mobile sizes.
- Final acceptance is human: Jailin reviews each PR diff and runs CI before
  merging, and Jeremiah reviews as the second team member.

> **Jailin:** add one or two sentences in your own words about what you
> changed or pushed back on while reviewing, so the record reflects your
> judgment as well as the tool's.
