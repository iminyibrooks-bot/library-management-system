import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';

@Injectable()
export class ReviewsService {
  constructor(private prisma: PrismaService) {}

  async create(bookId: number, userId: number, dto: CreateReviewDto) {
    await this.ensureBookExists(bookId);
    try {
      return await this.prisma.review.create({
        data: { ...dto, bookId, userId },
      });
    } catch (e: any) {
      if (e.code === 'P2002') {
        throw new ConflictException('You have already reviewed this book');
      }
      throw e;
    }
  }

  async findByBook(bookId: number) {
    await this.ensureBookExists(bookId);
    return this.prisma.review.findMany({
      where: { bookId },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, name: true } } },
    });
  }

  async getSummary(bookId: number) {
    await this.ensureBookExists(bookId);
    const result = await this.prisma.review.aggregate({
      where: { bookId },
      _avg: { rating: true },
      _count: { rating: true },
    });
    return {
      bookId,
      averageRating: result._avg.rating
        ? Math.round(result._avg.rating * 10) / 10
        : 0,
      reviewCount: result._count.rating,
    };
  }

  async update(id: number, userId: number, dto: UpdateReviewDto) {
    const review = await this.findReviewOrFail(id);
    if (review.userId !== userId) {
      throw new ForbiddenException('You can only edit your own review');
    }
    return this.prisma.review.update({ where: { id }, data: dto });
  }

  async remove(id: number, userId: number, role: Role) {
    const review = await this.findReviewOrFail(id);
    if (review.userId !== userId && role !== Role.LIBRARIAN) {
      throw new ForbiddenException('You can only delete your own review');
    }
    await this.prisma.review.delete({ where: { id } });
    return { deleted: true };
  }

  private async ensureBookExists(bookId: number) {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) throw new NotFoundException('Book not found');
  }

  private async findReviewOrFail(id: number) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException('Review not found');
    return review;
  }
}