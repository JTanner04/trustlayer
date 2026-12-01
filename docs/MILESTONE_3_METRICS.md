# Milestone 3 metrics report

The course asks for coverage trends, a code-quality indicator, and deployment
frequency. The frontend numbers below were measured on November 30, 2026 on
branch `milestone-3/frontend-polish`. Sections marked **TODO (team)** need
values only the team has: backend coverage reruns, the live deployment, and
the release date.

## 1. Coverage trend

| Milestone | Backend line coverage (`axum-api`) | Frontend line coverage | Frontend tests |
| --- | ---: | ---: | --- |
| Milestone 1 (Sep 30) | not measured | none (no frontend tests) | 0 |
| Milestone 2 (Nov 2) | 37.40% ([report](MILESTONE_2_COVERAGE.md)) | none (no frontend tests) | 0 |
| Milestone 3, test PR | **TODO (team):** rerun `axum-api/scripts/coverage.sh` | 88.50% | 64 unit + 14 E2E runs |
| Milestone 3, polish PR | **TODO (team)** | **87.57%** (branches 81.46%) | 82 unit + 26 E2E runs |

Frontend coverage covers `app/lib` and `app/components`, measured with Vitest
and V8 (`npm run test:coverage`). The coverage dipped slightly between the two
PRs because new UI code was added faster than tests; the figure stays well
above the floors.

**Target and justification.** CI fails below **80% lines / 80% statements /
70% branches / 70% functions** (set in `frontend/vitest.config.mts`). That is
about 8 points under the measured value. The floor is tight enough to catch a
PR that adds untested UI, with enough margin to avoid failing on harmless
refactors. Code that only runs inside Next.js on the server (route handlers,
`page.tsx` wrappers) is covered by the end-to-end suite instead of mocked
unit tests. That is the same split as the backend's unit tests plus API
integration script.

## 2. Code-quality indicators

| Indicator | Value | How measured |
| --- | --- | --- |
| ESLint (Next.js core-web-vitals + TypeScript rules) | **0 errors, 0 warnings** | `npm run lint` |
| TypeScript strict mode | **0 errors** | `npm run typecheck` |
| Accessibility (axe-core, WCAG 2.1 A/AA) | **0 violations** on 11 pages × 2 viewports (was 12 distinct issues before the fixes) | `e2e/accessibility.spec.ts` |
| Known vulnerabilities in shipped dependencies | **0** (was 1 critical in Next.js 16.3.6, fixed by upgrading to 16.4.6) | `npm audit --omit=dev` |
| Known vulnerabilities in dev-only tooling | 8 (7 moderate, 1 high), all from `minimatch` in the typescript-eslint lint toolchain; none ship in the app | `npm audit` |
| E2E stability | 52 / 52 passing when the suite was repeated twice (`--repeat-each=2`) | `npx playwright test --repeat-each=2` |
| Frontend production image size | **447 MB**, down from 1.32 GB (−66%) after switching to standalone output | `docker images` |

**TODO (team):** add Clippy's warning count (expected 0, because CI denies
warnings) and Lighthouse scores (Performance, Accessibility, Best Practices,
SEO) for `/` and a public profile, measured against the public URL.

## 3. Deployment frequency

**TODO (team), once CD is running.** Recommended way to measure it, so the
number comes from records rather than memory:

```sh
# Production deployments = successful runs of the deploy workflow on main
gh run list --workflow <deploy-workflow>.yml --branch main --status success --limit 100 \
  --json createdAt --jq 'length'
```

Report deployments per week from the first deploy to the `v1.0` tag, and list
the dates in a small table. Until CD exists, the closest substitute is merges
to `main` per week (`git log --merges --since=<date> main`). Label it clearly
as merges, not deployments.

## 4. Delivery activity (context)

| Period | Commits on `main` | Tags |
| --- | ---: | --- |
| Through Milestone 2 (Nov 2) | 16 | `milestone-0`, `milestone-1`, `milestone-2` |
| Milestone 3 so far | see `git log milestone-2..main` after merging | `milestone-3` and `v1.0` still to tag |
