# Deployment

How the library management system is deployed, and the problems we hit and
fixed along the way.

## Live URLs

| Part            | Host                 | URL                                                |
| --------------- | -------------------- | -------------------------------------------------- |
| Client (React)  | Vercel               | https://library-management-client-cyan.vercel.app  |
| API (NestJS)    | Render               | https://library-management-api-b5ge.onrender.com   |
| Database        | Supabase (Postgres)  | Private; reached only by the API                   |

The API runs on Render's free plan, which sleeps after 15 minutes without
traffic. The first request after that takes about a minute while it wakes up;
requests after that are fast.

## How the pieces fit

```
Browser ──> Vercel (static React build)
   │
   └──── fetch ──> Render (NestJS API, Frankfurt) ──> Supabase Postgres (eu-central-1)
```

- The client is a static Vite build. `VITE_API_URL` is baked into it at build
  time, so changing the API address needs a new client build.
- The API and the database are both in Frankfurt, so each query only travels
  within the same region.
- Secrets live only in the Render and Vercel dashboards. Nothing secret is in
  the repository: `api/.env` is gitignored, and `client/.env` only holds the
  local API address.

## API on Render

The service is a Render **Web Service** built from this repository's `main`
branch.

| Setting         | Value                                                     |
| --------------- | --------------------------------------------------------- |
| Name            | `library-management-api`                                  |
| Region          | Frankfurt                                                 |
| Plan            | Free                                                      |
| Runtime         | Node                                                      |
| Root directory  | `api`                                                     |
| Build command   | `npm install && npx prisma generate && npm run build`     |
| Start command   | `npx prisma migrate deploy && node dist/main.js`          |

Why these commands:

- `npx prisma generate` runs during the build because the Prisma Client is
  generated code and isn't committed. Without it the app crashes on startup.
- `npm run build` runs `nest build` through npm, which puts the Nest CLI from
  `node_modules/.bin` on the path (see issue 1 below).
- The start command applies any new migrations with `prisma migrate deploy`
  before the server starts. We never run `prisma migrate dev` in production: it
  can reset the database, while `migrate deploy` only applies migration files
  that are already committed.

We created the service with the Render CLI (v2.41.1) and then added the
database URL in the dashboard:

```bash
render login
render services create \
  --name library-management-api --type web_service --runtime node \
  --plan free --region frankfurt \
  --repo https://github.com/iminyibrooks-bot/library-management-system \
  --branch main --root-directory api \
  --build-command "npm install && npx prisma generate && npm run build" \
  --start-command "npx prisma migrate deploy && node dist/main.js" \
  --env-var "JWT_SECRET=$(openssl rand -hex 32)" \
  --env-var "FINE_RATE_PER_DAY=0.5" --env-var "NODE_VERSION=24" \
  --confirm
```

`JWT_SECRET` is generated inside the command, so its value is never printed or
written down.

### API environment variables

Names only; the values are set in the Render dashboard.

| Name                | What it is                                                                     |
| ------------------- | ------------------------------------------------------------------------------ |
| `DATABASE_URL`      | Supabase **Session pooler** connection string (port 5432)                       |
| `JWT_SECRET`        | Long random string that signs login tokens                                      |
| `FINE_RATE_PER_DAY` | Fine per started day a book is returned late (`0.5`)                            |
| `NODE_VERSION`      | `24`, the Node version the tests were run on                                    |
| `CORS_ORIGIN`       | The client's address, so only our frontend can call the API from a browser      |
| `PORT`              | Set by Render itself; the API falls back to 3000 locally                        |

We use the Session pooler on port 5432 rather than the Transaction pooler on
6543, because `prisma migrate deploy` needs a session-mode connection.

### Database and seed data

The Supabase database already had the schema when we connected the API: the
first successful deploy logged `4 migrations found` and `No pending migrations
to apply`. The spaces dropdown on the live site listed all five spaces, so we
didn't need to seed spaces in production.

If a fresh database is ever used, run these once from `api/` with
`DATABASE_URL` pointing at it:

