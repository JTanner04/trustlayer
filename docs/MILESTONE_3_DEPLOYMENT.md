# Milestone 3 deployment guide

This guide covers the deployment work owned by Jeremiah: the Axum API,
PostgreSQL integration, containerization, CI, and the optional Solana verifier.
It is written so a TA can run the production-shaped stack locally without a
cloud account.

## Containerized stack

Prerequisites: Docker Desktop (or Docker Engine with Compose) and Git. From the
repository root:

```sh
cp .env.docker.example .env
# Edit .env: use a URL-safe database password and a random JWT secret of 32+ characters.
docker compose up --build
```

The three services are:

| Service | Address | Purpose |
| --- | --- | --- |
| `frontend` | http://localhost:3000 | Next.js web interface |
| `api` | http://localhost:3001/health | Rust/Axum API (`/ready` also checks PostgreSQL) |
| `db` | internal Compose network | PostgreSQL 16 persistent database |

The API waits for PostgreSQL to pass `pg_isready`, then runs the committed SQLx
migrations automatically on startup. Its `/health` endpoint reports process
health and `/ready` verifies a live database query. Stop the stack with `docker compose down`; use
`docker compose down -v` only when intentionally deleting local database data.

## Deployment environment

Deploy the frontend and API as separate containers/services and use a managed
PostgreSQL instance (or deploy the full Compose stack on one trusted host).
Set the following values in the hosting provider's secret/environment-variable
settings, never in Git:

| Variable | API | Frontend | Notes |
| --- | --- | --- | --- |
| `DATABASE_URL` | Required | No | Managed PostgreSQL connection string with TLS if required by the host. |
| `JWT_SECRET` | Required | No | Random, private, at least 32 characters. |
| `FRONTEND_ORIGIN` | Required | No | Exact public frontend origin, such as `https://app.example.edu`. |
| `PORT` | Usually provided | No | Hosting provider's API listen port. |
| `TRUSTLAYER_API_URL` | No | Required | Internal API URL reachable from the Next.js server. |
| `SOLANA_RPC_URL` | Optional | No | Devnet RPC endpoint. |
| `SOLANA_KEYPAIR_PATH` | Optional | No | Securely mounted path to a Devnet-only signer; never commit the keypair. |

For a public deployment, update `FRONTEND_ORIGIN` to the final HTTPS frontend
URL before starting the API. Confirm the frontend proxy can reach its internal
`TRUSTLAYER_API_URL`, then verify `/health`, registration, login, an agreement,
and a review from the public URL.

## CI and continuous delivery

GitHub Actions workflow [ci.yml](../.github/workflows/ci.yml) runs on every
pull request and push to `main`:

1. Rust formatting, six unit tests, and Clippy with warnings denied.
2. A PostgreSQL-backed API integration flow that must print ten `PASS` lines.
3. Frontend ESLint, TypeScript checking, and a production build.

Treat a green CI run and peer review as required before merging a deployment
branch to `main`.

Pushing an annotated `v*` release tag starts
[`release-containers.yml`](../.github/workflows/release-containers.yml). It
runs the Rust formatting/tests/Clippy and frontend lint/type/coverage/build
checks again, then builds and publishes immutable tag-named images plus the
current `latest` images to GitHub Container Registry:

- `ghcr.io/jtanner04/trustlayer-api:<tag>`
- `ghcr.io/jtanner04/trustlayer-frontend:<tag>`

Enable **Read and write permissions** for GitHub Actions in the repository's
Actions settings before pushing the first release tag. The hosting platform
should deploy the tag-specific image, never `latest`, so rollback is simply a
redeploy of a previously published tag. This intentionally separates artifact
publication from cloud deployment: the host credentials stay in the hosting
account rather than in GitHub Actions.

After the team connects a hosting provider, update this section with the public
URL, provider/service names, deploy-workflow filename, and the date of the
first successful production deploy. At that point, change the metrics report
from `0 recorded successful public deployments` and record only successful
deployments to `main`; image publication alone is not a public deployment.

