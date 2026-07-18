import { rangeReport } from "@/lib/stats";
import { formatINR } from "@/lib/money";
import { formatHour, prettyDate } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const r = await rangeReport(14);
  const maxRevenue = Math.max(1, ...r.rows.map((x) => x.revenue));

  return (
    <div>
      <h1 className="text-2xl font-black mb-6">Reports</h1>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <div className="card p-4">
          <div className="text-muted text-xs">Revenue (14 days)</div>
          <div className="text-2xl font-black mt-1">{formatINR(r.totalRevenue)}</div>
        </div>
        <div className="card p-4">
          <div className="text-muted text-xs">Bookings (14 days)</div>
          <div className="text-2xl font-black mt-1">{r.totalBookings}</div>
        </div>
        <div className="card p-4">
          <div className="text-muted text-xs">Peak hours</div>
          <div className="text-sm font-semibold mt-2">
            {r.peakHours.length === 0
              ? "—"
              : r.peakHours.map((p) => `${formatHour(p.hour)} (${p.count})`).join(", ")}
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-bold mb-4">Daily revenue & occupancy</h2>
        <div className="space-y-2">
          {r.rows.map((row) => (
            <div key={row.date} className="flex items-center gap-3 text-sm">
              <div className="w-24 text-muted shrink-0">{prettyDate(row.date)}</div>
              <div className="flex-1 bg-[var(--surface-2)] rounded-lg h-6 overflow-hidden">
                <div
                  className="h-full bg-brand rounded-lg"
                  style={{ width: `${(row.revenue / maxRevenue) * 100}%` }}
                />
              </div>
              <div className="w-20 text-right font-semibold shrink-0">{formatINR(row.revenue)}</div>
              <div className="w-14 text-right text-muted shrink-0">{row.occupancy}%</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