```bash
npx prisma migrate deploy
npx ts-node prisma/seed.ts            # books and genres
npx ts-node prisma/seed-spaces.ts     # bookable spaces
npx ts-node prisma/seed-librarian.ts  # a librarian account
```

## Client on Vercel

| Setting          | Value                                                       |
| ---------------- | ----------------------------------------------------------- |
| Project          | `library-management-client`                                 |
| Root directory   | `client`                                                    |
| Framework        | Vite (detected automatically)                               |
| Build command    | `npm run build`                                             |
| Output directory | `dist`                                                      |
| Env variable     | `VITE_API_URL` = the Render URL, with no trailing slash      |

`client/vercel.json` sends every path to `index.html`, so refreshing on a
route like `/login` or `/books/3` loads the app instead of a Vercel 404:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

Vercel still serves real files (the JavaScript and CSS in `assets/`) before
applying the rewrite.

We deployed with the Vercel CLI from the `client` folder of an up-to-date
`main` checkout:

```bash
vercel login
vercel link --yes --project library-management-client
vercel env add VITE_API_URL production     # paste the Render URL
vercel env add VITE_API_URL preview
vercel deploy --prod --yes --archive=tgz
```

## Redeploying after a merge

**API:** Render auto-deploys `main`, but only when a merge changes files
inside the service's root directory, `api/`. Those merges start a new deploy
on their own (the deploy list shows the trigger as `new_commit`). Merges that
only touch `client/` or docs, such as #15 to #21, don't redeploy the API, and
don't need to: the API code is unchanged. To deploy by hand, for example after
changing an environment variable:

```bash
render deploys create srv-dc9r3jbrjlhs73fuste0 --commit <sha> --wait --confirm
```

**Client:** the Vercel project isn't connected to the team repository, so we
deploy it from an up-to-date `main` checkout after each merge:

```bash
git switch main && git pull
cd client && vercel deploy --prod --yes --archive=tgz
```

This keeps the live site matching the `main` branch that we submit.

### Setting `CORS_ORIGIN`

The Render CLI (v2.41.1) can't set environment variables on an existing
service, so we set `CORS_ORIGIN` in the Render dashboard's Environment tab.
Render's REST API works too, and changes only that one variable:
`PUT /v1/services/<service-id>/env-vars/CORS_ORIGIN` with
`{"value": "https://library-management-client-cyan.vercel.app"}`. A new
variable only takes effect after a redeploy.

## Checks after each deploy

1. `GET /` on the API returns `Hello World!`, and `GET /books` returns books.
2. `GET /borrow-requests` without a token returns 401.
3. The client home page loads the books from the API.
4. Refreshing on `/login` and `/books/1` loads the page, not a 404.
5. Sign up, log in, and open **Book a space**: the spaces dropdown lists the
   spaces.
6. The browser console shows no CORS errors.

### Regression pass on the live site (5 December 2026)

After PRs #6 to #12 were merged, both apps were redeployed from `main`
(commit `fd3f658`) and we ran every user flow in a browser against the live
URLs. All 17 checks passed:

| Flow | Result |
| ---- | ------ |
| Catalog lists books; search "Hobbit" narrows the list | Pass |
| Sign up, then log in | Pass |
| Book detail → add two books to the reading list | Pass |
| Submit borrow request → My requests shows both as `PENDING` | Pass |
| Patron trying to approve their own request | 403, as expected |
| Librarian approves (due date 14 days ahead), then marks returned (on time, fine 0.00) | Pass |
| My requests shows `RETURNED` | Pass |
| Book a space; an overlapping booking for the same space | Booked; overlap refused with "That space is already booked for this time" |
| Patron listing all bookings | 403, as expected |
| Refresh on `/my-requests` | Page loads, no 404 |
| CORS | No CORS errors from the Vercel site; requests from other origins get no `Access-Control-Allow-Origin` header |

The test accounts and their requests and bookings were deleted afterwards.

## Issues we hit and how we fixed them