## Frontend deployment contract

The standalone frontend image runs `node server.js` as the non-root `node`
user on port 3000. Set `TRUSTLAYER_API_URL` to the API's **internal** address
that the Next.js server can reach, such as `http://trustlayer-api:3001` on a
container network. It must not be a browser-only localhost address in a public
deployment.

Set the API's `FRONTEND_ORIGIN` to the exact public frontend URL, including
scheme and no trailing slash, for example `https://trustlayer.example.edu`.
This is the value enforced by the API CORS policy. A URL mismatch causes
browser requests to fail by design.

## Next.js security upgrade note

The frontend moved from Next.js **16.3.6 to 16.4.6** to pick up the security
patch noted in the Milestone 3 metrics report. `package-lock.json` changed much
more than the one direct dependency because npm regenerated the resolved
transitive dependency graph and integrity metadata. That lockfile churn is an
expected result of a security upgrade, not a set of unrelated application-code
changes. Verify it with `npm ci`, `npm audit --omit=dev`, `npm run typecheck`,
`npm run test:coverage`, and `npm run build`.

## Backend risk register

| Risk | Likelihood | Impact | Mitigation | Owner |
| --- | --- | --- | --- | --- |
| Managed PostgreSQL is unreachable or migrations fail | Medium | High | `/ready` checks a live query; Compose and the host wait for database readiness; back up before schema changes and test migrations on a disposable database. | Jeremiah |
| A secret or Devnet keypair is exposed | Low | Critical | Keep secrets in host settings; `.env` and keypair patterns are ignored; use a Devnet-only signer mounted outside Git; rotate any exposed secret immediately. | Jeremiah |
| CORS blocks the production frontend or permits an untrusted origin | Medium | High | Set `FRONTEND_ORIGIN` exactly to the HTTPS public frontend URL and smoke-test login plus authenticated API calls after every domain change. | Jeremiah |
| Solana Devnet/RPC is unavailable | Medium | Medium | Verification failures are recorded visibly; core agreements and reviews still work; retry with a funded Devnet-only signer during demonstrations. | Jeremiah |
| A bad release image reaches production | Low | High | CI runs tests before merge; release tags publish immutable images; deploy explicit tags and roll back by redeploying a prior tag. | Jeremiah |

## Backend maintenance plan

- **Each pull request:** require CI and peer review; run the API integration
  flow against a disposable database.
- **Before each release:** run `cargo fmt --check`, `cargo test --locked`,
  `cargo clippy --locked -- -D warnings`, and `bash scripts/coverage.sh` on
  macOS; check `npm audit --omit=dev` for the frontend.
- **Monthly:** review host logs, database backup/restore status, dependency
  updates, GitHub Actions image retention, and Devnet signer balance.
- **Schema changes:** add an additive migration, test it against a database
  copy, document rollback behavior, then take a backup before production
  migration.
- **Incidents:** rotate `JWT_SECRET` and any database/Solana credential that
  could be exposed; redeploy a known-good immutable image tag if a release
  regresses.

## Release checklist

1. Run `docker compose up --build` and complete the Milestone 1 user flow.
2. Confirm the CI workflow is green on the exact commit to release.
3. Set production secrets and the exact public `FRONTEND_ORIGIN` at the host.
4. Smoke-test `/health` and `/ready`, sign-up/login, agreement acceptance/completion, review,
   public profile, and verification status through the public URL.
5. Update `CHANGELOG.md`, create the final annotated `v1.0.0` tag, and push it.
6. Record the public URL and release commit in the final report/demo.

## Solana operational note

The application works without a signer; a review then visibly reports
verification as failed rather than claiming an on-chain record. For a live
Devnet demonstration, mount a funded Devnet-only keypair into the API service
outside the repository and set `SOLANA_KEYPAIR_PATH` to that container path.
Never use real funds, seed phrases, or a production wallet.
