"use client";

import { useState } from "react";
import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import { useLang } from "@/components/LangProvider";
import { sportLabel } from "@/lib/i18n";
import { formatSlot, prettyDate } from "@/lib/time";
import { formatINR } from "@/lib/money";

type Booking = {
  reference: string;
  date: string;
  startHour: number;
  sport: string;
  status: string;
  paymentStatus: string;
  amount: number;
  amountPaid: number;
};

export default function MyBookings() {
  const { lang, t } = useLang();
  const [phone, setPhone] = useState("");
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [loading, setLoading] = useState(false);

  async function search() {
    setLoading(true);
    const res = await fetch("/api/my-bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    });
    const data = await res.json();
    setBookings(data.bookings ?? []);
    setLoading(false);
  }

  return (
    <div>
      <TopBar showLinks={false} />
      <main className="mx-auto max-w-xl px-4 pb-24 pt-8">
        <h1 className="text-2xl font-black mb-1">{t("my_bookings")}</h1>
        <p className="text-muted text-sm mb-5">{t("lookup_phone")}</p>

        <div className="flex gap-2">
          <input
            className="input"
            inputMode="numeric"
            placeholder="10-digit mobile"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <button className="btn btn-primary" onClick={search} disabled={phone.replace(/\D/g, "").length < 10}>
            {t("search")}
          </button>
        </div>

        <div className="mt-6 space-y-3">
          {loading && <div className="text-muted text-center py-6">{t("loading")}</div>}
          {bookings && bookings.length === 0 && (
            <div className="text-muted text-center py-6">—</div>
          )}
          {bookings?.map((b) => (
            <Link key={b.reference} href={`/booking/${b.reference}`} className="card p-4 flex items-center justify-between hover:border-brand transition">
              <div>
                <div className="font-bold">{b.reference}</div>
                <div className="text-sm text-muted">
                  {sportLabel(lang, b.sport)} • {prettyDate(b.date, lang)} • {formatSlot(b.startHour)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold">{formatINR(b.amount)}</div>
                <div className="text-xs text-muted">{b.status}</div>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
