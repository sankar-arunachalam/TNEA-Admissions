import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAvailability } from "@/lib/availability";
import { getGround } from "@/lib/venue";
import {
  ownerBookingAction,
  checkInAction,
  collectBalanceAction,
  statusAction,
  logoutAction,
} from "@/app/admin-actions";
import { formatSlot, prettyDate, todayISO } from "@/lib/time";
import { formatINR } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function StaffPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; e?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/owner/login?next=/staff");

  const sp = await searchParams;
  const date = sp.date ?? todayISO();
  const ground = await getGround();

  const bookings = await prisma.booking.findMany({
    where: { date, status: { in: ["CONFIRMED", "COMPLETED", "NO_SHOW", "BLOCKED"] } },
    include: { customer: true },
    orderBy: { startHour: "asc" },
  });
  const slots = await getAvailability(ground.id, date, "FOOTBALL");
  const openSlots = slots.filter((s) => s.status === "available");

  return (
    <div>
      <header className="border-b border-[var(--border)] bg-[rgba(11,17,32,0.8)] backdrop-blur sticky top-0 z-30">
        <div className="mx-auto max-w-3xl px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid place-items-center w-7 h-7 rounded-lg bg-brand text-[#05230f] font-black text-sm">
              V
            </span>
            <span className="font-bold">Staff · {prettyDate(date)}</span>
          </div>
          <div className="flex items-center gap-3">
            {session.role === "OWNER" && (
              <Link href="/owner" className="text-sm text-muted hover:text-foreground">
                Owner
              </Link>
            )}
            <form action={logoutAction}>
              <button className="text-sm text-muted hover:text-[var(--danger)]">Logout</button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        {sp.e === "slot" && (
          <div className="card border-[var(--danger)] text-[var(--danger)] p-3 mb-4 text-sm">
            That slot is already taken.
          </div>
        )}

        {/* Quick walk-in */}
        <details className="card p-4 mb-6">
          <summary className="cursor-pointer font-semibold text-brand">+ Walk-in booking</summary>
          <form action={ownerBookingAction} className="mt-3 grid sm:grid-cols-2 gap-2">
            <input type="hidden" name="date" value={date} />
            <input type="hidden" name="kind" value="booking" />
            <input type="hidden" name="path" value="/staff" />
            <select name="hour" className="input" required defaultValue="">
              <option value="" disabled>
                Slot
              </option>
              {openSlots.map((s) => (
                <option key={s.hour} value={s.hour}>
                  {formatSlot(s.hour)} · {formatINR(s.price)}
                </option>
              ))}
            </select>
            <select name="sport" className="input" defaultValue="FOOTBALL">
              <option value="FOOTBALL">Football</option>
              <option value="CRICKET">Cricket</option>
            </select>
            <input name="name" placeholder="Name" className="input" />
            <input name="phone" placeholder="Mobile" inputMode="numeric" className="input" />
            <input name="amount" placeholder="Amount" inputMode="numeric" className="input" />
            <input name="amountPaid" placeholder="Paid now" inputMode="numeric" className="input" />
            <select name="method" className="input" defaultValue="CASH">
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
            </select>
            <button className="btn btn-primary sm:col-span-2" type="submit">
              Save walk-in
            </button>
          </form>
        </details>

        <h2 className="font-bold mb-3">Today&apos;s bookings</h2>
        {bookings.length === 0 ? (
          <p className="text-muted text-sm">No bookings for this day.</p>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => {
              const balance = b.amount - b.amountPaid;
              return (
                <div key={b.id} className="card p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold">{formatSlot(b.startHour)}</div>
                      <div className="text-sm text-muted">
                        {b.status === "BLOCKED"
                          ? "🔒 Blocked"
                          : `${b.sport} • ${b.customer?.name ?? "—"} • ${b.customer?.phone ?? ""}`}
                      </div>
                    </div>
                    <div className="text-right">
                      {b.checkedInAt && <span className="chip bg-[var(--brand-soft)] text-brand">Checked in</span>}
                      <div className="text-xs text-muted mt-1">{b.status}</div>
                    </div>
                  </div>

                  {b.status === "CONFIRMED" && (
                    <div className="mt-3 flex flex-wrap gap-2 items-center">
                      {!b.checkedInAt && (
                        <form action={checkInAction}>
                          <input type="hidden" name="id" value={b.id} />
                          <input type="hidden" name="path" value="/staff" />
                          <button className="btn btn-ghost py-1.5">✓ Check in</button>
                        </form>
                      )}
                      {balance > 0 && (
                        <form action={collectBalanceAction} className="flex gap-1 items-center">
                          <input type="hidden" name="id" value={b.id} />
                          <input type="hidden" name="path" value="/staff" />
                          <input
                            name="amount"
                            defaultValue={balance}
                            inputMode="numeric"
                            className="input w-20 py-1.5"
                          />
                          <select name="method" className="input py-1.5" defaultValue="CASH">
                            <option value="CASH">Cash</option>
                            <option value="UPI">UPI</option>
                          </select>
                          <button className="btn btn-ghost py-1.5">Collect {formatINR(balance)}</button>
                        </form>
                      )}
                      <form action={statusAction}>
                        <input type="hidden" name="id" value={b.id} />
                        <input type="hidden" name="status" value="COMPLETED" />
                        <input type="hidden" name="path" value="/staff" />
                        <button className="btn btn-ghost py-1.5">Complete</button>
                      </form>
                      <form action={statusAction}>
                        <input type="hidden" name="id" value={b.id} />
                        <input type="hidden" name="status" value="NO_SHOW" />
                        <input type="hidden" name="path" value="/staff" />
                        <button className="btn btn-ghost py-1.5 text-[var(--danger)]">No-show</button>
                      </form>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
