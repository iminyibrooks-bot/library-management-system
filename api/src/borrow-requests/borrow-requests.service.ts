import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { calculateFine } from './fine-calculator';

const LOAN_DAYS = 14;
// read at call time: .env is loaded in main.ts after imports run
const fineRate = () => Number(process.env.FINE_RATE_PER_DAY ?? 0.5);

const bookSummary = { select: { id: true, title: true, author: true } };
const userSummary = { select: { id: true, name: true, email: true } };

@Injectable()
export class BorrowRequestsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, dto: CreateBorrowRequestDto) {
    const bookIds = [...new Set(dto.bookIds)];

    const books = await this.prisma.book.findMany({
      where: { id: { in: bookIds } },
      select: { id: true },
    });
    if (books.length !== bookIds.length) {
      throw new NotFoundException('One or more books do not exist');
    }

    const open = await this.prisma.borrowRequest.findMany({
      where: {
        userId,
        bookId: { in: bookIds },
        status: { in: [BorrowStatus.PENDING, BorrowStatus.APPROVED] },
      },
      select: { bookId: true },
    });
    if (open.length > 0) {
      const ids = open.map((r) => r.bookId).join(', ');
      throw new ConflictException(`You already have an open request for book id(s): ${ids}`);
    }

    return this.prisma.$transaction(
      bookIds.map((bookId) =>
        this.prisma.borrowRequest.create({
          data: { userId, bookId },
          include: { book: bookSummary },
        }),
      ),
    );
  }

  findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      include: { book: bookSummary },
      orderBy: { requestedAt: 'desc' },
    });
  }

  findAll(status?: BorrowStatus) {
    return this.prisma.borrowRequest.findMany({
      where: status ? { status } : {},
      include: { book: bookSummary, user: userSummary },
      orderBy: { requestedAt: 'desc' },
    });
  }

  async update(id: number, dto: UpdateBorrowRequestDto) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id },
      include: { book: true },
    });
    if (!request) throw new NotFoundException('Borrow request not found');

    const allowed: Record<BorrowStatus, BorrowStatus[]> = {
      PENDING: ['APPROVED', 'REJECTED'],
      APPROVED: ['RETURNED'],
      REJECTED: [],
      RETURNED: [],
    };
    if (!allowed[request.status].includes(dto.status)) {
      throw new BadRequestException(
        `Cannot change status from ${request.status} to ${dto.status}`,
      );
    }

    const data: {
      status: BorrowStatus;
      dueDate?: Date;
      returnedAt?: Date;
      fineAmount?: number;
    } = { status: dto.status };

    if (dto.status === 'APPROVED') {
      const out = await this.prisma.borrowRequest.count({
        where: { bookId: request.bookId, status: 'APPROVED' },
      });
      if (out >= request.book.totalCopies) {
        throw new ConflictException('No copies of this book are available');
      }
      const due = new Date();
      due.setDate(due.getDate() + LOAN_DAYS);
      data.dueDate = due;
    }

    if (dto.status === 'RETURNED') {
      const returnedAt = new Date();
      data.returnedAt = returnedAt;
      data.fineAmount = request.dueDate
        ? calculateFine(request.dueDate, returnedAt, fineRate())
        : 0;
    }

    return this.prisma.borrowRequest.update({
      where: { id },
      data,
      include: { book: bookSummary, user: userSummary },
    });
  }
}
