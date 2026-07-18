"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { TopBar } from "@/components/TopBar";
import { useLang } from "@/components/LangProvider";
import { sportLabel } from "@/lib/i18n";
import { formatSlot, prettyDate } from "@/lib/time";
import { formatINR } from "@/lib/money";

type Booking = {
  reference: string;
  date: string;
  startHour: number;
  endHour: number;
  sport: string;
  status: string;
  paymentStatus: string;
  amount: number;
  amountPaid: number;
  customerName: string | null;
  customerPhone: string | null;
};

export default function BookingPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = use(params);
  const { lang, t } = useLang();
  const search = useSearchParams();
  const isNew = search.get("new") === "1";

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const res = await fetch(`/api/booking/${ref}`);
    if (res.ok) setBooking(await res.json());
    setLoading(false);
  }
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref]);

  async function cancel() {
    if (!booking?.customerPhone) return;
    if (!confirm("Cancel this booking?")) return;
    setCancelling(true);
    const res = await fetch(`/api/booking/${ref}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: booking.customerPhone }),
    });
    const data = await res.json();
    setCancelling(false);
    if (res.ok) {
      setMsg(`Cancelled. Refund: ${formatINR(data.refund)}`);
      load();
    } else {
      setMsg("Could not cancel (policy or timing).");
    }
  }

  function shareWhatsApp() {
    if (!booking) return;
    const text =
      `ValarHub booking ✅\n` +
      `Ref: ${booking.reference}\n` +
      `${prettyDate(booking.date, lang)} • ${formatSlot(booking.startHour)}\n` +
      `${sportLabel(lang, booking.sport)}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  }

  if (loading) return <Shell><div className="text-muted text-center py-10">{t("loading")}</div></Shell>;
  if (!booking) return <Shell><div className="text-muted text-center py-10">Not found.</div></Shell>;

  const balance = booking.amount - booking.amountPaid;

  return (
    <Shell>
      {isNew && booking.status === "CONFIRMED" && (
        <div className="text-center mb-6">
          <div className="text-5xl mb-2">🎉</div>
          <h1 className="text-2xl font-black text-brand">{t("booking_confirmed")}</h1>
        </div>
      )}

      <div className="card p-6">
        <div className="flex justify-between items-start">
          <div>
            <div className="text-xs text-muted">{t("booking_ref")}</div>
            <div className="text-2xl font-black tracking-wide">{booking.reference}</div>
          </div>
          <StatusChip status={booking.status} />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 text-sm">
          <Field label={t("sport")} value={sportLabel(lang, booking.sport)} />
          <Field label={t("date")} value={prettyDate(booking.date, lang)} />
          <Field label={t("time")} value={formatSlot(booking.startHour)} />
          <Field label={t("status")} value={booking.paymentStatus} />
          <Field label={t("amount")} value={formatINR(booking.amount)} />
          <Field label={t("paid")} value={formatINR(booking.amountPaid)} />
        </div>

        {balance > 0 && booking.status === "CONFIRMED" && (
          <div className="mt-4 chip bg-[var(--warning)] text-black">
            {t("balance_due")}: {formatINR(balance)}
          </div>
        )}

        {msg && <div className="mt-4 text-sm text-brand">{msg}</div>}

        <div className="mt-6 flex flex-wrap gap-2">
          <button className="btn btn-primary" onClick={shareWhatsApp}>
            🟢 {t("share_whatsapp")}
          </button>
          <a
            className="btn btn-ghost"
            href="https://maps.google.com/?q=Tirunelveli+box+turf"
            target="_blank"
            rel="noreferrer"
          >
            📍 {t("directions")}
          </a>
          {booking.status === "CONFIRMED" && (
            <button className="btn btn-ghost text-[var(--danger)]" onClick={cancel} disabled={cancelling}>
              {t("cancel")}
            </button>
          )}
        </div>
      </div>

      <div className="mt-6 text-center">
        <Link href="/book" className="text-brand hover:underline">
          {t("book_a_slot")} →
        </Link>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <TopBar />
      <main className="mx-auto max-w-xl px-4 pb-24 pt-8">{children}</main>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-muted text-xs">{label}</div>
      <div className="font-semibold">{value}</div>
    </div>
  );
}

function StatusChip({ status }: { status: string }) {
  const map: Record<string, string> = {
    CONFIRMED: "bg-[var(--brand-soft)] text-brand",
    CANCELLED: "bg-[var(--surface-2)] text-[var(--danger)]",
    COMPLETED: "bg-[var(--surface-2)] text-muted",
    NO_SHOW: "bg-[var(--surface-2)] text-[var(--danger)]",
    BLOCKED: "bg-[var(--surface-2)] text-muted",
  };
  return <span className={`chip ${map[status] ?? "bg-[var(--surface-2)]"}`}>{status}</span>;
}
