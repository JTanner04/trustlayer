# Milestone 3: frontend, UI/UX, integration, and testing

Owner: Jailin West. This covers the frontend half of the Milestone 3 work;
the API, database, containers, and CI pipeline are described in
[MILESTONE_3_DEPLOYMENT.md](MILESTONE_3_DEPLOYMENT.md).

## What changed since Milestone 2

| Area | Change | Why it matters |
| --- | --- | --- |
| Automated tests | 82 Vitest unit/component tests and 26 Playwright runs (13 flows × desktop and mobile). Both run in CI on every pull request. | The frontend previously had no tests; the course requires automated testing on every PR. |
| Participant picker | Public profiles have **Start an agreement** and **Copy user ID**. The new-agreement form accepts `?participant=`, and shows who the ID belongs to (“✓ Inviting Bob Chen”) or that no member has it. | Removes the error-prone step of pasting a raw UUID with no confirmation. |
| Return after login | Login and sign-up accept a same-site `?next=` path. Expired sessions and invite links from a signed-out visitor return to where they started. | The visitor's intent is not lost. Absolute and `//` URLs are rejected, so this is not an open redirect. |
| Loading and error states | Skeleton placeholders while workspace data loads; an inline error with **Try again**; route-level `loading.tsx`, `error.tsx`, and a branded `not-found.tsx`. | Pages no longer flash half-loaded data (“Welcome back, .”) or go blank during navigation. |
| Action feedback | Confirmations after accepting or completing an agreement; buttons show “Creating…” and are disabled while saving. | Users can see that their action worked, and can't double-submit. |
| Accessibility | Fixed 11 text colors below WCAG AA contrast; made the scrolling agreements table keyboard-focusable; restored **Sign out** on phones. Automated axe scans now guard every main page. | See the accessibility section below. |
| Metadata | Per-page titles (“Agreements \| TrustLayer”), Open Graph tags on public profiles, a TrustLayer icon instead of the default Next.js one, and `robots.txt` that keeps workspace pages out of search engines. | Clearer browser tabs and link previews; leftover starter assets removed. |
| Deployment | `output: "standalone"` with a Docker runtime image that runs as the non-root `node` user; Node 22; a Content-Security-Policy header; Next.js upgraded from 16.3.6 to 16.4.6 for security fixes. | The image shrank from 1.32 GB to 447 MB; shipped dependencies have 0 known vulnerabilities; Node 20 reached end-of-life in April 2026. |

## Running the frontend checks

```sh
cd frontend
npm ci
npm run lint
npm run typecheck        # generates Next route types, then runs tsc
npm run test:coverage    # unit + component tests with coverage floors
npm run build
```

End-to-end tests need the API running against a **disposable** database
(each run signs up new users):

```sh
npx playwright install chromium   # first time only
npm run build
npm run test:e2e                  # starts the production server automatically
E2E_BASE_URL=https://<public-url> npm run test:e2e   # same suite against the deployed site
```

## End-to-end coverage

Each flow runs on a desktop Chrome viewport and a Pixel 7 viewport.

| Spec | Flow |
| --- | --- |
| `auth.spec.ts` | Sign up → sign out → protected page redirects → log back in; wrong password rejected; signed-out visitors redirected |
| `agreement-flow.spec.ts` | Two real accounts: create → accept → complete → review → verification page → review on the public profile; self-agreement rejected |
| `invite.spec.ts` | Invite link pre-fills and names the participant; a signed-out visitor returns to the invite after sign-up; unknown ID flagged; branded 404 |
| `public.spec.ts` | Homepage loads; unknown profile returns 404 |
| `accessibility.spec.ts` | Axe WCAG 2.1 A/AA scan of 4 public and 7 signed-in pages |

## Accessibility

**Automated:** axe-core (WCAG 2.1 A and AA rules) reports **0 violations** on
`/`, `/login`, `/signup`, the 404 page, `/dashboard`, `/agreements`,
`/agreements/new`, `/reviews`, `/profile`, `/settings`, and a public profile,
at both viewport sizes. Before the fixes, the scan found 11 failing text colors
(contrast ratios from 2.37 to 4.35, against a required 4.5) and one scrollable
region that keyboard users could not reach.

**Manual keyboard checklist.** Jailin should complete this before the demo;
automated tools catch only part of accessibility problems.

- [ ] Tab from the top of each page: the skip link appears first and jumps to the main content.
- [ ] Every link, button, and form field can be reached and used with Tab, Shift+Tab, Enter, and Space.
- [ ] Focus is always visible (orange outline).
- [ ] The rating stars on the review form work with the arrow keys.
- [ ] Error and confirmation messages are announced by VoiceOver (macOS: Cmd+F5).
- [ ] Pages work at 200% browser zoom without content being cut off.

## Screenshots

Captured November 30, 2026 with the demo seed data, at desktop (1280 px), tablet
(820 px), and mobile (390 px) widths, in
[`docs/screenshots/milestone-3/`](screenshots/milestone-3/): login, dashboard,
public profile with the invite button, and the pre-filled invite form.

## Frontend risk register

| Risk | Likelihood | Impact | Mitigation | Owner |
| --- | --- | --- | --- | --- |
| A UI change breaks a core flow without anyone noticing | Medium | High | The E2E suite runs on every PR; CI must pass before merging | Jailin |
| Frontend can't reach the API after deployment (wrong `TRUSTLAYER_API_URL`) | Medium | High | Error state with retry instead of a blank page; deployment smoke checklist; `E2E_BASE_URL` run against the live site | Jailin + Jeremiah |
| A future change reintroduces contrast or keyboard problems | Medium | Medium | Axe scan in CI fails the PR | Jailin |
| The CSP blocks a new third-party script or image host | Low | Medium | The policy is in one place, `next.config.ts`; E2E runs against the production build with the CSP applied | Jailin |
| A dependency vulnerability in the Next.js/React stack | Medium | Medium | Pinned versions in `package-lock.json`; run `npm audit` and update before each release | Jailin |
| Flaky E2E tests erode trust in CI | Low | Medium | Fresh users per test, a disposable database, one retry in CI, and suites repeated locally to check stability | Jailin |

## Maintenance notes

- Upgrade Next.js and React together, then run `npm run typecheck` and the
  full E2E suite. Next.js 16 changes APIs between minor versions; read
  `node_modules/next/dist/docs/` first, as `frontend/AGENTS.md` says.
- Raise the coverage floors in `vitest.config.mts` when coverage improves.
  Don't lower them to get a PR through.
- New pages need a `metadata` title and an entry in the axe scan list in
  `e2e/accessibility.spec.ts`.

## Known limitations

- Members are found by user ID or invite link; there is no name search yet
  (US-09 needs a new API route).
- The CSP allows `'unsafe-inline'` scripts, which Next.js needs for its inline
  bootstrap without nonces. External script origins are still blocked.
- A workspace page opened directly while signed out redirects to `/login`
  without a return path. Only client-detected expired sessions and invite links
  carry `?next=`.
- Without a Solana Devnet signer, new reviews show verification as **Failed**;
  this is expected behavior, not a frontend error.
- Lighthouse scores still need to be recorded against the public URL once the
  app is deployed.

## Contribution statement (draft — Jailin to edit)

> Jailin West owned the TrustLayer frontend and UI/UX across all milestones.
> In Milestone 3 Jailin added the frontend unit and end-to-end test suites and
> their CI jobs, built the participant invite flow, added loading, error, and
> not-found states, fixed accessibility and mobile issues, prepared the
> frontend for standalone container deployment, and documented the work,
> including the disclosed AI-assisted workflow.
