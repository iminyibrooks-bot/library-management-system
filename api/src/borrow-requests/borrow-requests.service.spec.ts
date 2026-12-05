import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { BorrowRequestsService } from './borrow-requests.service';

const DAY = 24 * 60 * 60 * 1000;

describe('BorrowRequestsService', () => {
  let service: BorrowRequestsService;
  let prisma: {
    book: { findMany: jest.Mock };
    borrowRequest: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      count: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
    $transaction: jest.Mock;
  };
  const originalRate = process.env.FINE_RATE_PER_DAY;

  beforeEach(() => {
    prisma = {
      book: { findMany: jest.fn() },
      borrowRequest: {
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn(),
        count: jest.fn().mockResolvedValue(0),
        create: jest.fn((args) => args),
        // Echo back what would be saved, so tests can inspect it.
        update: jest.fn((args) => Promise.resolve(args.data)),
      },
      $transaction: jest.fn((ops) => Promise.resolve(ops)),
    };
    service = new BorrowRequestsService(prisma as any);
    process.env.FINE_RATE_PER_DAY = '0.5';
  });

  afterAll(() => {
    if (originalRate === undefined) delete process.env.FINE_RATE_PER_DAY;
    else process.env.FINE_RATE_PER_DAY = originalRate;
  });

  describe('create', () => {
    it('creates one request per book, ignoring duplicate ids', async () => {
      prisma.book.findMany.mockResolvedValue([{ id: 1 }, { id: 2 }]);
      const created = await service.create(7, { bookIds: [1, 2, 2] });
      expect(created).toHaveLength(2);
      expect(prisma.borrowRequest.create).toHaveBeenCalledTimes(2);
    });

    it('throws NotFoundException when a book does not exist', async () => {
      prisma.book.findMany.mockResolvedValue([{ id: 1 }]);
      await expect(
        service.create(7, { bookIds: [1, 99] }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('throws ConflictException when the patron already has an open request', async () => {
      prisma.book.findMany.mockResolvedValue([{ id: 1 }]);
      prisma.borrowRequest.findMany.mockResolvedValue([{ bookId: 1 }]);
      await expect(service.create(7, { bookIds: [1] })).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const request = (overrides: object = {}) => ({
      id: 1,
      bookId: 4,
      status: 'PENDING',
      dueDate: null,
      book: { id: 4, totalCopies: 2 },
      ...overrides,
    });

    it('throws NotFoundException for an unknown request', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue(null);
      await expect(
        service.update(1, { status: 'APPROVED' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it.each([
      ['PENDING', 'RETURNED'],
      ['APPROVED', 'PENDING'],
      ['REJECTED', 'APPROVED'],
      ['RETURNED', 'APPROVED'],
    ])('refuses to change %s to %s', async (from, to) => {
      prisma.borrowRequest.findUnique.mockResolvedValue(
        request({ status: from }),
      );
      await expect(
        service.update(1, { status: to as any }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.borrowRequest.update).not.toHaveBeenCalled();
    });

    it('sets a due date 14 days ahead when approving', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue(request());
      const saved = await service.update(1, { status: 'APPROVED' });
      expect(saved.dueDate).toBeInstanceOf(Date);
      const days = ((saved.dueDate as Date).getTime() - Date.now()) / DAY;
      expect(Math.round(days)).toBe(14);
    });

    it('refuses to approve when every copy is already out', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue(request());
      prisma.borrowRequest.count.mockResolvedValue(2); // totalCopies is 2
      await expect(
        service.update(1, { status: 'APPROVED' }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.borrowRequest.update).not.toHaveBeenCalled();
    });

    it('charges FINE_RATE_PER_DAY for each started day late on return', async () => {
      // Due 3 days and 1 hour ago: 4 started days late.
      const dueDate = new Date(Date.now() - 3 * DAY - 60 * 60 * 1000);
      prisma.borrowRequest.findUnique.mockResolvedValue(
        request({ status: 'APPROVED', dueDate }),
      );
      const saved = await service.update(1, { status: 'RETURNED' });
      expect(saved.status).toBe('RETURNED');
      expect(saved.returnedAt).toBeInstanceOf(Date);
      expect(saved.fineAmount).toBe(2);
    });

    it('charges nothing for an on-time return', async () => {
      const dueDate = new Date(Date.now() + 5 * DAY);
      prisma.borrowRequest.findUnique.mockResolvedValue(
        request({ status: 'APPROVED', dueDate }),
      );
      const saved = await service.update(1, { status: 'RETURNED' });
      expect(saved.fineAmount).toBe(0);
    });

    it('uses the configured rate', async () => {
      process.env.FINE_RATE_PER_DAY = '1.25';
      const dueDate = new Date(Date.now() - 2 * DAY + 60 * 60 * 1000);
      prisma.borrowRequest.findUnique.mockResolvedValue(
        request({ status: 'APPROVED', dueDate }),
      );
      const saved = await service.update(1, { status: 'RETURNED' });
      expect(saved.fineAmount).toBe(2.5);
    });
  });
});
