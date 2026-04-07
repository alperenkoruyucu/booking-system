"use client";

import { getIstanbulHour, parseSlotHour } from "@repo/shared";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

type TimeSlotPickerProps = {
  slots: string[];
  selected: string | null;
  onSelect: (slot: string) => void;
  loading: boolean;
  /** API’ye giden YYYY-MM-DD ile aynı; İstanbul’daki bugün mü? */
  isIstanbulToday: boolean;
  className?: string;
};

export function TimeSlotPicker({
  slots,
  selected,
  onSelect,
  loading,
  isIstanbulToday,
  className,
}: TimeSlotPickerProps) {
  const now = new Date();
  const istanbulHour = getIstanbulHour(now);

  if (loading) {
    return (
      <div className={cn("space-y-3", className)}>
        <p className="text-[15px] font-bold text-gray-900">Müsait saatler</p>
        <div className="flex items-center gap-2 text-sm font-medium text-gray-500">
          <Loader2
            className="h-4 w-4 shrink-0 animate-spin text-blue-600"
            aria-hidden
          />
          <span>Müsait saatler yükleniyor…</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {Array.from({ length: 9 }).map((_, i) => (
            <div
              key={i}
              className="h-10 animate-pulse rounded-lg border border-gray-100 bg-gray-50"
            />
          ))}
        </div>
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <div className={cn("space-y-2", className)}>
        <p className="text-[15px] font-bold text-gray-900">Müsait saatler</p>
        <p className="text-sm font-medium text-gray-500">
          Bu tarih için müsait seans bulunmuyor.
        </p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      <p className="text-[15px] font-bold text-gray-900">Müsait saatler</p>
      <div className="grid grid-cols-3 gap-1.5" role="list">
        {slots.map((slot) => {
          const isSelected = selected === slot;
          const slotH = parseSlotHour(slot);
          const isPastSlot =
            isIstanbulToday && slotH !== -1 && slotH <= istanbulHour;

          return (
            <button
              key={slot}
              type="button"
              role="listitem"
              disabled={isPastSlot}
              onClick={() => {
                if (!isPastSlot) onSelect(slot);
              }}
              className={cn(
                "rounded-lg border px-3 py-2 text-sm font-medium tabular-nums transition-colors",
                isPastSlot &&
                  "cursor-not-allowed border-gray-200 bg-white text-gray-500 opacity-40 hover:border-gray-200",
                !isPastSlot &&
                  isSelected &&
                  "border-blue-600 bg-blue-600 text-white hover:bg-blue-700",
                !isPastSlot &&
                  !isSelected &&
                  "border border-gray-200 bg-white text-gray-800 hover:border-gray-300",
              )}
            >
              {slot}
            </button>
          );
        })}
      </div>
    </div>
  );
}
