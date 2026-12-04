import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { ReviewsService } from './reviews.service';

describe('ReviewsService', () => {
  let service: ReviewsService;
  let prisma: {
    book: { findUnique: jest.Mock };
    review: {
      create: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      aggregate: jest.Mock;
    };
  };

  beforeEach(() => {
    prisma = {
      book: { findUnique: jest.fn().mockResolvedValue({ id: 1 }) },
      review: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        aggregate: jest.fn(),
      },
    };
    service = new ReviewsService(prisma as any);
  });

  describe('create', () => {
    it('throws NotFoundException when the book does not exist', async () => {
      prisma.book.findUnique.mockResolvedValue(null);
      await expect(
        service.create(99, 1, { rating: 5 }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('throws ConflictException when the user already reviewed the book', async () => {
      prisma.review.create.mockRejectedValue({ code: 'P2002' });
      await expect(
        service.create(1, 1, { rating: 5 }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('update', () => {
    it('throws ForbiddenException when editing someone else\'s review', async () => {
      prisma.review.findUnique.mockResolvedValue({ id: 1, userId: 2 });
      await expect(
        service.update(1, 1, { rating: 3 }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.review.update).not.toHaveBeenCalled();
    });

    it('lets the owner edit their review', async () => {
      prisma.review.findUnique.mockResolvedValue({ id: 1, userId: 1 });
      prisma.review.update.mockResolvedValue({ id: 1, rating: 3 });
      await service.update(1, 1, { rating: 3 });
      expect(prisma.review.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { rating: 3 },
      });
    });
  });

  describe('remove', () => {
    it('throws ForbiddenException when a patron deletes someone else\'s review', async () => {
      prisma.review.findUnique.mockResolvedValue({ id: 1, userId: 2 });
      await expect(
        service.remove(1, 1, Role.PATRON),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.review.delete).not.toHaveBeenCalled();
    });

    it('lets a librarian delete any review', async () => {
      prisma.review.findUnique.mockResolvedValue({ id: 1, userId: 2 });
      prisma.review.delete.mockResolvedValue({});
      const result = await service.remove(1, 5, Role.LIBRARIAN);
      expect(result).toEqual({ deleted: true });
    });

    it('throws NotFoundException when the review does not exist', async () => {
      prisma.review.findUnique.mockResolvedValue(null);
      await expect(
        service.remove(1, 1, Role.PATRON),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('getSummary', () => {
    it('returns 0 average and 0 count when there are no reviews', async () => {
      prisma.review.aggregate.mockResolvedValue({
        _avg: { rating: null },
        _count: { rating: 0 },
      });
      const result = await service.getSummary(1);
      expect(result).toEqual({ bookId: 1, averageRating: 0, reviewCount: 0 });
    });

    it('rounds the average to one decimal place', async () => {
      prisma.review.aggregate.mockResolvedValue({
        _avg: { rating: 4.3333 },
        _count: { rating: 3 },
      });
      const result = await service.getSummary(1);
      expect(result.averageRating).toBe(4.3);
      expect(result.reviewCount).toBe(3);
    });
  });
});