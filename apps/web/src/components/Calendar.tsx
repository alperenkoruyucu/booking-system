"use client";

import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { tr } from "date-fns/locale";
import { getIstanbulYmd } from "@repo/shared";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";

type CalendarProps = {
  value: Date;
  onChange: (date: Date) => void;
  className?: string;
};

const weekStartsOn = 1;

export function Calendar({ value, onChange, className }: CalendarProps) {
  const [monthCursor, setMonthCursor] = useState(() => startOfMonth(value));

  useEffect(() => {
    setMonthCursor(startOfMonth(value));
  }, [value]);

  const monthStart = startOfMonth(monthCursor);
  const monthEnd = endOfMonth(monthCursor);
  const gridStart = startOfWeek(monthStart, { weekStartsOn });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn });
  const days = useMemo(
    () => eachDayOfInterval({ start: gridStart, end: gridEnd }),
    [gridStart, gridEnd],
  );

  const istanbulTodayYmd = getIstanbulYmd(new Date());
  const weekLabels = ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pz"];

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setMonthCursor((m) => addMonths(m, -1))}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-100 bg-white text-gray-500 transition hover:border-gray-200 hover:bg-gray-50 hover:text-gray-700"
          aria-label="Önceki ay"
        >
          <ChevronLeft className="h-4 w-4 stroke-[1.5]" />
        </button>
        <p className="text-center text-[15px] font-bold capitalize text-gray-900">
          {format(monthCursor, "LLLL yyyy", { locale: tr })}
        </p>
        <button
          type="button"
          onClick={() => setMonthCursor((m) => addMonths(m, 1))}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-100 bg-white text-gray-500 transition hover:border-gray-200 hover:bg-gray-50 hover:text-gray-700"
          aria-label="Sonraki ay"
        >
          <ChevronRight className="h-4 w-4 stroke-[1.5]" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wide text-gray-400">
        {weekLabels.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-0.5 gap-x-0">
        {days.map((day) => {
          const inMonth = isSameMonth(day, monthCursor);
          const selected = isSameDay(day, value);
          const dayYmd = getIstanbulYmd(day);
          const isToday = dayYmd === istanbulTodayYmd;
          const isPastDay = dayYmd < istanbulTodayYmd;

          return (
            <div key={day.toISOString()} className="flex justify-center">
              <button
                type="button"
                disabled={isPastDay}
                onClick={() => {
                  if (!isPastDay) onChange(day);
                }}
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-md text-sm font-medium tabular-nums transition-colors",
                  isPastDay &&
                    "cursor-not-allowed opacity-50 hover:bg-transparent",
                  !inMonth && !isPastDay && "cursor-default text-gray-300",
                  inMonth &&
                    !selected &&
                    !isPastDay &&
                    "text-gray-800 hover:bg-gray-50",
                  selected &&
                    !isPastDay &&
                    "bg-blue-600 text-white hover:bg-blue-700",
                  isToday &&
                    !selected &&
                    !isPastDay &&
                    inMonth &&
                    "ring-1 ring-inset ring-blue-600/35",
                )}
              >
                {format(day, "d")}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
