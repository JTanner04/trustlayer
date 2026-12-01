# TrustLayer

TrustLayer is a reputation platform where completed agreements and peer reviews
build a portable, verifiable work history. The MVP records a privacy-preserving
verification digest for each review on Solana Devnet.

## Technology stack

- Frontend: React / Next.js
- Backend: Rust + Axum
- Database: PostgreSQL
- Verification records: Solana Memo program on Devnet

## Team

- Jeremiah Tanner
- Jailin West

## Run locally

### Prerequisites

- Node.js 22 or later and npm
- Rust stable toolchain
- PostgreSQL 15 or later
- Optional: Solana CLI and a funded Devnet keypair for live verification records

### 1. Create the local database

Start PostgreSQL, then create an empty database. The default command uses your
local PostgreSQL user; if yours needs credentials, use its connection string in
the next step instead.

```sh
createdb trustlayer
```

### 2. Start the API

From `axum-api`, set local-only environment variables and run the server.
Migrations apply automatically on startup.

```sh
cd axum-api
export DATABASE_URL='postgres://<postgres-user>:<postgres-password>@localhost:5432/trustlayer'
export JWT_SECRET="$(openssl rand -hex 32)"
cargo run
```

The API listens at `http://127.0.0.1:3001`. Confirm it is healthy at
`http://127.0.0.1:3001/health`.

### Optional: seed demonstration data

With the API running, open another terminal and load two demo accounts with
sample agreements (completed, in progress, and a pending invitation) and reviews:

```sh
cd axum-api
bash scripts/seed-demo-data.sh
```

| Account | Email | Password |
| --- | --- | --- |
| Alice Rivera | `alice@demo.trustlayer.test` | `trustlayer-demo-2026` |
| Bob Chen | `bob@demo.trustlayer.test` | `trustlayer-demo-2026` |

These are local demonstration credentials only. Re-running the script is safe;
it exits if the demo accounts already exist.

### 3. Start the frontend

Open another terminal:

```sh
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`, create an account, and log in. The frontend uses
`http://127.0.0.1:3001` by default. If your API uses another address, copy
`frontend/.env.example` to the ignored `frontend/.env.local` and set
`TRUSTLAYER_API_URL` there before starting Next.js.

### Run the frontend tests

Unit and component tests (Vitest + React Testing Library) need no servers:

```sh
cd frontend
npm test                # run once
npm run test:coverage   # run with a coverage report in frontend/coverage/
```

End-to-end tests (Playwright) drive the real app on a desktop and a phone-sized
viewport. Start the API against a **disposable** database first (each run signs
up new test users), build the frontend, then run:

```sh
cd frontend
npx playwright install chromium   # first time only
npm run build
npm run test:e2e                  # starts the production server automatically
```

Set `E2E_BASE_URL` to run the same suite against a deployed site instead.
CI runs lint, type checking, unit tests with coverage, the production build,
and the end-to-end suite on every pull request.

### Optional: enable Devnet verification

Live verification is deliberately opt-in. Keep a funded **Devnet-only** keypair
outside the repository, then set its local path before starting the API:

```sh
export SOLANA_RPC_URL='https://api.devnet.solana.com'
export SOLANA_KEYPAIR_PATH='/absolute/path/outside/the/repository/devnet-keypair.json'
```

Never commit keypair JSON, a seed phrase, `.env` files, or a real JWT secret.
Without these Solana variables, all account, profile, agreement, and review
features work; review verification will be marked `failed` because no on-chain
signer is configured.

## Run the containerized stack

For a production-shaped local environment with PostgreSQL, the API, and the
frontend in containers, install Docker Compose and run:

```sh
cp .env.docker.example .env
# Edit .env and replace both placeholder secrets first.
docker compose up --build
```

Open `http://localhost:3000`. The API is available at
`http://localhost:3001/health`; its migrations run automatically after the
database is healthy. See the [Milestone 3 deployment guide](docs/MILESTONE_3_DEPLOYMENT.md)
for service configuration, CI, deployment variables, and release steps.

## Live deployment

| Part | Host | URL |
| --- | --- | --- |
| Frontend | Vercel | **TODO:** `https://<project>.vercel.app` |
| API | Render | **TODO:** `https://<service>.onrender.com/health` |

Merges to `main` deploy both automatically. See the
[Vercel frontend deployment guide](docs/FRONTEND_DEPLOYMENT_VERCEL.md), the
[Render backend deployment guide](docs/BACKEND_DEPLOYMENT_RENDER.md), and the
[Milestone 3 deployment guide](docs/MILESTONE_3_DEPLOYMENT.md). The free Render
tier sleeps when idle, so the first request after a pause can take up to a
minute.

## Inviting someone to an agreement

Every member has a public profile at `/profiles/{userId}`. Share that link, and
the other person can choose **Start an agreement** to open the agreement form
with your ID already filled in. You can also copy your user ID from **Profile
settings**. The form confirms whose ID you entered before you create the
agreement.

## Known limitations

- Members are found by user ID or invite link; there is no name search yet.
- Without a Solana Devnet signer (`SOLANA_KEYPAIR_PATH`), new reviews show
  verification as **Failed**. Everything else works.
- See the [frontend report](docs/MILESTONE_3_FRONTEND.md#known-limitations)
  for the full list.

## Project layout

```text
trustlayer/
├── frontend/       Next.js user interface
├── axum-api/       Rust/Axum API and PostgreSQL migrations
├── docs/           Proposal and architecture reference
├── BACKLOG.md      Product backlog and acceptance criteria
└── README.md
```

See the [frontend README](frontend/README.md) and [API README](axum-api/README.md)
for component-specific details. The [Milestone 1 report source](docs/MILESTONE_1_REPORT.md)
contains requirements, architecture, TA verification steps, and the submission checklist.
The [Milestone 2 test and security report](docs/MILESTONE_2_TEST_AND_SECURITY.md)
documents the test plan, threat model, OWASP assessment, and hardening work.
For Milestone 3, see the [frontend report](docs/MILESTONE_3_FRONTEND.md) (tests,
accessibility, risks, known limitations), the [metrics report](docs/MILESTONE_3_METRICS.md),
the [AI-assisted workflow disclosure](docs/AI_ASSISTED_WORKFLOW.md), and the
[semester retrospective](docs/SEMESTER_RETROSPECTIVE.md).
See the [changelog](CHANGELOG.md) for release history and the
[development workflow](docs/DEVELOPMENT_WORKFLOW.md) for branch, commit, and
review conventions.
