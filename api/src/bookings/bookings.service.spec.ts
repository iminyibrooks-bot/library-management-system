import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { BookingsService } from './bookings.service';

const HOUR = 60 * 60 * 1000;
const hoursFromNow = (hours: number) =>
  new Date(Date.now() + hours * HOUR).toISOString();

describe('BookingsService', () => {
  let service: BookingsService;
  let prisma: {
    space: { findUnique: jest.Mock };
    booking: { findFirst: jest.Mock; create: jest.Mock };
  };

  const slot = {
    spaceId: 1,
    startTime: hoursFromNow(24),
    endTime: hoursFromNow(26),
  };

  beforeEach(() => {
    prisma = {
      space: {
        findUnique: jest.fn().mockResolvedValue({ id: 1, name: 'Room A' }),
      },
      booking: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({ id: 10 }),
      },
    };
    service = new BookingsService(prisma as any);
  });

  describe('create', () => {
    it('creates the booking when the slot is free', async () => {
      await expect(service.create(5, slot)).resolves.toEqual({ id: 10 });
      expect(prisma.booking.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            userId: 5,
            spaceId: 1,
            startTime: new Date(slot.startTime),
            endTime: new Date(slot.endTime),
          },
        }),
      );
    });

    it('checks for an overlapping CONFIRMED booking on the same space', async () => {
      await service.create(5, slot);
      // Two ranges overlap when each starts before the other ends.
      expect(prisma.booking.findFirst).toHaveBeenCalledWith({
        where: {
          spaceId: 1,
          status: 'CONFIRMED',
          startTime: { lt: new Date(slot.endTime) },
          endTime: { gt: new Date(slot.startTime) },
        },
      });
    });

    it('throws ConflictException and saves nothing when the slot overlaps', async () => {
      prisma.booking.findFirst.mockResolvedValue({ id: 3, spaceId: 1 });
      await expect(service.create(5, slot)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(prisma.booking.create).not.toHaveBeenCalled();
    });

    it('rejects an end time that is not after the start time', async () => {
      await expect(
        service.create(5, { ...slot, endTime: slot.startTime }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.booking.findFirst).not.toHaveBeenCalled();
    });

    it('rejects a start time in the past', async () => {
      await expect(
        service.create(5, {
          ...slot,
          startTime: hoursFromNow(-2),
          endTime: hoursFromNow(-1),
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.booking.create).not.toHaveBeenCalled();
    });

    it('throws NotFoundException for a space that does not exist', async () => {
      prisma.space.findUnique.mockResolvedValue(null);
      await expect(service.create(5, slot)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prisma.booking.create).not.toHaveBeenCalled();
    });
  });
});
