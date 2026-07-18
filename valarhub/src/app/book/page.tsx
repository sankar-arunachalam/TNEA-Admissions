"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { TopBar } from "@/components/TopBar";
import { useLang } from "@/components/LangProvider";
import { sportLabel } from "@/lib/i18n";
import { formatSlot, prettyDate, todayISO, addDaysISO } from "@/lib/time";
import { formatINR } from "@/lib/money";

type Slot = {
  hour: number;
  status: "available" | "booked" | "blocked" | "held" | "past";
  price: number;
  paymentMode: string;
  advanceAmount: number;
  label: string | null;
};

type Step = "select" | "details" | "pay" | "done";

function BookInner() {
  const { lang, t } = useLang();
  const router = useRouter();
  const params = useSearchParams();

  const [sport, setSport] = useState<"CRICKET" | "FOOTBALL">(
    params.get("sport") === "CRICKET" ? "CRICKET" : "FOOTBALL",
  );
  const [date, setDate] = useState(todayISO());
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<Step>("select");
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<Slot | null>(null);
  const [holdToken, setHoldToken] = useState<string | null>(null);
  const [holdExpiry, setHoldExpiry] = useState<number>(0);
  const [remaining, setRemaining] = useState<number>(0);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);

  const [payChoice, setPayChoice] = useState<"full" | "advance" | "venue">("full");
  const [processing, setProcessing] = useState(false);

  const days = Array.from({ length: 7 }, (_, i) => addDaysISO(todayISO(), i));

  const loadSlots = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/availability?date=${date}&sport=${sport}`);
      const data = await res.json();
      setSlots(data.slots ?? []);
    } catch {
      setError("network");
    } finally {
      setLoading(false);
    }
  }, [date, sport]);

  useEffect(() => {
    // Data fetch on mount / when sport/date change.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (step === "select") loadSlots();
  }, [loadSlots, step]);

  // Hold countdown
  useEffect(() => {
    if (!holdExpiry) return;
    const id = setInterval(() => {
      const left = Math.max(0, Math.round((holdExpiry - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) {
        clearInterval(id);
        setError(t("hold_expired"));
        resetToSelect();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [holdExpiry]); // eslint-disable-line react-hooks/exhaustive-deps

  function resetToSelect() {
    setStep("select");
    setSelected(null);
    setHoldToken(null);
    setHoldExpiry(0);
    setVerified(false);
    setOtpSent(false);
    setOtp("");
    setDevCode(null);
    loadSlots();
  }

  async function pickSlot(slot: Slot) {
    if (slot.status !== "available") return;
    setError(null);
    const res = await fetch("/api/hold", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, hour: slot.hour }),
    });
    if (res.status === 409) {
      setError(t("slot_taken"));
      loadSlots();
      return;
    }
    if (!res.ok) {
      setError("network");
      return;
    }
    const data = await res.json();
    setSelected(slot);
    setHoldToken(data.token);
    setHoldExpiry(new Date(data.expiresAt).getTime());
    // Default payment choice based on the slot's rule.
    setPayChoice(slot.paymentMode === "PAY_AT_VENUE" ? "venue" : "full");
    setStep("details");
  }

  async function sendOtp() {
    setError(null);
    const res = await fetch("/api/otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "send", phone }),
    });
    const data = await res.json();
    if (data.error) {
      setError(t("invalid_otp"));
      return;
    }
    setOtpSent(true);
    setDevCode(data.devCode ?? null);
  }

  async function verifyOtp() {
    setError(null);
    const res = await fetch("/api/otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify", phone, code: otp }),
    });
    const data = await res.json();
    if (data.ok) setVerified(true);
    else setError(t("invalid_otp"));
  }

  function payableNow(): number {
    if (!selected) return 0;
    if (payChoice === "full") return selected.price;
    if (payChoice === "advance") return selected.advanceAmount;
    return 0;
  }

  async function completeBooking() {
    if (!selected || !holdToken) return;
    setProcessing(true);
    setError(null);
    try {
      const checkoutRes = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, hour: selected.hour, sport, payChoice, phone, name }),
      });
      if (!checkoutRes.ok) {
        setError("payment");
        setProcessing(false);
        return;
      }
      const checkout = await checkoutRes.json();

      let paymentFields: Record<string, string> = {};
      if (checkout.paidNow > 0 && checkout.order) {
        // Simulate the payment provider completing the charge (mock gateway).
        const payRes = await fetch("/api/payments/mock-pay", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: checkout.order.orderId }),
        });
        if (!payRes.ok) {
          setError("payment");
          setProcessing(false);
          return;
        }
        const pay = await payRes.json();
        paymentFields = {
          orderId: checkout.order.orderId,
          paymentId: pay.paymentId,
          signature: pay.signature,
        };
      }

      const confirmRes = await fetch("/api/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: holdToken,
          date,
          hour: selected.hour,
          sport,
          name,
          phone,
          payChoice,
          ...paymentFields,
        }),
      });
      const confirm = await confirmRes.json();
      if (!confirmRes.ok) {
        if (confirm.error === "HOLD_EXPIRED") setError(t("hold_expired"));
        else if (confirm.error === "SLOT_UNAVAILABLE") setError(t("slot_taken"));
        else setError("payment");
        setProcessing(false);
        return;
      }
      router.push(`/booking/${confirm.reference}?new=1`);
    } catch {
      setError("network");
      setProcessing(false);
    }
  }

  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");

  return (
    <div>
      <TopBar />
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-6">
        {error && (
          <div className="card border-[var(--danger)] text-[var(--danger)] p-3 mb-4 text-sm">
            {error === "network"
              ? "Network error. Please retry."
              : error === "payment"
                ? "Payment could not be completed. Please try again."
                : error}
          </div>
        )}

        {step === "select" && (
          <>
            {/* Sport toggle */}
            <div className="flex gap-2 mb-5">
              {(["FOOTBALL", "CRICKET"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSport(s)}
                  className={`btn flex-1 ${sport === s ? "btn-primary" : "btn-ghost"}`}
                >
                  {s === "FOOTBALL" ? "⚽" : "🏏"} {sportLabel(lang, s)}
                </button>
              ))}
            </div>

            {/* Date strip */}
            <div className="mb-2 text-sm text-muted">{t("choose_date")}</div>
            <div className="flex gap-2 overflow-x-auto pb-2 mb-5">
              {days.map((d) => (
                <button
                  key={d}
                  onClick={() => setDate(d)}
                  className={`shrink-0 px-4 py-2 rounded-xl border text-sm ${
                    date === d
                      ? "bg-brand text-[#05230f] font-semibold border-transparent"
                      : "btn-ghost"
                  }`}
                >
                  {prettyDate(d, lang)}
                </button>
              ))}
            </div>

            {/* Slots */}
            <div className="mb-2 text-sm text-muted">{t("available_slots")}</div>
            {loading ? (
              <div className="text-muted py-10 text-center">{t("loading")}</div>
            ) : slots.length === 0 ? (
              <div className="text-muted py-10 text-center">{t("no_slots")}</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {slots.map((s) => {
                  const disabled = s.status !== "available";
                  return (
                    <button
                      key={s.hour}
                      disabled={disabled}
                      onClick={() => pickSlot(s)}
                      className={`card p-3 text-left transition ${
                        disabled
                          ? "opacity-45 cursor-not-allowed"
                          : "hover:border-brand"
                      }`}
                    >
                      <div className="font-semibold text-sm">{formatSlot(s.hour)}</div>
                      <div className="mt-1 text-brand font-bold">{formatINR(s.price)}</div>
                      <div className="text-[11px] text-muted">
                        {s.status === "available"
                          ? s.label ?? t("available")
                          : s.status === "booked"
                            ? t("booked")
                            : s.status === "blocked"
                              ? t("blocked")
                              : s.status === "held"
                                ? t("held")
                                : "—"}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
            <div className="mt-5 flex flex-wrap gap-3 text-xs text-muted">
              <span className="chip bg-[var(--brand-soft)] text-brand">{t("available")}</span>
              <span className="chip bg-[var(--surface-2)]">{t("booked")}</span>
              <span className="chip bg-[var(--surface-2)]">{t("held")}</span>
              <span className="chip bg-[var(--surface-2)]">{t("blocked")}</span>
            </div>
          </>
        )}

        {step !== "select" && selected && (
          <div className="mb-5 card p-4 flex items-center justify-between">
            <div>
              <div className="font-bold">{sportLabel(lang, sport)}</div>
              <div className="text-sm text-muted">
                {prettyDate(date, lang)} • {formatSlot(selected.hour)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-muted">{t("held")}</div>
              <div className="font-mono text-brand">
                {mm}:{ss}
              </div>
            </div>
          </div>
        )}

        {step === "details" && selected && (
          <div className="card p-5 space-y-4">
            <h2 className="font-bold text-lg">{t("your_details")}</h2>
            <div>
              <label className="text-sm text-muted">{t("name")}</label>
              <input className="input mt-1" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="text-sm text-muted">{t("phone")}</label>
              <div className="flex gap-2 mt-1">
                <input
                  className="input"
                  inputMode="numeric"
                  placeholder="10-digit mobile"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={verified}
                />
                {!verified && (
                  <button className="btn btn-ghost whitespace-nowrap" onClick={sendOtp} disabled={phone.replace(/\D/g, "").length < 10}>
                    {t("send_otp")}
                  </button>
                )}
              </div>
            </div>

            {otpSent && !verified && (
              <div>
                <label className="text-sm text-muted">{t("enter_otp")}</label>
                {devCode && (
                  <div className="text-xs text-brand mb-1">
                    {t("otp_sent")}: <b>{devCode}</b>
                  </div>
                )}
                <div className="flex gap-2 mt-1">
                  <input className="input" inputMode="numeric" value={otp} onChange={(e) => setOtp(e.target.value)} />
                  <button className="btn btn-primary" onClick={verifyOtp}>
                    {t("verify")}
                  </button>
                </div>
              </div>
            )}

            {verified && <div className="chip bg-[var(--brand-soft)] text-brand">✓ {t("verified")}</div>}

            <div className="flex gap-2 pt-2">
              <button className="btn btn-ghost" onClick={resetToSelect}>
                {t("back")}
              </button>
              <button
                className="btn btn-primary flex-1"
                disabled={!verified || !name}
                onClick={() => setStep("pay")}
              >
                {t("continue")} →
              </button>
            </div>
          </div>
        )}

        {step === "pay" && selected && (
          <div className="card p-5 space-y-4">
            <h2 className="font-bold text-lg">{t("payment")}</h2>

            <div className="space-y-2">
              <PayOption
                active={payChoice === "full"}
                show={selected.paymentMode !== "PAY_AT_VENUE"}
                label={t("pay_full")}
                amount={formatINR(selected.price)}
                onClick={() => setPayChoice("full")}
              />
              <PayOption
                active={payChoice === "advance"}
                show={selected.paymentMode === "ADVANCE_PERCENT" || selected.paymentMode === "ADVANCE_FIXED"}
                label={t("pay_advance")}
                amount={`${formatINR(selected.advanceAmount)} · ${t("balance_due")} ${formatINR(selected.price - selected.advanceAmount)}`}
                onClick={() => setPayChoice("advance")}
              />
              <PayOption
                active={payChoice === "venue"}
                show={selected.paymentMode === "PAY_AT_VENUE"}
                label={t("pay_at_venue")}
                amount={formatINR(selected.price)}
                onClick={() => setPayChoice("venue")}
              />
            </div>

            <div className="flex justify-between border-t border-[var(--border)] pt-3">
              <span className="text-muted">{t("pay_now")}</span>
              <span className="font-bold text-brand text-lg">{formatINR(payableNow())}</span>
            </div>

            <div className="flex gap-2">
              <button className="btn btn-ghost" onClick={() => setStep("details")}>
                {t("back")}
              </button>
              <button className="btn btn-primary flex-1" disabled={processing} onClick={completeBooking}>
                {processing ? t("loading") : payableNow() > 0 ? `${t("pay_now")} ${formatINR(payableNow())}` : t("confirm_booking")}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function PayOption({
  active,
  show,
  label,
  amount,
  onClick,
}: {
  active: boolean;
  show: boolean;
  label: string;
  amount: string;
  onClick: () => void;
}) {
  if (!show) return null;
  return (
    <button
      onClick={onClick}
      className={`w-full text-left card p-3 flex items-center justify-between transition ${
        active ? "border-brand" : ""
      }`}
    >
      <div>
        <div className="font-semibold">{label}</div>
        <div className="text-xs text-muted">{amount}</div>
      </div>
      <span
        className={`w-4 h-4 rounded-full border-2 ${
          active ? "border-brand bg-brand" : "border-[var(--muted)]"
        }`}
      />
    </button>
  );
}

export default function BookPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-muted">Loading…</div>}>
      <BookInner />
    </Suspense>
  );
}
