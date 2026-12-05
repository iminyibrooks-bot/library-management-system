# Library Management System

A web app for a community library. Patrons browse and search the catalog, keep
a reading list, request books to borrow and book study spaces. Librarians
approve loans, record returns (with late fines worked out automatically) and
manage the catalog. Readers can rate and review books.

- **Live app:** https://library-management-client-cyan.vercel.app
- **Live API:** https://library-management-api-b5ge.onrender.com

## UN Sustainable Development Goal

The project supports **SDG 4: Quality Education**, which aims for inclusive and
equitable quality education and lifelong learning for all. A library is one
of the most direct ways a community provides free learning resources. The app
makes those resources easier to reach: anyone can search the catalog without
an account, borrowing takes a few clicks, and students can book quiet study
rooms and computer labs instead of queueing for them.

## Features

**Catalog**
- Browse all books, with title, author and genre
- Search by title or author as you type (debounced)
- Filter by genre
- Book detail page with ISBN and number of copies

**Accounts and roles**
- Register and log in; the API issues a JWT that lasts 24 hours
- Two roles: `PATRON` (default for every new account) and `LIBRARIAN`
- Pages that need an account redirect to the login page

**Reading list**
- Add or remove books from a book's page
- Saved in the browser, with a count in the navigation bar
- Send the whole list as one borrow request

**Borrowing and fines**
- "My requests" shows each request's status, due date and fine
- Librarians approve or reject requests; approving sets a due date 14 days
  ahead and is refused if every copy is already out
- Marking a book returned calculates the fine on the server:
  0.50 for every started day late
- A patron can't open a second request for a book they already have open

**Space booking**
- Book a study room, the reading hall, the computer lab or the meeting room
  for a date and time
- The server refuses any booking that overlaps an existing one for the same
  space (409 Conflict); back-to-back bookings are allowed
- Times in the past and end times before start times are rejected

**Reviews and ratings (advanced feature)**
- Rate a book from 1 to 5 stars with an optional comment
- Each book has an average rating and a review count
- One review per reader per book; readers can edit or delete their own, and
  librarians can delete any

**Admin routes (librarian only)**
- List and filter all borrow requests, and approve, reject or return them
- View all space bookings
- Add, edit and delete books and genres
- Patrons get 403 Forbidden on all of these

## Screenshots

| Catalog with search and genre filter | Book detail |
| --- | --- |
| ![Catalog](docs/screenshots/catalog.png) | ![Book detail](docs/screenshots/book-detail.png) |

| Reading list | My borrow requests |
| --- | --- |
| ![Reading list](docs/screenshots/reading-list.png) | ![My requests](docs/screenshots/my-requests.png) |

| Book a space | Admin: borrow requests |
| --- | --- |
| ![Book a space](docs/screenshots/book-a-space.png) | ![Admin borrow requests](docs/screenshots/admin-borrow-requests.png) |

| Admin: books | On a phone |
| --- | --- |
| ![Admin books](docs/screenshots/admin-books.png) | ![Catalog on a phone](docs/screenshots/phone-catalog.png) |

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, React Router 7, Vite 8 |
| Backend | NestJS 12, TypeScript, Passport JWT, bcrypt, class-validator |
| Database | PostgreSQL on Supabase, Prisma 6 (schema, migrations, client) |
| Testing | Jest, ts-jest, Supertest |
| Hosting | Render (API), Vercel (client) |

## Project structure

```
library-management-system/
├── api/                      NestJS backend
│   ├── prisma/               schema.prisma, migrations, seed scripts
│   ├── src/
│   │   ├── auth/             register, login, JWT strategy, role guard
│   │   ├── books/            catalog with search, genre filter, pagination
│   │   ├── genres/
│   │   ├── borrow-requests/  requests, status changes, fine calculator
│   │   ├── bookings/         spaces and bookings with the conflict check
│   │   ├── reviews/          reviews and rating summaries
│   │   └── prisma/           PrismaService
│   └── test/                 e2e tests
├── client/                   React frontend
│   └── src/                  pages, components, reading list context
├── docs/                     Postman collection, screenshots
├── DEPLOYMENT.md
└── CONTRIBUTIONS.md
```

## Setup

You need Node.js 24 (`nvm install 24 && nvm use 24`) and a PostgreSQL
database, for example a free Supabase project.

### API

```bash
cd api
npm install
cp .env.example .env      # then fill in the values below
npx prisma migrate deploy
npx ts-node prisma/seed.ts            # books and genres
npx ts-node prisma/seed-spaces.ts     # bookable spaces
npx ts-node prisma/seed-librarian.ts  # a librarian account
npm run start:dev                     # http://localhost:3000
```

