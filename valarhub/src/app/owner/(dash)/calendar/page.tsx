import Link from "next/link";
import { getAvailability } from "@/lib/availability";
import { getGround } from "@/lib/venue";
import { ownerBookingAction } from "@/app/admin-actions";
import { formatSlot, prettyDate, todayISO, addDaysISO } from "@/lib/time";
import { formatINR } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; e?: string }>;
}) {
  const sp = await searchParams;
  const date = sp.date ?? todayISO();
  const ground = await getGround();
  // Football availability is used for the status board; price shown as reference.
  const slots = await getAvailability(ground.id, date, "FOOTBALL");

  return (
    <div>
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <h1 className="text-2xl font-black">Calendar</h1>
        <div className="flex items-center gap-2">
          <Link href={`/owner/calendar?date=${addDaysISO(date, -1)}`} className="btn btn-ghost">
            ←
          </Link>
          <span className="font-semibold px-2">{prettyDate(date)}</span>
          <Link href={`/owner/calendar?date=${addDaysISO(date, 1)}`} className="btn btn-ghost">
            →
          </Link>
        </div>
      </div>

      {sp.e === "slot" && (
        <div className="card border-[var(--danger)] text-[var(--danger)] p-3 mb-4 text-sm">
          That slot is already taken.
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {slots.map((s) => {
          const open = s.status === "available";
          return (
            <div key={s.hour} className="card p-4">
              <div className="flex items-center justify-between">
                <div className="font-semibold">{formatSlot(s.hour)}</div>
                <span
                  className={`chip ${
                    open
                      ? "bg-[var(--brand-soft)] text-brand"
                      : s.status === "blocked"
                        ? "bg-[var(--surface-2)] text-[var(--warning)]"
                        : "bg-[var(--surface-2)] text-muted"
                  }`}
                >
                  {s.status}
                </span>
              </div>
              <div className="text-xs text-muted mt-1">Ref price {formatINR(s.price)}</div>

              {open && (
                <details className="mt-3">
                  <summary className="cursor-pointer text-brand text-sm font-semibold">
                    + Add booking / block
                  </summary>
                  <form action={ownerBookingAction} className="mt-3 space-y-2">
                    <input type="hidden" name="date" value={date} />
                    <input type="hidden" name="hour" value={s.hour} />
                    <input type="hidden" name="path" value="/owner/calendar" />
                    <div className="grid grid-cols-2 gap-2">
                      <select name="kind" className="input" defaultValue="booking">
                        <option value="booking">Booking</option>
                        <option value="block">Block (maintenance)</option>
                      </select>
                      <select name="sport" className="input" defaultValue="FOOTBALL">
                        <option value="FOOTBALL">Football</option>
                        <option value="CRICKET">Cricket</option>
                      </select>
                    </div>
                    <input name="name" placeholder="Customer name" className="input" />
                    <input name="phone" placeholder="Mobile" inputMode="numeric" className="input" />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        name="amount"
                        placeholder="Amount"
                        inputMode="numeric"
                        defaultValue={s.price}
                        className="input"
                      />
                      <input
                        name="amountPaid"
                        placeholder="Paid now"
                        inputMode="numeric"
                        defaultValue={0}
                        className="input"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <select name="method" className="input" defaultValue="CASH">
                        <option value="CASH">Cash</option>
                        <option value="UPI">UPI</option>
                      </select>
                      <select name="source" className="input" defaultValue="WALK_IN">
                        <option value="WALK_IN">Walk-in</option>
                        <option value="PHONE">Phone</option>
                      </select>
                    </div>
                    <input name="notes" placeholder="Notes (optional)" className="input" />
                    <button className="btn btn-primary w-full" type="submit">
                      Save
                    </button>
                  </form>
                </details>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
