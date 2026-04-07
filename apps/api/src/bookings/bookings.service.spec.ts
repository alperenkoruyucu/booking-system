import "reflect-metadata";
import { ConflictException, BadRequestException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { SEED_DEMO_USER_ID } from "@repo/shared";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { BookingsService } from "./bookings.service";
import { db } from "../db";

jest.mock("../db", () => {
  const schema = jest.requireActual("../db/schema") as typeof import("../db/schema");
  return {
    bookings: schema.bookings,
    db: {
      select: jest.fn(),
      insert: jest.fn(),
    },
  };
});

describe("BookingsService", () => {
  let service: BookingsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [BookingsService],
    }).compile();
    service = moduleRef.get(BookingsService);
  });

  describe("getAvailableSessions", () => {
    it("standart seanslardan dolu olanları çıkarır", async () => {
      (db.select as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockImplementation(() =>
            Promise.resolve([
              { timeSlot: "09:00" },
              { timeSlot: "10:00" },
            ]),
          ),
        }),
      });

      const result = await service.getAvailableSessions("2026-08-01");

      expect(result).toEqual([
        "11:00",
        "12:00",
        "13:00",
        "14:00",
        "15:00",
        "16:00",
      ]);
    });

    it("tüm seanslar boşsa tam listeyi döndürür", async () => {
      (db.select as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockImplementation(() => Promise.resolve([])),
        }),
      });

      const result = await service.getAvailableSessions("2026-05-01");

      expect(result).toHaveLength(8);
      expect(result[0]).toBe("09:00");
      expect(result[7]).toBe("16:00");
    });

    it("geçersiz tarih formatında BadRequestException fırlatır", async () => {
      await expect(service.getAvailableSessions("07-04-2026")).rejects.toThrow(
        BadRequestException,
      );
    });

    describe("İstanbul — sorgu günü bugünse geçmiş saatler elenir", () => {
      beforeEach(() => {
        jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate"] });
        jest.setSystemTime(new Date("2026-04-07T12:00:00.000Z"));
      });

      afterEach(() => {
        jest.useRealTimers();
      });

      it("İstanbul saati 15 iken yalnızca 16:00 müsait kalır", async () => {
        (db.select as jest.Mock).mockReturnValue({
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockImplementation(() => Promise.resolve([])),
          }),
        });

        const result = await service.getAvailableSessions("2026-04-07");

        expect(result).toEqual(["16:00"]);
      });
    });
  });

  describe("bookSession", () => {
    it("geçmiş bir tarihte BadRequestException fırlatır ve kayıt eklemez", async () => {
      const err = await service
        .bookSession({
          userId: SEED_DEMO_USER_ID,
          date: new Date(Date.UTC(2020, 0, 1)),
          timeSlot: "09:00",
        })
        .catch((e: unknown) => e);

      expect(err).toBeInstanceOf(BadRequestException);
      expect((err as BadRequestException).message).toBe(
        "Geçmiş bir tarihe rezervasyon yapılamaz",
      );
      expect(db.insert).not.toHaveBeenCalled();
      expect(db.select).not.toHaveBeenCalled();
    });

    it("aynı tarih ve saatte kayıt varsa ConflictException (çifte rezervasyon) fırlatır", async () => {
      (db.select as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            limit: jest.fn().mockImplementation(() =>
              Promise.resolve([{ id: "existing-booking-uuid" }]),
            ),
          }),
        }),
      });

      const err = await service
        .bookSession({
          userId: SEED_DEMO_USER_ID,
          date: new Date(Date.UTC(2026, 8, 10)),
          timeSlot: "09:00",
        })
        .catch((e: unknown) => e);

      expect(err).toBeInstanceOf(ConflictException);
      expect((err as ConflictException).message).toBe("Bu seans zaten dolu");
      expect(db.insert).not.toHaveBeenCalled();
    });

    it("İstanbul bugününde geçmiş saat diliminde BadRequestException fırlatır", async () => {
      jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate"] });
      jest.setSystemTime(new Date("2026-04-07T12:00:00.000Z"));
      try {
        const err = await service
          .bookSession({
            userId: SEED_DEMO_USER_ID,
            date: new Date(Date.UTC(2026, 3, 7)),
            timeSlot: "14:00",
          })
          .catch((e: unknown) => e);

        expect(err).toBeInstanceOf(BadRequestException);
        expect((err as BadRequestException).message).toBe(
          "Bugün için seçilen saat İstanbul saatine göre geçmişte kaldı",
        );
        expect(db.insert).not.toHaveBeenCalled();
      } finally {
        jest.useRealTimers();
      }
    });

    it("slot boşsa insert yapar ve oluşturulan kaydı döndürür", async () => {
      (db.select as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            limit: jest.fn().mockImplementation(() => Promise.resolve([])),
          }),
        }),
      });

      const returning = jest.fn().mockImplementation(() =>
        Promise.resolve([
          {
            id: "new-id",
            userId: SEED_DEMO_USER_ID,
            timeSlot: "14:00",
          },
        ]),
      );

      (db.insert as jest.Mock).mockReturnValue({
        values: jest.fn().mockReturnValue({ returning }),
      });

      const row = await service.bookSession({
        userId: SEED_DEMO_USER_ID,
        date: new Date(Date.UTC(2026, 6, 1)),
        timeSlot: "14:00",
      });

      expect(row).toMatchObject({
        id: "new-id",
        timeSlot: "14:00",
      });
      expect(db.insert).toHaveBeenCalledTimes(1);
      expect(returning).toHaveBeenCalled();
    });
  });
});