`api/.env`:

| Name | Value |
| --- | --- |
| `DATABASE_URL` | Your Postgres connection string. On Supabase, use the Session pooler (port 5432) |
| `JWT_SECRET` | Any long random string, e.g. from `openssl rand -hex 32` |
| `FINE_RATE_PER_DAY` | Fine per day late, e.g. `0.5` |
| `CORS_ORIGIN` | Optional. The client's address in production; leave unset locally |

The librarian seed creates `librarian@library.test`; its password is in
`api/prisma/seed-librarian.ts`. Change it on any real deployment.

### Client

```bash
cd client
npm install
npm run dev               # http://localhost:5173
```

`client/.env` points the client at the API: `VITE_API_URL=http://localhost:3000`.

## API endpoints

| Method | Path | Access |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login` | Public |
| GET | `/books` (`?search=&genreId=&page=&limit=`), `/books/:id` | Public |
| POST, PATCH, DELETE | `/books`, `/books/:id` | Librarian |
| GET | `/genres`, `/genres/:id` | Public |
| POST, PATCH, DELETE | `/genres`, `/genres/:id` | Librarian |
| POST | `/borrow-requests` (`{ bookIds: [...] }`) | Logged in |
| GET | `/borrow-requests/mine` | Logged in |
| GET | `/borrow-requests` (`?status=`) | Librarian |
| PATCH | `/borrow-requests/:id` (`{ status }`) | Librarian |
| GET | `/bookings/spaces`, `/bookings/mine` | Logged in |
| POST | `/bookings` | Logged in |
| GET | `/bookings` | Librarian |
| GET | `/books/:bookId/reviews`, `/books/:bookId/reviews/summary` | Public |
| POST | `/books/:bookId/reviews` | Logged in |
| PATCH, DELETE | `/reviews/:id` | Owner (a librarian can also delete) |

A Postman collection is in [`docs/postman_collection.json`](docs/postman_collection.json).

## Tests

From `api/`, on Node 24:

```bash
npm test                          # 37 unit tests, Prisma mocked
npm run test:e2e -- --runInBand   # 32 end-to-end tests against DATABASE_URL
```

The tests focus on the riskiest logic:

- **Role checks:** the role guard, 401 without a token, and 403 for patrons on
  librarian routes (borrow requests, bookings, genres)
- **Booking conflicts:** the overlap check, 409 on a clash, back-to-back
  bookings allowed, and past or reversed times rejected
- **Borrowing and fines:** allowed status changes, the copy limit, due dates,
  and the fine for on-time and late returns
- **Reviews:** ratings from 1 to 5, one review per user, and ownership checks

The e2e tests create their own users, book, bookings and reviews and delete
exactly those rows when they finish.

## Deployment

The API runs on Render and the client on Vercel. See
[`DEPLOYMENT.md`](DEPLOYMENT.md) for the full steps, environment variables and
the problems we solved along the way.

## Team

| Member | Role |
| --- | --- |
| [@iminyibrooks-bot](https://github.com/iminyibrooks-bot) | Team lead and integration, reviews all pull requests |
| Celestine (Cess) | Backend: reviews API and API gaps |
| Wangari | Frontend core: booking form, reading list, My requests |
| Joyce | Frontend: admin pages, reviews UI, styling |
| Jerry | Testing and deployment |

What each of us built is in [`CONTRIBUTIONS.md`](CONTRIBUTIONS.md). We worked
on feature branches and merged through pull requests, each reviewed by a
teammate.

## Design notes

### Schema decisions

Book references Genre through a `genreId` foreign key (with `@relation`) instead of embedding genre data inside each book. A genre is a shared entity: many books belong to one genre, so storing it once means renaming "Sci-Fi" is a single update rather than a rewrite of every book. It also prevents typos and inconsistent spellings, lets the database enforce that every book points to a real genre, and makes queries like "all books in a genre" a simple indexed lookup. Embedding would duplicate the same data across hundreds of rows and let copies drift out of sync.

### Review model

`Review` links a `User` to a `Book` through `bookId` and `userId` foreign keys, with a unique constraint so one user can leave only one review per book. Deleting a book or user cascades to their reviews.

### Prisma vs. a document database

In a document database like MongoDB, I would have embedded reviews inside each book document and never thought about the shape up front. In Prisma, the relationships are declared explicitly in the schema, and Postgres enforces them: a review can't point to a book that doesn't exist, and changing the model means writing a migration instead of just saving a differently shaped document. It felt more rigid at first, but it caught structural mistakes early.
