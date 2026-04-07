import {
  BadRequestException,
  ConflictException,
  Injectable,
} from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import {
  type Booking,
  filterSlotsAfterIstanbulHour,
  getIstanbulYmd,
  isTimeSlotHourPassedForIstanbulToday,
  utcDateOnlyToYmd,
} from "@repo/shared";
import { bookings, db } from "../db";

const STANDARD_SESSION_SLOTS = [
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
] as const;

function parseDateOnlyParam(isoDate: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    throw new BadRequestException("Geçersiz tarih formatı; YYYY-MM-DD kullanın");
  }
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  return new Date(Date.UTC(y, m - 1, d));
}

function toDateOnlyUtc(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

@Injectable()
export class BookingsService {
  async getAvailableSessions(date: string): Promise<string[]> {
    const bookingDate = parseDateOnlyParam(date);

    const rows = await db
      .select({ timeSlot: bookings.timeSlot })
      .from(bookings)
      .where(eq(bookings.date, bookingDate));

    const booked = new Set(rows.map((r) => r.timeSlot));

    const free = STANDARD_SESSION_SLOTS.filter((slot) => !booked.has(slot));
    const now = new Date();
    return filterSlotsAfterIstanbulHour(free, date.trim(), now);
  }

  async bookSession(data: Booking) {
    const bookingDate = toDateOnlyUtc(data.date);
    const bookingYmd = utcDateOnlyToYmd(bookingDate);
    const now = new Date();
    if (bookingYmd < getIstanbulYmd(now)) {
      throw new BadRequestException("Geçmiş bir tarihe rezervasyon yapılamaz");
    }
    if (
      isTimeSlotHourPassedForIstanbulToday(data.timeSlot, bookingYmd, now)
    ) {
      throw new BadRequestException(
        "Bugün için seçilen saat İstanbul saatine göre geçmişte kaldı",
      );
    }

    const existing = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(
        and(
          eq(bookings.date, bookingDate),
          eq(bookings.timeSlot, data.timeSlot),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      throw new ConflictException("Bu seans zaten dolu");
    }

    const [created] = await db
      .insert(bookings)
      .values({
        userId: data.userId,
        date: bookingDate,
        timeSlot: data.timeSlot,
      })
      .returning();

    return created;
  }
}
