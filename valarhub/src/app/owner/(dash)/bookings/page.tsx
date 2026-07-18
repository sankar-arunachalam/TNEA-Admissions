import { prisma } from "@/lib/prisma";
import { cancelBookingAction } from "@/app/admin-actions";
import { formatSlot, prettyDate } from "@/lib/time";
import { formatINR } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function BookingsPage() {
  const bookings = await prisma.booking.findMany({
    include: { customer: true },
    orderBy: [{ date: "desc" }, { startHour: "desc" }],
    take: 100,
  });

  return (
    <div>
      <h1 className="text-2xl font-black mb-6">Bookings</h1>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted border-b border-[var(--border)]">
              <th className="p-3">Ref</th>
              <th className="p-3">When</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Sport</th>
              <th className="p-3">Paid</th>
              <th className="p-3">Status</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b.id} className="border-b border-[var(--border)]">
                <td className="p-3 font-mono">{b.reference}</td>
                <td className="p-3">
                  {prettyDate(b.date)} · {formatSlot(b.startHour)}
                </td>
                <td className="p-3">
                  {b.customer?.name ?? (b.status === "BLOCKED" ? "🔒 Block" : "—")}
                  <div className="text-xs text-muted">{b.customer?.phone ?? ""}</div>
                </td>
                <td className="p-3">{b.sport ?? "—"}</td>
                <td className="p-3">
                  {formatINR(b.amountPaid)}
                  <span className="text-muted">/{formatINR(b.amount)}</span>
                </td>
                <td className="p-3">
                  <span className="chip bg-[var(--surface-2)]">{b.status}</span>
                </td>
                <td className="p-3">
                  {b.status === "CONFIRMED" || b.status === "BLOCKED" ? (
                    <details>
                      <summary className="cursor-pointer text-[var(--danger)]">Cancel</summary>
                      <form action={cancelBookingAction} className="mt-2 flex gap-2 items-center">
                        <input type="hidden" name="id" value={b.id} />
                        <input type="hidden" name="path" value="/owner/bookings" />
                        <input
                          name="refund"
                          defaultValue={b.amountPaid}
                          inputMode="numeric"
                          className="input w-24"
                          placeholder="Refund"
                        />
                        <button className="btn btn-ghost text-[var(--danger)] py-1.5">Confirm</button>
                      </form>
                    </details>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {bookings.length === 0 && <p className="p-6 text-muted text-sm">No bookings yet.</p>}
      </div>
    </div>
  );
}
