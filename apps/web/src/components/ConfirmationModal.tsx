"use client";

import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { Check, X } from "lucide-react";
import { useEffect } from "react";
import { cn } from "@/lib/cn";

type ConfirmationModalProps = {
  open: boolean;
  onClose: () => void;
  date: Date;
  timeSlot: string;
  className?: string;
};

export function ConfirmationModal({
  open,
  onClose,
  date,
  timeSlot,
  className,
}: ConfirmationModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-confirm-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-gray-900/40"
        aria-label="Kapat"
        onClick={onClose}
      />
      <div
        className={cn(
          "relative w-full max-w-md overflow-hidden rounded-xl border border-gray-100 bg-white p-6 shadow-card",
          className,
        )}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          aria-label="Kapat"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-[#2563eb]/10 text-[#2563eb]">
          <Check className="h-7 w-7" strokeWidth={2.5} />
        </div>
        <h2
          id="booking-confirm-title"
          className="text-center text-xl font-bold text-gray-900"
        >
          Rezervasyon onaylandı
        </h2>
        <p className="mt-2 text-center text-sm font-medium text-gray-600">
          Seansınız başarıyla oluşturuldu.
        </p>
        <div className="mt-6 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-center text-sm text-gray-800">
          <p className="font-semibold capitalize text-[#2563eb]">
            {format(date, "d MMMM yyyy, EEEE", { locale: tr })}
          </p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-gray-900">
            {timeSlot}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-lg bg-[#2563eb] py-3 text-sm font-bold text-white transition hover:bg-[#1d4ed8]"
        >
          Tamam
        </button>
      </div>
    </div>
  );
}
