import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Query,
} from "@nestjs/common";
import { BookingSchema, type Booking } from "@repo/shared";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { BookingsService } from "./bookings.service";

@Controller("bookings")
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get("available")
  async getAvailable(@Query("date") date: string | undefined) {
    if (date === undefined || date === "") {
      throw new BadRequestException("date sorgu parametresi zorunludur");
    }
    return this.bookingsService.getAvailableSessions(date);
  }

  @Post()
  async create(@Body(new ZodValidationPipe(BookingSchema)) body: Booking) {
    return this.bookingsService.bookSession(body);
  }
}
