import { BookingWidget } from "@/components/BookingWidget";
import { Briefcase, MapPin, Mail } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-[#f8fafc] px-3 py-6 sm:px-5 sm:py-8 lg:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="grid items-start gap-4 lg:grid-cols-12 lg:gap-6">
          <section className="lg:col-span-7">
            <BookingWidget />
          </section>

          <aside className="lg:col-span-5">
            <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-card sm:p-5">
              <div className="flex gap-4">
                <div
                  className="flex h-[4.5rem] w-[4.5rem] shrink-0 items-center justify-center rounded-full border border-gray-100 bg-gray-50 text-xl font-bold text-gray-600"
                  aria-hidden
                >
                  EY
                </div>
                <div className="min-w-0 flex-1 pt-0.5">
                  <h1 className="text-lg font-bold leading-tight text-gray-900 sm:text-xl">
                    Dr. Elif Yılmaz
                  </h1>
                  <p className="mt-1 text-sm font-medium text-gray-500">
                    Klinik Psikolog
                  </p>
                </div>
              </div>

              <div className="my-4 border-t border-gray-100" />

              <p className="text-sm font-medium leading-relaxed text-gray-600">
                Seans planlamanızı soldaki panelden kolayca yapabilirsiniz. Uygun
                günü seçin, müsait saati belirleyin ve rezervasyonu onaylayın.
              </p>

              <ul className="mt-4 space-y-1.5 text-sm font-medium text-gray-700">
                <li className="flex items-start gap-2.5 rounded-lg border border-gray-100 bg-gray-50/80 px-2.5 py-2">
                  <Briefcase
                    className="mt-0.5 h-4 w-4 shrink-0 text-blue-600"
                    aria-hidden
                  />
                  <span>İstanbul · Yüz yüze ve online seans</span>
                </li>
                <li className="flex items-start gap-2.5 rounded-lg border border-gray-100 bg-gray-50/80 px-2.5 py-2">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-blue-600"
                    aria-hidden
                  />
                  <span>Kadıköy merkez ofis</span>
                </li>
                <li className="flex items-start gap-2.5 rounded-lg border border-gray-100 bg-gray-50/80 px-2.5 py-2">
                  <Mail
                    className="mt-0.5 h-4 w-4 shrink-0 text-blue-600"
                    aria-hidden
                  />
                  <span>elif.yilmaz@example.com</span>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
