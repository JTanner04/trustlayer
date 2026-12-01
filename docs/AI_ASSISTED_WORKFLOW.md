# AI-assisted workflow disclosure (Milestone 3)

Milestone 3 asks for one feature or refactor built with a disclosed
AI-assisted workflow, and a record of how the AI's output was handled.

## Summary

Jailin West used **Claude Code** (Anthropic) as an assistant on the Milestone 3
frontend work. It helped with:

- Planning the remaining frontend work against the milestone requirements.
- Building and updating features. The disclosed feature is the **agreement
  invite flow**: the "Start an agreement" link on public profiles, the
  pre-filled participant field with name lookup, and the copy-ID buttons.
- Writing and running tests: unit and component tests, end-to-end tests,
  accessibility checks, and Lighthouse runs.
- Fixing the bugs those tests found, and drafting documentation.

Jailin directed the work, reviewed the changes, and decided what was merged.
Everything reached `main` through pull requests with passing CI checks.

## What was accepted, changed, or rejected

| Outcome | Examples | Why |
| --- | --- | --- |
| **Accepted** | The invite flow; loading and error states; the frontend test suites; accessibility and mobile fixes; a Next.js security update | Each change passed lint, type checks, tests, and a review of the result before it was merged. |
| **Changed** | Several tests were corrected after they failed for the wrong reason; a CI step was reordered after it failed on GitHub; a `robots.txt` rule was fixed after Lighthouse showed it hid public profiles | The AI's first version was not always right. Problems were caught by CI, tests, or measurements and fixed before merging. |
| **Rejected or deferred** | Adding profile search (it needs a backend change owned by Jeremiah); a stricter nonce-based security policy (more complexity than this project needs); editing documents from earlier, already-submitted milestones | These were out of scope, owned by a teammate, or not worth the added complexity. |

## How the work was checked

- Automated checks on every change: lint, the type check, unit tests with
  minimum coverage, the production build, and end-to-end tests on desktop and
  mobile, run in CI on every pull request.
- Screenshots reviewed at desktop, tablet, and mobile sizes.
- Accessibility checked with automated scans, keyboard-only tests, and
  Lighthouse.
- Final decisions stayed with the team: Jailin approved and merged each pull
  request, and Jeremiah reviews as the second team member.
