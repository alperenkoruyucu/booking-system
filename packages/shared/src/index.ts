import { z } from "zod";

/** Randevu saatleri İstanbul (Türkiye) takvimine göre değerlendirilir. */
export const ISTANBUL_TIME_ZONE = "Europe/Istanbul";

export function getIstanbulYmd(now: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ISTANBUL_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const y = parts.find((p) => p.type === "year")!.value;
  const m = parts.find((p) => p.type === "month")!.value.padStart(2, "0");
  const d = parts.find((p) => p.type === "day")!.value.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** 0–23, İstanbul yerel saati */
export function getIstanbulHour(now: Date): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: ISTANBUL_TIME_ZONE,
    hour: "numeric",
    hour12: false,
  }).formatToParts(now);
  const h = parts.find((p) => p.type === "hour")!.value;
  return parseInt(h, 10);
}

/** "09:00" → 9 */
export function parseSlotHour(slot: string): number {
  const [h] = slot.split(":");
  const n = parseInt(h ?? "", 10);
  return Number.isNaN(n) ? -1 : n;
}

/** UTC tarih-sade Date → YYYY-MM-DD (API ile aynı) */
export function utcDateOnlyToYmd(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * İstenen gün İstanbul’da bugünse, slot saati şu anki İstanbul saatinden
 * büyük olanları bırakır (ör. saat 20 iken 09–20 elenir).
 */
export function filterSlotsAfterIstanbulHour(
  slots: readonly string[],
  requestedYmd: string,
  now: Date,
): string[] {
  if (requestedYmd !== getIstanbulYmd(now)) {
    return [...slots];
  }
  const currentHour = getIstanbulHour(now);
  return slots.filter((s) => parseSlotHour(s) > currentHour);
}

export function isTimeSlotHourPassedForIstanbulToday(
  timeSlot: string,
  bookingYmd: string,
  now: Date,
): boolean {
  if (bookingYmd !== getIstanbulYmd(now)) {
    return false;
  }
  return parseSlotHour(timeSlot) <= getIstanbulHour(now);
}

/**
 * Örnek demo kullanıcı UUID’si. `apps/api` içinde `npm run seed` bu kimlikle kullanıcı ekler;
 * web uygulaması rezervasyon isteklerinde aynı değeri kullanmalıdır.
 */
export const SEED_DEMO_USER_ID = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11" as const;

export const BookingSchema = z.object({
  userId: z.string(),
  date: z.coerce.date(),
  timeSlot: z.string(),
});

export const SessionSchema = z.object({
  id: z.string(),
  userId: z.string(),
  expiresAt: z.coerce.date(),
});

export type Booking = z.infer<typeof BookingSchema>;
export type Session = z.infer<typeof SessionSchema>;
