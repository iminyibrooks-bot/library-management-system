import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';

try {
  process.loadEnvFile();
} catch {
  // rely on real environment variables
}

describe('Reviews (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const stamp = Date.now();
  const ownerEmail = `owner-${stamp}@e2e.test`;
  const otherEmail = `other-${stamp}@e2e.test`;
  const password = 'password123';
  let ownerToken: string;
  let otherToken: string;
  let bookId: number;
  let reviewId: number;

  const login = async (email: string) => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, name: 'E2E User', password })
      .expect(201);
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password });
    return res.body.access_token as string;
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();
    prisma = app.get(PrismaService);

    const book = await prisma.book.findFirstOrThrow();
    bookId = book.id;
    ownerToken = await login(ownerEmail);
    otherToken = await login(otherEmail);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [ownerEmail, otherEmail] } },
    });
    await app.close();
  });

  it('rejects a review without a token (401)', () => {
    return request(app.getHttpServer())
      .post(`/books/${bookId}/reviews`)
      .send({ rating: 4 })
      .expect(401);
  });

  it('rejects a rating above 5 (400)', () => {
    return request(app.getHttpServer())
      .post(`/books/${bookId}/reviews`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ rating: 6 })
      .expect(400);
  });

  it('creates a review (201)', async () => {
    const res = await request(app.getHttpServer())
      .post(`/books/${bookId}/reviews`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ rating: 5, comment: 'e2e review' })
      .expect(201);
    reviewId = res.body.id;
  });

  it('rejects a second review by the same user (409)', () => {
    return request(app.getHttpServer())
      .post(`/books/${bookId}/reviews`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ rating: 3 })
      .expect(409);
  });

  it("forbids editing someone else's review (403)", () => {
    return request(app.getHttpServer())
      .patch(`/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ rating: 1 })
      .expect(403);
  });

  it("forbids a patron deleting someone else's review (403)", () => {
    return request(app.getHttpServer())
      .delete(`/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);
  });

  it('lets the owner delete their review', () => {
    return request(app.getHttpServer())
      .delete(`/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200)
      .expect({ deleted: true });
  });
});