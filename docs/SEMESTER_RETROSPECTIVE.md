# TrustLayer semester retrospective

Team: Jeremiah Tanner (API, database, containers, CI, Solana) and Jailin West
(frontend, UI/UX, frontend integration, testing). Each person wrote the section
for their own area; the team section is written together.

## Timeline

| Milestone | Date | Frontend outcome |
| --- | --- | --- |
| 0 — Propose | Sep 2 | Proposal, personas, and the MVP flow: agree, complete, review, verify |
| 1 — Build | Sep 30 | Next.js app: homepage, login/sign-up, and workspace pages, first as a static shell, then wired to the Axum API through a server-side proxy so the JWT stays in an HttpOnly cookie |
| 2 — Test | Nov 2 | Public reputation pages, sign-out, session-expiry redirects, show-password toggle, demo seed data, cross-viewport screenshots |
| 3 — Deploy | Dec | Frontend test suites in CI, invite flow, loading/error states, accessibility fixes, standalone container, security patch |

## Frontend (Jailin West)

### What went well

- **Building the UI shell first paid off.** In Milestone 1, I built every
  workspace page against local data before the API existed. When Jeremiah's
  endpoints landed, integration meant swapping one data provider
  (`preview-context.tsx`) instead of rewriting pages.
- **Keeping the JWT out of the browser.** Routing all API calls through a
  Next.js proxy with an allow-list kept the token in an HttpOnly cookie. That
  decision never had to be revisited, and the Milestone 2 security review
  passed it.
- **Tests found real bugs, not just regressions.** When the frontend tests
  arrived in Milestone 3, they caught bugs users would actually hit:
  - **Sign out** was hidden on phones.
  - 11 text colors failed contrast requirements.
  - A scrolling table couldn't be reached by keyboard.
  - Keyboard focus was lost after accepting or completing an agreement.
  - Our own `robots.txt` hid public profiles from search engines.
- **Feature-branch PRs with CI.** Splitting Milestone 3 into a tests PR and a
  polish PR kept each review small. CI caught a type-check ordering mistake
  before it reached `main`.

### What didn't go well

- **Frontend tests came too late.** Milestones 1 and 2 had backend tests but
  no frontend tests, so the mobile sign-out bug shipped in Milestone 2 and sat
  there for a month. Next time, the first UI page and its first test go in
  together.
- **The UUID-pasting step stayed too long.** From Milestone 1 until the
  Milestone 3 invite link, creating an agreement meant copying a raw user ID
  with no confirmation of who it belonged to. It was the most confusing part
  of the app, and it was visible in every demo.
- **Framework churn.** Next.js 16 changed APIs between minor versions. For
  example, `retry` replaced `unstable_retry` on error pages, and route types
  are generated during the build. Reading the bundled docs in
  `node_modules/next/dist/docs/` before writing code fixed this, but only once
  it became a habit.
- **Security updates were reactive.** The pinned Next.js version had a
  critical advisory that we only found while collecting metrics. A scheduled
  `npm audit` in CI would have caught it weeks earlier.

### What I'd do differently

1. Write the first Playwright test for a flow the same day the flow works.
2. Run axe and a keyboard-only pass on every new page, not at the end.
3. Add `npm audit --omit=dev` to CI and fail the build on high or critical
   issues.
4. Design the "find a person" step (invite link or search) in Milestone 1,
   since every core flow depends on it.

### Course concepts in my part of the project

| Concept | Where it shows up |
| --- | --- |
| Requirements and personas | Invite flow designed around the "share your profile link" use case |
| Design patterns | Provider/context pattern for workspace data; proxy pattern for API access |
| Testing | Unit/component (Vitest), end-to-end (Playwright), accessibility (axe, keyboard), coverage floors |
| Security | HttpOnly session cookie, proxy allow-list, CSP, safe `?next=` redirects, dependency patching |
| CI/CD and deployment | Test and E2E jobs on every PR; standalone, non-root container image |
| Maintenance | Risk register and maintenance notes in [MILESTONE_3_FRONTEND.md](MILESTONE_3_FRONTEND.md) |
| AI-assisted development | [AI_ASSISTED_WORKFLOW.md](AI_ASSISTED_WORKFLOW.md) |

## Backend, data, and deployment (Jeremiah Tanner)

### What went well

I owned the Rust/Axum backend architecture, PostgreSQL integration, the
agreement and review workflow, and the privacy-preserving Solana Devnet
verification path. Building the normal application workflow before enabling
the optional blockchain signer kept the core MVP usable even when Devnet or a
funded test wallet was unavailable. The backend's validation, JWT controls,
restricted CORS, response headers, database migrations, and API integration
test gave us a solid base before containerization.

### What was challenging

The project combined a new Rust stack, PostgreSQL lifecycle management, a
separate Next.js frontend, and optional Solana RPC calls. The most difficult
part was making those pieces reproducible for another computer while keeping
keys and secrets out of Git. Database-dependent tests and coverage also take
more setup than pure unit tests, which made it important to separate fast unit
tests from an end-to-end API flow.

### What I learned and would improve

I learned to treat deployment as an application feature: bind to the hosting
port, expose process and database-readiness endpoints, use immutable container
images, require CI before releases, and document every environment variable.
The Next.js security update also reinforced that dependency auditing belongs in
CI, not only during release preparation. In a future version, I would extract
database and Solana adapters from `main.rs` earlier, which would make unit
coverage faster and let us raise the backend coverage target with meaningful
mocks.

### Next steps after the course

I would connect the published release images to a managed PostgreSQL host,
enable automated deploy hooks only after a staging smoke test, add monitored
database backups and secret rotation, and revisit profile-name search after
defining privacy and abuse-prevention rules. The current invite-link flow is a
safer v1 alternative because it avoids making the public user directory
searchable by default.

## Team (written together)

**TODO (team):**

- **Process:** how the sprint, branch, and PR workflow in
  [DEVELOPMENT_WORKFLOW.md](DEVELOPMENT_WORKFLOW.md) worked in practice.
- **Collaboration:** how work was split and reviewed, and what you'd change.
- **Against the proposal's success criteria:** which ones were met, partly
  met, or dropped, and why.
- **If we kept building TrustLayer:** for example, profile search (US-09),
  disputes (US-11), and wallet ownership proof (US-07).
