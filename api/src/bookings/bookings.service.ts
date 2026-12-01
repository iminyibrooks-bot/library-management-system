import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

const spaceSummary = { select: { id: true, name: true, capacity: true } };
const userSummary = { select: { id: true, name: true, email: true } };

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  findSpaces() {
    return this.prisma.space.findMany({ orderBy: { name: 'asc' } });
  }

  async create(userId: number, dto: CreateBookingDto) {
    const startTime = new Date(dto.startTime);
    const endTime = new Date(dto.endTime);

    if (endTime <= startTime) {
      throw new BadRequestException('End time must be after start time');
    }
    if (startTime < new Date()) {
      throw new BadRequestException('Start time must be in the future');
    }

    const space = await this.prisma.space.findUnique({
      where: { id: dto.spaceId },
    });
    if (!space) throw new NotFoundException('Space not found');

    const clash = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        status: 'CONFIRMED',
        startTime: { lt: endTime },
        endTime: { gt: startTime },
      },
    });
    if (clash) {
      throw new ConflictException('That space is already booked for this time');
    }

    return this.prisma.booking.create({
      data: { userId, spaceId: dto.spaceId, startTime, endTime },
      include: { space: spaceSummary },
    });
  }

  findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: { space: spaceSummary },
      orderBy: { startTime: 'asc' },
    });
  }

  findAll() {
    return this.prisma.booking.findMany({
      include: { space: spaceSummary, user: userSummary },
      orderBy: { startTime: 'asc' },
    });
  }
}
