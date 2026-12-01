# Changelog

All notable TrustLayer changes are documented here.

## [Unreleased]

### Added

- Vercel frontend deployment guide (frontend on Vercel, API on Render), with
  setup, continuous deployment, smoke test, rollback, and handoff steps.
- Render backend deployment guide: PostgreSQL and Docker web-service setup,
  environment variables, optional Devnet signer, migrations, CD, and smoke test.
- Frontend unit and component test suite (Vitest + React Testing Library) with
  coverage floors enforced in CI.
- Playwright end-to-end tests for sign-up/login, the full agreement and review
  flow, public profiles, and route protection, on desktop and mobile viewports.
- CI jobs for frontend tests with coverage and for end-to-end tests, with
  coverage and Playwright reports uploaded as artifacts.
- Invite flow: public profiles offer **Start an agreement** and **Copy user ID**;
  the agreement form accepts `?participant=` and confirms the invitee's name.
- Login and sign-up continue to a safe same-site `?next=` path.
- Loading placeholders, error states with retry, and a branded 404 page.
- Confirmation messages after accepting or completing an agreement.
- Automated axe accessibility scans (WCAG 2.1 A/AA) in the E2E suite.
- Per-page titles, Open Graph tags on public profiles, a TrustLayer icon, and `robots.txt`.
- Content-Security-Policy header on all frontend responses.
- Milestone 3 frontend report, metrics report, AI-assisted workflow
  disclosure, and new desktop/tablet/mobile screenshots.
- Keyboard-only E2E checks (skip link, visible focus, full flow, 200% zoom reflow),
  Lighthouse results, and the semester retrospective.

### Changed

- Frontend now targets Node.js 22 (CI, Docker image, and `engines` for Vercel).
- Frontend Docker image uses Next.js standalone output and runs as a non-root user;
  `npm run start` runs the same standalone server.
- Added `npm run typecheck` (`next typegen && tsc`) and used it in CI.
- The API proxy allow-list moved to `frontend/app/lib/proxy-allowlist.ts`.
- Removed unused Next.js starter images and the default favicon.

### Security

- Upgraded Next.js and eslint-config-next from 16.3.6 to 16.4.6, which fixes a
  critical advisory and several high-severity ones. Among them is
  cross-client response injection in self-hosted apps that forward fetched
  responses, which is the pattern the API proxy uses. `npm audit --omit=dev`
  now reports 0 vulnerabilities.

### Fixed

- Sign out was hidden on screens narrower than 760px; it is now available on phones.
- The sign-out button ignored its intended font size because a broader reset rule won.
- 11 text colors below WCAG AA contrast; the agreements table could not be
  scrolled by keyboard.
- Workspace pages briefly showed half-loaded data ("Welcome back, .").
- Keyboard focus fell back to the top of the page after accepting, completing,
  or cancelling on an agreement; it now moves to the next control.
- `robots.txt` blocked public profiles from search engines (`/profile` prefix
  also matched `/profiles/`).

## [milestone-2] - November 2026

### Added

- Shareable public reputation pages at `/profiles/{userId}`.
- Sign out endpoint and workspace control for switching accounts safely.
- Workspace pages redirect to login when the session is missing or expired.
- Demo-account seed script (`axum-api/scripts/seed-demo-data.sh`).
- Backend unit suite, API workflow integration script, and coverage report.
- Milestone 2 QA, threat-model, OWASP, and peer-review documentation.

### Security

- Restrictive configurable API CORS via `FRONTEND_ORIGIN`.
- API/frontend security response headers and browser permissions policy.
- 16 KiB API request-body limit plus bounded server-side input validation.
- Minimum 32-character JWT secret requirement.
- Removed build-time dependency on externally fetched Google fonts.

## [milestone-1] - October 2026

### Added

- Registration/login, profiles, agreements, participant acceptance/completion,
  reviews, public verification data, and optional Solana Devnet memo records.
- PostgreSQL migrations and local setup/TA verification instructions.

## [milestone-0] - September 2026

### Added

- Project proposal, MVP scope, initial architecture, and product backlog.
