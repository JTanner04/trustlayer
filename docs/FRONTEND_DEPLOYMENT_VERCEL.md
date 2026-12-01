# Frontend deployment on Vercel

Hosting split, decided November 30, 2026:

| Layer | Host | Owner |
| --- | --- | --- |
| Next.js frontend (`frontend/`) | **Vercel** | Jailin West |
| Axum API + PostgreSQL (`axum-api/`) | **Render** | Jeremiah Tanner |

## How the two connect

```text
Browser ──HTTPS──▶ Vercel (Next.js) ──HTTPS, server-side──▶ Render (Axum API) ──▶ PostgreSQL
                    session cookie stays here                JWT in Authorization header
```

The browser only ever talks to Vercel. The Next.js server forwards API calls
to Render through `/api/backend/*` (an allow-list proxy). It also handles
login and logout, and loads public profiles on the server. So:

- **`TRUSTLAYER_API_URL`** (set on Vercel) must be the **public HTTPS URL of
  the Render API**. Vercel can't reach Render's private network.
- **`FRONTEND_ORIGIN`** (set on Render, by Jeremiah) must be the **Vercel
  production URL**. The browser never calls the API directly, so CORS isn't on
  the critical path, but the API requires a correct value at startup.
- The session cookie is `Secure` in production, which works on Vercel's HTTPS.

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

## One-time setup (Jailin)

**What you need before starting:**

- A Vercel account linked to your GitHub account.
- Access to `JTanner04/trustlayer` for Vercel. Jeremiah owns the repo, so he
  may need to approve the Vercel GitHub app.
- **Jeremiah's Render API URL**, for `TRUSTLAYER_API_URL` (step 2 of the
  deployment order).
- Recommended: the latest frontend changes merged to `main` with CI passing.

1. In Vercel, choose **Add New → Project** and import `JTanner04/trustlayer`.
   Vercel will ask for access to the repository. Jeremiah owns it, so he may
   need to approve the Vercel GitHub app.
2. Configure the project:

   | Setting | Value |
   | --- | --- |
   | Framework Preset | Next.js (auto-detected) |
   | **Root Directory** | **`frontend`** |
   | Build Command | default (`npm run build`) |
   | Install Command | default (`npm install`), or set `npm ci` |
   | Output Directory | default |
   | Node.js Version | 22.x (`package.json` declares `"engines": { "node": ">=22" }`) |

3. Add an environment variable under **Settings → Environment Variables**:

   | Name | Value | Environments |
   | --- | --- | --- |
   | `TRUSTLAYER_API_URL` | `https://<render-service>.onrender.com` (no trailing slash) | Production, Preview |

4. Click **Deploy**. When it finishes, send Jeremiah the production URL
   (`https://<project>.vercel.app`, or the custom domain) so he can set
   `FRONTEND_ORIGIN` on Render and restart the API.
5. Under **Settings → Git**, confirm the Production Branch is `main`.

## Continuous deployment

- **Production:** each merge to `main` deploys automatically. With branch
  protection on `main`, nothing merges until CI passes, so only tested commits
  reach production.
- **Previews:** each pull request gets its own preview URL, which is handy for
  review and demos.
  - **Caution:** previews use the same `TRUSTLAYER_API_URL` as production.
    Anything you create on a preview goes into the real database. If Jeremiah
    sets up a separate Render staging service, point the **Preview**
    environment variable at that instead.
- **Rollback:** in **Deployments**, open an earlier production deployment and
  choose **Promote to Production**. Deploys are instant and don't need a
  rebuild.
- **Deployment frequency (for the metrics report):** Vercel records each
  deployment as a GitHub Deployment, so they can be counted from the repo:

  ```sh
  gh api "repos/JTanner04/trustlayer/deployments?environment=Production&per_page=100" --jq 'length'
  ```

  Or count them on the Vercel **Deployments** page, filtered to Production.

## Smoke test after each production deploy

1. `https://<render-service>.onrender.com/health` returns `{"status":"ok"}`.
2. The Vercel URL loads the homepage, and `/login` works.
3. Sign up a new account, then create an agreement using a second account's
   invite link.
4. Accept, complete, and review the agreement; the review appears on the
   public profile.
5. Sign out and confirm that `/dashboard` redirects to `/login`.

Or run the automated suite against production. It creates test accounts with
`@e2e.trustlayer.test` emails in the live database:

```sh
cd frontend
E2E_BASE_URL=https://<project>.vercel.app npm run test:e2e
```

## Known issues on these hosts

- **Render cold starts.** Render's free tier puts idle services to sleep, and
  the first request afterward can take 30–60 seconds. That first page load may
  show the "We couldn't load your workspace" screen. **Try again** works once
  the API is awake. Before a demo, open `/health` a minute ahead of time, or
  ask Jeremiah about a paid instance or a keep-warm ping.
- **Function time limits.** Vercel server functions have a maximum duration
  that depends on the plan. A long cold start can exceed it and show the error
  page; retrying succeeds.
- **The Docker setup is unchanged.** `output: "standalone"`, the `Dockerfile`,
  and `npm run start` are still used for `docker compose` and local production
  runs. Vercel builds with its own Next.js adapter and ignores them.

## Handoff to Jeremiah (Render side)

The full backend steps are in [BACKEND_DEPLOYMENT_RENDER.md](BACKEND_DEPLOYMENT_RENDER.md).

- Set `FRONTEND_ORIGIN` to the exact Vercel production URL (`https://…`, no
  trailing slash), and update it if a custom domain is added.
- Send Jailin the Render API's public URL for `TRUSTLAYER_API_URL`.
- Keep `/health` public. It's the first smoke-test step and useful for
  keep-warm pings.
- Optional: a separate staging API and database for Vercel preview
  deployments.
