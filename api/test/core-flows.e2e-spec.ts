import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import * as bcrypt from 'bcrypt';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';

try {
  process.loadEnvFile();
} catch {
  // rely on real environment variables
}

// Covers the riskiest flows end to end: role checks, borrowing with copy
// limits and late fines, and booking conflicts. Everything it creates (one
// book, one patron, one librarian) is removed in afterAll by exact ISBN and
// email; their requests and bookings go with them through onDelete: Cascade.
describe('Core flows (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const stamp = Date.now();
  const patronEmail = `patron-${stamp}@e2e.test`;
  const librarianEmail = `librarian-${stamp}@e2e.test`;
  const password = 'password123';
  const isbn = `E2E-${stamp}`;
  const DAY = 24 * 60 * 60 * 1000;
  const HOUR = 60 * 60 * 1000;

  let patron: string;
  let librarian: string;
  let bookId: number;
  let spaceId: number;
  let requestId: number;

  const http = () => request(app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const login = async (email: string) => {
    const res = await http()
      .post('/auth/login')
      .send({ email, password })
      .expect(200);
    return res.body.access_token as string;
  };

  // A day far ahead so these bookings never meet real ones.
  const base = new Date(Date.now() + (400 + (stamp % 100)) * DAY);
  base.setUTCHours(6, 0, 0, 0);
  const at = (hours: number) =>
    new Date(base.getTime() + hours * HOUR).toISOString();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();
    prisma = app.get(PrismaService);

    // One copy only, so the copy limit can be tested.
    const genre = await prisma.genre.findFirstOrThrow();
    const book = await prisma.book.create({
      data: {
        title: `E2E Book ${stamp}`,
        author: 'E2E Author',
        isbn,
        totalCopies: 1,
        genreId: genre.id,
      },
    });
    bookId = book.id;
    spaceId = (await prisma.space.findFirstOrThrow()).id;

    await http()
      .post('/auth/register')
      .send({ email: patronEmail, name: 'E2E Patron', password })
      .expect(201);
    patron = await login(patronEmail);

    // Registration always creates patrons, so the librarian is made directly.
    await prisma.user.create({
      data: {
        email: librarianEmail,
        name: 'E2E Librarian',
        password: await bcrypt.hash(password, 10),
        role: 'LIBRARIAN',
      },
    });
    librarian = await login(librarianEmail);
  });

  afterAll(async () => {
    await prisma.book.deleteMany({ where: { isbn } });
    await prisma.user.deleteMany({
      where: { email: { in: [patronEmail, librarianEmail] } },
    });
    await app.close();
  });

  describe('role checks', () => {
    it('rejects requests without a token (401)', async () => {
      await http().get('/borrow-requests/mine').expect(401);
      await http().post('/bookings').send({}).expect(401);
    });

    it('blocks a patron from listing all borrow requests (403)', () =>
      http().get('/borrow-requests').set(auth(patron)).expect(403));

    it('blocks a patron from listing all bookings (403)', () =>
      http().get('/bookings').set(auth(patron)).expect(403));

    it('lets a librarian list borrow requests and bookings (200)', async () => {
      await http().get('/borrow-requests').set(auth(librarian)).expect(200);
      await http().get('/bookings').set(auth(librarian)).expect(200);
    });

    it('registers new accounts as patrons even if a role is sent', async () => {
      const email = `role-${stamp}@e2e.test`;
      try {
        const res = await http()
          .post('/auth/register')
          .send({ email, name: 'Sneaky', password, role: 'LIBRARIAN' })
          .expect(201);
        expect(res.body.role).toBe('PATRON');
      } finally {
        await prisma.user.deleteMany({ where: { email } });
      }
    });

    it('lets anyone read genres', () => http().get('/genres').expect(200));

    it('blocks changing genres without a token (401)', async () => {
      await http()
        .post('/genres')
        .send({ name: `E2E ${stamp}` })
        .expect(401);
      await http().patch('/genres/1').send({ name: 'x' }).expect(401);
      await http().delete('/genres/1').expect(401);
    });

    it('blocks a patron from changing genres (403)', async () => {
      await http()
        .post('/genres')
        .set(auth(patron))
        .send({ name: `E2E ${stamp}` })
        .expect(403);
      await http().delete('/genres/1').set(auth(patron)).expect(403);
    });

    it('lets a librarian create and delete a genre', async () => {
      const name = `E2E Genre ${stamp}`;
      try {
        const res = await http()
          .post('/genres')
          .set(auth(librarian))
          .send({ name })
          .expect(201);
        await http()
          .delete(`/genres/${res.body.id}`)
          .set(auth(librarian))
          .expect(200);
      } finally {
        await prisma.genre.deleteMany({ where: { name } });
      }
    });
  });

  describe('borrow requests and fines', () => {
    it('creates a PENDING request for the patron (201)', async () => {
      const res = await http()
        .post('/borrow-requests')
        .set(auth(patron))
        .send({ bookIds: [bookId] })
        .expect(201);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].status).toBe('PENDING');
      requestId = res.body[0].id;
    });

    it('refuses a second open request for the same book (409)', () =>
      http()
        .post('/borrow-requests')
        .set(auth(patron))
        .send({ bookIds: [bookId] })
        .expect(409));

    it('blocks a patron from approving their own request (403)', () =>
      http()
        .patch(`/borrow-requests/${requestId}`)
        .set(auth(patron))
        .send({ status: 'APPROVED' })
        .expect(403));

    it('refuses to skip straight from PENDING to RETURNED (400)', () =>
      http()
        .patch(`/borrow-requests/${requestId}`)
        .set(auth(librarian))
        .send({ status: 'RETURNED' })
        .expect(400));

    it('approves the request with a due date 14 days ahead', async () => {
      const res = await http()
        .patch(`/borrow-requests/${requestId}`)
        .set(auth(librarian))
        .send({ status: 'APPROVED' })
        .expect(200);
      expect(res.body.status).toBe('APPROVED');
      const days = (new Date(res.body.dueDate).getTime() - Date.now()) / DAY;
      expect(Math.round(days)).toBe(14);
    });

    it('will not approve a second loan when the only copy is out (409)', async () => {
      const res = await http()
        .post('/borrow-requests')
        .set(auth(librarian))
        .send({ bookIds: [bookId] })
        .expect(201);
      await http()
        .patch(`/borrow-requests/${res.body[0].id}`)
        .set(auth(librarian))
        .send({ status: 'APPROVED' })
        .expect(409);
    });

    it('charges a fine for each started day late on return', async () => {
      // Due a little under three days ago: three started days late.
      await prisma.borrowRequest.update({
        where: { id: requestId },
        data: { dueDate: new Date(Date.now() - 3 * DAY + HOUR) },
      });
      const rate = Number(process.env.FINE_RATE_PER_DAY ?? 0.5);

      const res = await http()
        .patch(`/borrow-requests/${requestId}`)
        .set(auth(librarian))
        .send({ status: 'RETURNED' })
        .expect(200);

      expect(res.body.status).toBe('RETURNED');
      expect(res.body.returnedAt).toBeTruthy();
      expect(res.body.fineAmount).toBeCloseTo(3 * rate, 2);
    });

    it('cannot reopen a returned request (400)', () =>
      http()
        .patch(`/borrow-requests/${requestId}`)
        .set(auth(librarian))
        .send({ status: 'APPROVED' })
        .expect(400));
  });

  describe('booking conflicts', () => {
    it('books a free slot (201)', async () => {
      const res = await http()
        .post('/bookings')
        .set(auth(patron))
        .send({ spaceId, startTime: at(0), endTime: at(2) })
        .expect(201);
      expect(res.body.status).toBe('CONFIRMED');
    });

    it('refuses an overlapping booking for the same space (409)', () =>
      http()
        .post('/bookings')
        .set(auth(librarian))
        .send({ spaceId, startTime: at(1), endTime: at(3) })
        .expect(409));

    it('refuses a booking that sits inside an existing one (409)', () =>
      http()
        .post('/bookings')
        .set(auth(librarian))
        .send({ spaceId, startTime: at(0.5), endTime: at(1.5) })
        .expect(409));

    it('allows a booking that starts exactly when the last one ends (201)', () =>
      http()
        .post('/bookings')
        .set(auth(librarian))
        .send({ spaceId, startTime: at(2), endTime: at(3) })
        .expect(201));

    it('rejects an end time before the start time (400)', () =>
      http()
        .post('/bookings')
        .set(auth(patron))
        .send({ spaceId, startTime: at(6), endTime: at(5) })
        .expect(400));

    it('rejects a booking in the past (400)', () =>
      http()
        .post('/bookings')
        .set(auth(patron))
        .send({
          spaceId,
          startTime: new Date(Date.now() - 2 * HOUR).toISOString(),
          endTime: new Date(Date.now() - HOUR).toISOString(),
        })
        .expect(400));

    it("shows the patron's booking in GET /bookings/mine", async () => {
      const res = await http()
        .get('/bookings/mine')
        .set(auth(patron))
        .expect(200);
      expect(
        res.body.some((b: { startTime: string }) => b.startTime === at(0)),
      ).toBe(true);
    });
  });
});
