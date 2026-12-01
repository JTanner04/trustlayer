# Backend deployment on Render

Owner: **Jeremiah Tanner**. The frontend counterpart, owned by Jailin, is in
[FRONTEND_DEPLOYMENT_VERCEL.md](FRONTEND_DEPLOYMENT_VERCEL.md).

| Layer | Host | Owner |
| --- | --- | --- |
| Next.js frontend (`frontend/`) | Vercel | Jailin West |
| Axum API (`axum-api/`) | **Render Web Service (Docker)** | Jeremiah Tanner |
| PostgreSQL 16 | **Render PostgreSQL** | Jeremiah Tanner |

## How it connects

```text
Browser ──▶ Vercel (Next.js server) ──HTTPS──▶ Render Web Service (Axum) ──internal URL──▶ Render PostgreSQL
                                     TRUSTLAYER_API_URL                      DATABASE_URL
```

Only the Next.js server calls the API; the browser never does. The API must
be reachable at a public HTTPS URL, which Render provides as
`https://<service>.onrender.com`.

## What you need before starting

- A Render account linked to GitHub, with access to `JTanner04/trustlayer`.
- The Dockerfile fix in the next section, merged to `main`. Render builds
  from `main`.
- A value for `FRONTEND_ORIGIN`. Use a placeholder for the first deploy, then
  Jailin's Vercel URL (see the deployment order below).
- Optional: a funded **Devnet-only** Solana keypair, only if you want live
  verification records.

## Deployment order

Each side needs one value from the other, so deploy in this order:

1. **Jeremiah** deploys the API on Render first, with `FRONTEND_ORIGIN` set to
   a placeholder such as `https://placeholder.vercel.app`. The API won't start
   without a valid value, and the browser never calls it directly, so a
   placeholder is fine for now.
2. **Jeremiah** sends Jailin the API URL (`https://<service>.onrender.com`).
3. **Jailin** sets `TRUSTLAYER_API_URL` on Vercel, deploys, and sends
   Jeremiah the Vercel URL.
4. **Jeremiah** sets `FRONTEND_ORIGIN` to the real Vercel URL and redeploys.
5. **Both** run the smoke test through the Vercel URL.

## Fix before the first deploy: the Docker build is broken

`axum-api/Dockerfile` pins `rust:1.85-bookworm`, but the locked dependencies
in `Cargo.lock` now need **Rust 1.88 or newer**. The build stops with:

```text
error: rustc 1.85.1 is not supported by the following packages:
  darling@0.24.1 requires rustc 1.88.0
  home@0.5.12 requires rustc 1.88
```

CI doesn't catch this because it builds with the latest stable Rust instead
of the Dockerfile's version. The same failure also breaks
`docker compose up --build`, the TA's local run.

**Fix:** change one line in `axum-api/Dockerfile`:

```diff
-FROM rust:1.85-bookworm AS builder
+FROM rust:1.98-bookworm AS builder
```

