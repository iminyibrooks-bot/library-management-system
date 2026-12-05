## Celestine: Backend (Reviews feature)

- Built the `reviews` module: DTOs with 1-5 rating validation, service, controller and 5 endpoints (list, summary, create, edit, delete).
- Duplicate reviews return 409; only the owner can edit; the owner or a librarian can delete.
- Registered `ReviewsModule` in `app.module.ts`.
- Wrote 9 unit tests for `ReviewsService` with mocked Prisma (403, 404, 409 cases and rating average).
- Wrote 7 e2e tests for the reviews flow (401, 400, 409 and 403 cases).
- Curl-tested all endpoints.
- PRs: #1 (reviews module), #2 (unit tests), #4 (e2e tests).
- Wrote 7 e2e tests for the reviews flow (401, 400, 409 and 403 cases).

## Jerry: Testing and deployment (QA & Deployment Lead)

- Deployed the API to Render (Frankfurt, next to the Supabase database) with the Render CLI: root `api`, build `npm install && npx prisma generate && npm run build`, start `npx prisma migrate deploy && node dist/main.js`.
- Found before the first deploy that the planned build step `nest build` fails on Render with `nest: command not found`, and switched it to `npm run build`.
- Deployed the client to Vercel with the Vercel CLI, set `VITE_API_URL` to the Render URL, and added `client/vercel.json` so refreshing on routes like `/login` doesn't 404.
- Checked the live site in a browser: sign-up, login, the book list, and the spaces dropdown (all five spaces present, so no production seed was needed).
- Wrote 24 unit tests with mocked Prisma: `RolesGuard` (librarian-only routes), the booking overlap check, and borrow status changes, copy limits and fines.
- Wrote 20 e2e tests: 401 and 403 role checks, the full borrow flow with a late-return fine, and booking conflicts (overlap 409, back-to-back allowed). Each test removes only its own rows.
- Fixed e2e tests failing on a fresh clone: Jest didn't see `api/.env` (`JwtStrategy requires a secret or key`), so I added `test/setup-env.ts`.
- Restricted CORS to the deployed client through a `CORS_ORIGIN` variable.
- Wrote `DEPLOYMENT.md`: steps for both apps, environment variable names, and the issues we hit and fixed.
- Reviewed and approved PR #6 (e2e timeout).
- PRs: #7 (Vercel rewrite, `.env.example`), #8 (unit tests), #9 (e2e tests), #10 (CORS), #11 (`DEPLOYMENT.md`).
