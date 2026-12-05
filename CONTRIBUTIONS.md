## Celestine Rapando: Backend (Reviews feature)

- Built the `reviews` module: DTOs with 1-5 rating validation, service, controller and 5 endpoints (list, summary, create, edit, delete).
- Duplicate reviews return 409; only the owner can edit; the owner or a librarian can delete.
- Registered `ReviewsModule` in `app.module.ts`.
- Wrote 9 unit tests for `ReviewsService` with mocked Prisma (403, 404, 409 cases and rating average).
- Wrote 7 e2e tests for the reviews flow (401, 400, 409 and 403 cases).
- Curl-tested all endpoints.
- PRs: #1 (reviews module), #2 (unit tests), #4 (e2e tests).
- Wrote 7 e2e tests for the reviews flow (401, 400, 409 and 403 cases).

## Jeremiah Koske: Testing and deployment (QA & Deployment Lead), plus frontend completion

### Deployment

- Deployed the API to Render (Frankfurt, next to the Supabase database) with the Render CLI: root `api`, build `npm install && npx prisma generate && npm run build`, start `npx prisma migrate deploy && node dist/main.js`.
- Found before the first deploy that the planned build step `nest build` fails on Render with `nest: command not found`, and switched it to `npm run build`.
- Deployed the client to Vercel with the Vercel CLI, set `VITE_API_URL` to the Render URL, and added `client/vercel.json` so refreshing on routes like `/login` doesn't 404.
- Checked the live site in a browser: sign-up, login, the book list, and the spaces dropdown (all five spaces present, so no production seed was needed).
- Restricted CORS to the deployed client through a `CORS_ORIGIN` variable.
- Redeployed after each round of merges and ran a full regression pass on the live site each time (search → reading list → borrow request → approve → return, booking with a clash, admin pages, reviews, phone layout).
- Wrote `DEPLOYMENT.md`: steps for both apps, environment variable names, and the issues we hit and fixed.

### Testing

- Wrote 24 unit tests with mocked Prisma: `RolesGuard` (librarian-only routes), the booking overlap check, and borrow status changes, copy limits and fines.
- Wrote 24 e2e tests: 401 and 403 role checks (including genres), the full borrow flow with a late-return fine, and booking conflicts (overlap 409, back-to-back allowed). Each test removes only its own rows.
- Fixed e2e tests failing on a fresh clone: Jest didn't see `api/.env` (`JwtStrategy requires a secret or key`), so I added `test/setup-env.ts`.
- Found during QA that anyone, without logging in, could create, rename or delete genres on the live API; made those routes librarian-only and added tests for it.
- Reviewed and approved PR #6 (e2e timeout).

### Frontend (the admin pages, reviews UI and styling were still open, so I built them)

- Admin pages for librarians: borrow requests (approve, reject, mark returned, overdue and fines), all space bookings, and adding, editing and deleting books. Librarian-only routes and an Admin link only librarians see.
- Reviews UI for our advanced feature: average rating and review count, the review list, and writing, editing and deleting your own review (librarians can delete any).
- Fixed the catalog only ever showing the first 10 books by adding pagination, and fixed the 3 client lint errors.
- Styled every page with one consistent, responsive design.

### Docs

- Wrote the README: features, SDG 4, tech stack, setup, endpoints, tests and screenshots of the live site.

PRs: #7 (Vercel rewrite, `.env.example`), #8 (unit tests), #9 (e2e tests), #10 (CORS), #11 and #13 (`DEPLOYMENT.md`), #12 (this entry), #14 (genres security fix), #15 and #21 (README and screenshots), #16 (admin pages), #17 (reviews UI), #18 (catalog pagination and lint), #19 (styling), #20 (moved #17 to #19 onto main after the stacked merges).
