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
| `api` | http://localhost:3001/health | Rust/Axum API |
| `db` | internal Compose network | PostgreSQL 16 persistent database |

The API waits for PostgreSQL to pass `pg_isready`, then runs the committed SQLx
migrations automatically on startup. Its health endpoint reports
`{"status":"ok"}`. Stop the stack with `docker compose down`; use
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

## CI/CD

GitHub Actions workflow [ci.yml](../.github/workflows/ci.yml) runs on every
pull request and push to `main`:

1. Rust formatting, six unit tests, and Clippy with warnings denied.
2. A PostgreSQL-backed API integration flow that must print ten `PASS` lines.
3. Frontend ESLint, TypeScript checking, and a production build.

Treat a green CI run and peer review as required before merging a deployment
branch to `main`. The workflow deliberately has no cloud credentials and does
not auto-deploy; a public deployment requires the team's approved hosting
account and secrets.

## Release checklist

1. Run `docker compose up --build` and complete the Milestone 1 user flow.
2. Confirm the CI workflow is green on the exact commit to release.
3. Set production secrets and the exact public `FRONTEND_ORIGIN` at the host.
4. Smoke-test `/health`, sign-up/login, agreement acceptance/completion, review,
   public profile, and verification status through the public URL.
5. Update `CHANGELOG.md`, create the final annotated `v1.0.0` tag, and push it.
6. Record the public URL and release commit in the final report/demo.

## Solana operational note

The application works without a signer; a review then visibly reports
verification as failed rather than claiming an on-chain record. For a live
Devnet demonstration, mount a funded Devnet-only keypair into the API service
outside the repository and set `SOLANA_KEYPAIR_PATH` to that container path.
Never use real funds, seed phrases, or a production wallet.