**Verified on November 30, 2026:** with Rust 1.98 (the version used locally),
the image builds in about 2.5 minutes and is 167 MB. Running against
PostgreSQL 16 with `PORT=10000` (Render's default), it:

- ran the migrations,
- listened on `0.0.0.0:10000`,
- returned `{"status":"ok"}` from `/health`,
- sent the security headers,
- and allowed CORS only for the configured `FRONTEND_ORIGIN`.

Consider having CI run `docker build` for `axum-api` so the Dockerfile can't
drift from `Cargo.lock` again.

## What the API needs at startup

These requirements come from `axum-api/src/main.rs`:

| Requirement | Behavior if missing or wrong |
| --- | --- |
| `DATABASE_URL` | The process exits: "DATABASE_URL must point to PostgreSQL". |
| `JWT_SECRET`, at least 32 characters | The process exits: "JWT_SECRET must be at least 32 characters long". |
| `FRONTEND_ORIGIN` | Defaults to `http://localhost:3000`. The API starts, but CORS allows the wrong origin. |
| `PORT` | Render sets it automatically; the API reads it. It defaults to 3001 when unset. |
| `HOST` | Defaults to `0.0.0.0`, which Render requires. Don't change it. |
| Migrations | Run automatically on every start (`sqlx::migrate!`). There's no separate step. |
| Health checks | `GET /health` returns `{"status":"ok"}` when the process is up. `GET /ready` also runs a database query and returns 500 if PostgreSQL is unreachable. |

Database TLS is supported: sqlx is built with rustls. The API does **not**
read a `.env` file, so set every value in Render's environment settings.

## One-time setup (Jeremiah)

### 1. Create the database

1. In Render, choose **New → PostgreSQL**.
2. Set the name to `trustlayer-db`, the PostgreSQL version to **16**, and pick
   a region. **Remember the region**, because the API must use the same one.
3. After it's created, copy the **Internal Database URL** from the database
   page. The internal URL stays on Render's private network and is faster than
   the external one.

> Check Render's current free-tier limits before the demo date. Free databases
> have historically **expired after a limited number of days**, and free web
> services sleep when idle. If the database would expire before grading, use a
> paid instance or recreate it closer to the deadline.

### 2. Create the API service

1. Choose **New → Web Service** and connect the GitHub repo
   `JTanner04/trustlayer`.
2. Configure it:

   | Setting | Value |
   | --- | --- |
   | Name | `trustlayer-api` (this becomes `https://trustlayer-api.onrender.com`) |
   | Region | **Same region as the database** |
   | Branch | `main` |
   | **Runtime** | **Docker** |
   | **Root Directory** | **`axum-api`** |
   | Dockerfile Path | `./Dockerfile` (relative to the root directory) |
   | **Health Check Path** | **`/ready`** (checks the database too; `/health` also works) |
   | Auto-Deploy | **On commit** (this is the backend's CD) |

3. Add these environment variables:

   | Key | Value |
   | --- | --- |
   | `DATABASE_URL` | The **Internal Database URL** from step 1 |
   | `JWT_SECRET` | Click **Generate**, or paste the output of `openssl rand -hex 32` |
   | `FRONTEND_ORIGIN` | First deploy: `https://placeholder.vercel.app`. Then Jailin's Vercel production URL, e.g. `https://<project>.vercel.app`, with **no trailing slash** |

4. Click **Create Web Service**. The first Docker build compiles the Rust API
   with its Solana dependencies and takes several minutes. Later builds are
   faster.
5. When the service shows **Live**, open
   `https://<service>.onrender.com/health` and `/ready`, and confirm both return
   `{"status":"ok"}`.
6. Send Jailin the service URL for Vercel's `TRUSTLAYER_API_URL`.

### 3. Optional: Solana Devnet verification

Without a signer, the app works fully, but new reviews show verification as
**Failed**. To turn on live Devnet records:

1. Create a **Devnet-only** keypair with no real funds, and fund it from the
   Devnet faucet.
2. On the API service, go to **Environment → Secret Files** and add a file
   named `devnet-keypair.json` containing the keypair JSON. Render mounts
   secret files at `/etc/secrets/<filename>`.
3. Add these environment variables:

   | Key | Value |
   | --- | --- |
   | `SOLANA_KEYPAIR_PATH` | `/etc/secrets/devnet-keypair.json` |
   | `SOLANA_RPC_URL` | `https://api.devnet.solana.com` (also the default) |

4. Redeploy. The startup log should no longer say
   "Solana verification is disabled".

Never commit the keypair. `axum-api/.dockerignore` already excludes
`*-keypair.json` and `*.key`.

### 4. Optional: demo accounts on the live API

The seed script works against any API URL. It creates Alice and Bob with
sample agreements and reviews, and does nothing if they already exist:

```sh
cd axum-api
API_BASE_URL=https://<service>.onrender.com bash scripts/seed-demo-data.sh
```

These demo passwords are public in the repository, so only seed the live
database if you're fine with anyone logging in as the demo users.

## Continuous deployment

- Render rebuilds and redeploys the API on every push to `main`, after a pull
  request merges. With branch protection on `main`, only commits that passed
  CI get deployed.
- Render's health check on `/ready` waits for the new version to respond, with
  a working database connection, before switching traffic. A deploy that can't start, for example because of a
  bad `DATABASE_URL` or a short `JWT_SECRET`, fails and the previous version
  keeps running.
- **Deployment frequency (for the metrics report):** count production deploys
  in the service's **Events** or deploy history in the dashboard, and record
  the dates.
- **Rollback:** in the deploy history, choose an earlier successful deploy
  and **Rollback** (or **Redeploy**) it.

## Migrations and data

- Migrations in `axum-api/migrations/` run on start, in order, and are
  recorded in the `_sqlx_migrations` table. New migrations deploy
  automatically with the code that needs them.
- Only add new migration files. **Never edit a migration that has already
  run** against the Render database; sqlx detects the changed checksum and
  refuses to start.
- Before risky schema changes, take a backup from the database page in
  Render. Check which backup options your plan includes.

## Smoke test after each deploy

```sh
API=https://<service>.onrender.com
curl -s $API/health                                   # {"status":"ok"}
curl -s $API/ready                                    # {"status":"ok"} (database reachable)
curl -sI $API/health | grep -i content-security       # security headers present
curl -s -D - -o /dev/null -H "Origin: https://evil.example" $API/health | grep -i access-control-allow-origin
# The last line should show only the Vercel origin, never evil.example.
```

Then follow the end-to-end smoke test in
[FRONTEND_DEPLOYMENT_VERCEL.md](FRONTEND_DEPLOYMENT_VERCEL.md#smoke-test-after-each-production-deploy):
sign up, create an agreement, accept, complete, and review through the
Vercel URL.

## Known issues on Render

- **Cold starts.** Free web services sleep after a period of inactivity, and
  the first request then takes roughly 30–60 seconds. The frontend shows a
  **Try again** screen while waiting. Before a demo or grading window, open
  `/health` a minute early, use a paid instance, or set up a keep-warm ping on
  `/health`.
- **Connection pool.** The API opens up to 5 database connections. That fits
  comfortably within small Render Postgres plans; raise it only together with
  the plan's connection limit.
- **Build time.** The Solana crates make clean Docker builds slow. Render
  caches Docker layers between builds, so dependency-only changes rebuild
  faster than the first deploy.

## Handoff checklist

- [ ] Dockerfile builder image bumped to `rust:1.98-bookworm` (see above).
- [ ] Database created; the Internal Database URL is set as `DATABASE_URL`.
- [ ] `JWT_SECRET` generated (32+ characters).
- [ ] `FRONTEND_ORIGIN` set to the Vercel production URL; the API is
      redeployed if the URL changes.
- [ ] `/health` and `/ready` return `{"status":"ok"}` at the public URL.
- [ ] API URL sent to Jailin for `TRUSTLAYER_API_URL` on Vercel.
- [ ] Auto-Deploy on commit is enabled for `main`.
- [ ] (Optional) Devnet signer added as a Secret File.
- [ ] Deploy history noted for the metrics report.
- [ ] `docs/MILESTONE_3_DEPLOYMENT.md` updated to say the API now deploys
      automatically on Render.