| # | Problem | Cause | Fix |
| - | ------- | ----- | --- |
| 1 | Planned build command `... && nest build` fails with `nest: command not found` | The Nest CLI lives in `node_modules/.bin`, which isn't on the path of a plain shell command | Build with `npm run build`, which runs the same `nest build` with `node_modules/.bin` on the path. We reproduced the failure locally before the first deploy |
| 2 | First deploy built fine, then exited with `P1012: Environment variable not found: DATABASE_URL` | The service was created before the database string was added | Added `DATABASE_URL` in Render's Environment tab and redeployed. The second deploy went live |
| 3 | `vercel deploy` failed with `fetch failed` | The CLI uploads many files over separate connections, and one timed out on a slow network | Deployed with `--archive=tgz`, which uploads the client as one archive |
| 4 | `vercel link` added `.env*` to `client/.gitignore` | Vercel ignores local env files by default | `client/.env` is committed on purpose (it holds no secrets), so we narrowed the rule to `.env*.local`, which still covers Vercel's token file |
| 5 | The first CLI deploy of the new Vercel project went straight to production instead of a preview | A new project with no Git connection treats its first deploy as production | Redeployed from `main` once our config PR was merged, so the live client matches the repository |
| 6 | e2e tests failed with 5-second timeouts | App start-up and login against the remote database take longer than Jest's default 5 seconds | Raised `testTimeout` to 30 seconds in `api/test/jest-e2e.json` (PR #6) |
| 7 | The API accepted browser requests from any website | `app.enableCors()` with no options allows every origin | `main.ts` now limits CORS to `CORS_ORIGIN` when it is set (PR #10), and Render sets it to the Vercel address |
| 8 | npm 11 warned that it skipped `bcrypt`'s install script | npm 11 asks for approval before running install scripts | `bcrypt` 6 ships prebuilt binaries, so it works without the script. We checked hashing and comparing on Node 24 before deploying |
| 9 | On a fresh clone every e2e test failed with `JwtStrategy requires a secret or key` | Jest gives each test file its own copy of `process.env`; `process.loadEnvFile()` writes to the real one, so the app never saw `api/.env` | `api/test/setup-env.ts`, registered in `jest-e2e.json`, copies `api/.env` into the test environment (PR #9) |
| 10 | Locally, e2e tests failed with `Can't reach database server` | On one teammate's machine every DNS lookup took about 5 seconds, longer than Prisma's default connect timeout | Added `?connect_timeout=30` to that machine's local `DATABASE_URL`. Render is unaffected |

## Running the tests

Use Node 24 (`nvm install 24 && nvm use 24`). From `api/`:

```bash
npm test                         # unit tests, Prisma is mocked, no database needed
npm run test:e2e -- --runInBand  # end-to-end tests against DATABASE_URL in api/.env
```

`api/.env` needs `DATABASE_URL`, `JWT_SECRET` (any random value works
locally) and `FINE_RATE_PER_DAY`; see `api/.env.example`. `--runInBand` runs
the e2e files one after another so they don't compete for database
connections.

The e2e tests create their own users, book and bookings, and delete exactly
those rows afterwards with a narrow `deleteMany` filter, never an empty one.

| Suite | What it covers |
| ----- | -------------- |
| `src/auth/roles.guard.spec.ts` | Librarian-only routes allow librarians and block patrons and anonymous requests |
| `src/bookings/bookings.service.spec.ts` | The overlap query, 409 on a clash, 400 for bad or past times, 404 for an unknown space |
| `src/borrow-requests/borrow-requests.service.spec.ts` | Allowed status changes, the copy limit, due dates and fines on return |
| `src/borrow-requests/fine-calculator.spec.ts` | On-time and late returns |
| `src/reviews/reviews.service.spec.ts` | Review ownership, duplicates and rating averages |
| `test/core-flows.e2e-spec.ts` | 401 and 403 role checks, the full borrow flow with a late fine, booking conflicts |
| `test/reviews.e2e-spec.ts` | The reviews endpoints end to end |
