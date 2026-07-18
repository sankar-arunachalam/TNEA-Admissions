import Link from "next/link";
import { dashboardStats } from "@/lib/stats";
import { formatINR } from "@/lib/money";
import { formatSlot, prettyDate } from "@/lib/time";
import { VENUE } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const s = await dashboardStats();

  const stats = [
    { label: "Bookings today", value: String(s.countToday), sub: `${s.occupancy}% occupancy` },
    { label: "Collected today", value: formatINR(s.revenueToday), sub: "" },
    { label: "Balance due", value: formatINR(s.pendingBalance), sub: "at venue" },
    { label: "Open hours", value: `${VENUE.openHour}:00–${VENUE.closeHour}:00`, sub: "daily" },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-black">Dashboard</h1>
          <p className="text-muted text-sm">{prettyDate(s.today)}</p>
        </div>
        <Link href="/owner/calendar" className="btn btn-primary">
          + New booking
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((st) => (
          <div key={st.label} className="card p-4">
            <div className="text-muted text-xs">{st.label}</div>
            <div className="text-2xl font-black mt-1">{st.value}</div>
            {st.sub && <div className="text-xs text-muted mt-1">{st.sub}</div>}
          </div>
        ))}
      </div>

      <div className="card p-5">
        <h2 className="font-bold mb-4">Today&apos;s schedule</h2>
        {s.todaysBookings.length === 0 ? (
          <p className="text-muted text-sm">No bookings yet today.</p>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {s.todaysBookings.map((b) => (
              <div key={b.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-semibold">{formatSlot(b.startHour)}</div>
                  <div className="text-sm text-muted">
                    {b.status === "BLOCKED"
                      ? "🔒 Blocked"
                      : `${b.sport} • ${b.customer?.name ?? "—"} • ${b.customer?.phone ?? ""}`}
                  </div>
                </div>
                <div className="text-right">
                  {b.status !== "BLOCKED" && (
                    <div className="text-sm font-semibold">
                      {formatINR(b.amountPaid)} / {formatINR(b.amount)}
                    </div>
                  )}
                  <span className="text-xs text-muted">{b.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
