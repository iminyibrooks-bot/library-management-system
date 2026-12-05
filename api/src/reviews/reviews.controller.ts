import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

type AuthedReq = { user: { id: number; role: Role } };

@Controller()
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get('books/:bookId/reviews')
  findByBook(@Param('bookId', ParseIntPipe) bookId: number) {
    return this.reviewsService.findByBook(bookId);
  }

  @Get('books/:bookId/reviews/summary')
  getSummary(@Param('bookId', ParseIntPipe) bookId: number) {
    return this.reviewsService.getSummary(bookId);
  }

  @Post('books/:bookId/reviews')
  @UseGuards(JwtAuthGuard)
  create(
    @Param('bookId', ParseIntPipe) bookId: number,
    @Req() req: AuthedReq,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewsService.create(bookId, req.user.id, dto);
  }

  @Patch('reviews/:id')
  @UseGuards(JwtAuthGuard)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthedReq,
    @Body() dto: UpdateReviewDto,
  ) {
    return this.reviewsService.update(id, req.user.id, dto);
  }

  @Delete('reviews/:id')
  @UseGuards(JwtAuthGuard)
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: AuthedReq) {
    return this.reviewsService.remove(id, req.user.id, req.user.role);
  }
}