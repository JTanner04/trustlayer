# Changelog

All notable TrustLayer changes are documented here.

## [Unreleased]

### Added

- Frontend unit and component test suite (Vitest + React Testing Library) with
  coverage floors enforced in CI.
- Playwright end-to-end tests for sign-up/login, the full agreement and review
  flow, public profiles, and route protection, on desktop and mobile viewports.
- CI jobs for frontend tests with coverage and for end-to-end tests, with
  coverage and Playwright reports uploaded as artifacts.

### Changed

- Frontend now targets Node.js 22 (CI and Docker image).
- The API proxy allow-list moved to `frontend/app/lib/proxy-allowlist.ts`.

### Fixed

- Sign out was hidden on screens narrower than 760px; it is now available on phones.
- The sign-out button ignored its intended font size because a broader reset rule won.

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
