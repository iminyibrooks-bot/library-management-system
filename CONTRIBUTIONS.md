## Celestine: Backend (Reviews feature)

- Built the `reviews` module: DTOs with 1-5 rating validation, service, controller and 5 endpoints (list, summary, create, edit, delete).
- Duplicate reviews return 409; only the owner can edit; the owner or a librarian can delete.
- Registered `ReviewsModule` in `app.module.ts`.
- Wrote 9 unit tests for `ReviewsService` with mocked Prisma (403, 404, 409 cases and rating average).
- Wrote 7 e2e tests for the reviews flow (401, 400, 409 and 403 cases).
- Curl-tested all endpoints.
- PRs: #1 (reviews module), #2 (unit tests), #3 (e2e tests).
- Wrote 7 e2e tests for the reviews flow (401, 400, 409 and 403 cases).
