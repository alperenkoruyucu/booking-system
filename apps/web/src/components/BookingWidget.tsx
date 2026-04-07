"use client";

import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { Loader2 } from "lucide-react";
import {
  getIstanbulYmd,
  isTimeSlotHourPassedForIstanbulToday,
  SEED_DEMO_USER_ID,
} from "@repo/shared";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { Calendar } from "./Calendar";
import { ConfirmationModal } from "./ConfirmationModal";
import { TimeSlotPicker } from "./TimeSlotPicker";

const API_BASE = "http://127.0.0.1:3001";

const cardClass =
  "rounded-xl border border-gray-100 bg-white p-4 shadow-card sm:p-5";

type BookingWidgetProps = {
  className?: string;
};

export function BookingWidget({ className }: BookingWidgetProps) {
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [slots, setSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmedDate, setConfirmedDate] = useState<Date>(new Date());
  const [confirmedSlot, setConfirmedSlot] = useState("");

  const dateParam = getIstanbulYmd(selectedDate);
  const istanbulTodayYmd = getIstanbulYmd(new Date());
  const isIstanbulToday = dateParam === istanbulTodayYmd;

  const fetchAvailable = useCallback(async () => {
    setLoadingSlots(true);
    setError(null);
    setSelectedSlot(null);

    if (dateParam < istanbulTodayYmd) {
      setSlots([]);
      setLoadingSlots(false);
      setError("Müsait seans bulunamadı.");
      return;
    }

    try {
      const res = await fetch(
        `${API_BASE}/bookings/available?date=${encodeURIComponent(dateParam)}`,
        { cache: "no-store" },
      );
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          message?: string | string[];
        } | null;
        const msg = body?.message;
        setSlots([]);
        setError(
          typeof msg === "string"
            ? msg
            : Array.isArray(msg)
              ? msg.join(", ")
              : "Müsait saatler alınamadı.",
        );
        return;
      }
      const data = (await res.json()) as unknown;
      if (!Array.isArray(data)) {
        setSlots([]);
        setError("Beklenmeyen yanıt formatı.");
        return;
      }
      setSlots(data.filter((x): x is string => typeof x === "string"));
    } catch {
      setSlots([]);
      setError(
        "Sunucuya bağlanılamadı. API’nin çalıştığından emin olun (ör. 127.0.0.1:3001).",
      );
    } finally {
      setLoadingSlots(false);
    }
  }, [dateParam, istanbulTodayYmd, selectedDate]);

  useEffect(() => {
    void fetchAvailable();
  }, [fetchAvailable]);

  async function handleBookSession() {
    if (!selectedSlot) return;
    if (dateParam < istanbulTodayYmd) {
      setError("Müsait seans bulunamadı.");
      return;
    }
    if (
      isTimeSlotHourPassedForIstanbulToday(
        selectedSlot,
        dateParam,
        new Date(),
      )
    ) {
      setError(
        "Bugün için bu saat İstanbul saatine göre artık müsait değil.",
      );
      return;
    }
    setBookingLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: SEED_DEMO_USER_ID,
          date: dateParam,
          timeSlot: selectedSlot,
        }),
      });
      const body = (await res.json().catch(() => null)) as {
        message?: string | string[];
      } | null;

      if (!res.ok) {
        const msg = body?.message;
        setError(
          typeof msg === "string"
            ? msg
            : Array.isArray(msg)
              ? msg.join(", ")
              : res.status === 409
                ? "Bu seans zaten dolu."
                : "Rezervasyon tamamlanamadı.",
        );
        return;
      }

      setConfirmedDate(selectedDate);
      setConfirmedSlot(selectedSlot);
      setModalOpen(true);
      await fetchAvailable();
      setSelectedSlot(null);
    } catch {
      setError("Bağlantı hatası. Lütfen tekrar deneyin.");
    } finally {
      setBookingLoading(false);
    }
  }

  const disabledBook =
    !selectedSlot || loadingSlots || bookingLoading || slots.length === 0;

  return (
    <div className={cn("flex flex-col gap-3 lg:gap-4", className)}>
      {error ? (
        <div
          className="rounded-xl border border-red-100 bg-red-50/80 px-3 py-2.5 text-sm font-medium text-red-800 shadow-card"
          role="alert"
        >
          {error}
        </div>
      ) : null}

      <div className={cardClass}>
        <div className="mb-3 space-y-0.5">
          <h2 className="text-[15px] font-bold text-gray-900 sm:text-base">
            Müsait günler
          </h2>
          <p className="text-sm font-medium text-gray-500">
            <span className="capitalize">
              {format(selectedDate, "d MMMM yyyy, EEEE", { locale: tr })}
            </span>
          </p>
        </div>
        <Calendar value={selectedDate} onChange={setSelectedDate} />
      </div>

      <div className={cardClass}>
        <TimeSlotPicker
          slots={slots}
          selected={selectedSlot}
          onSelect={setSelectedSlot}
          loading={loadingSlots}
          isIstanbulToday={isIstanbulToday}
        />
        <button
          type="button"
          disabled={disabledBook}
          onClick={() => void handleBookSession()}
          className={cn(
            "mt-4 flex w-full items-center justify-center gap-2 rounded-lg py-3 text-[15px] font-bold text-white transition-colors",
            disabledBook
              ? "cursor-not-allowed bg-blue-600/50 hover:bg-blue-600/50"
              : "bg-blue-600 hover:bg-blue-700",
          )}
        >
          {bookingLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Gönderiliyor…
            </>
          ) : (
            "Book Session"
          )}
        </button>
      </div>

      <ConfirmationModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        date={confirmedDate}
        timeSlot={confirmedSlot}
      />
    </div>
  );
}
