import { prisma } from "@/lib/prisma";
import { savePricingAction, deletePricingAction } from "@/app/admin-actions";
import { formatINR } from "@/lib/money";
import { formatHour } from "@/lib/time";

export const dynamic = "force-dynamic";

const PAY_MODES = [
  { v: "FULL", l: "Full payment" },
  { v: "ADVANCE_PERCENT", l: "Advance %" },
  { v: "ADVANCE_FIXED", l: "Advance fixed" },
  { v: "PAY_AT_VENUE", l: "Pay at venue" },
];

export default async function PricingPage() {
  const rules = await prisma.pricingRule.findMany({
    orderBy: [{ sport: "asc" }, { dayType: "asc" }, { startHour: "asc" }],
  });

  return (
    <div>
      <h1 className="text-2xl font-black mb-6">Pricing rules</h1>

      <div className="card overflow-x-auto mb-8">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted border-b border-[var(--border)]">
              <th className="p-3">Sport</th>
              <th className="p-3">Days</th>
              <th className="p-3">Hours</th>
              <th className="p-3">Price</th>
              <th className="p-3">Payment</th>
              <th className="p-3">Label</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {rules.map((r) => (
              <tr key={r.id} className="border-b border-[var(--border)]">
                <td className="p-3">{r.sport}</td>
                <td className="p-3">{r.dayType}</td>
                <td className="p-3">
                  {formatHour(r.startHour)}–{formatHour(r.endHour)}
                </td>
                <td className="p-3 font-semibold">{formatINR(r.price)}</td>
                <td className="p-3">
                  {r.paymentMode}
                  {r.advanceValue ? ` (${r.advanceValue})` : ""}
                </td>
                <td className="p-3 text-muted">{r.label ?? "—"}</td>
                <td className="p-3">
                  <form action={deletePricingAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <button className="text-[var(--danger)]">Delete</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card p-5 max-w-2xl">
        <h2 className="font-bold mb-4">Add / update rule</h2>
        <form action={savePricingAction} className="grid sm:grid-cols-2 gap-3">
          <label className="text-sm">
            Sport
            <select name="sport" className="input mt-1" defaultValue="FOOTBALL">
              <option value="FOOTBALL">Football</option>
              <option value="CRICKET">Cricket</option>
            </select>
          </label>
          <label className="text-sm">
            Days
            <select name="dayType" className="input mt-1" defaultValue="ALL">
              <option value="ALL">All days</option>
              <option value="WEEKDAY">Weekdays</option>
              <option value="WEEKEND">Weekends</option>
            </select>
          </label>
          <label className="text-sm">
            Start hour (0–23)
            <input name="startHour" type="number" min={0} max={23} className="input mt-1" defaultValue={6} />
          </label>
          <label className="text-sm">
            End hour (exclusive)
            <input name="endHour" type="number" min={1} max={24} className="input mt-1" defaultValue={17} />
          </label>
          <label className="text-sm">
            Price (₹)
            <input name="price" type="number" min={0} className="input mt-1" defaultValue={700} />
          </label>
          <label className="text-sm">
            Payment mode
            <select name="paymentMode" className="input mt-1" defaultValue="FULL">
              {PAY_MODES.map((m) => (
                <option key={m.v} value={m.v}>
                  {m.l}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Advance value (% or ₹)
            <input name="advanceValue" type="number" min={0} className="input mt-1" defaultValue={0} />
          </label>
          <label className="text-sm">
            Label
            <input name="label" className="input mt-1" placeholder="Peak / Off-peak" />
          </label>
          <label className="text-sm flex items-center gap-2 mt-2">
            <input type="checkbox" name="active" defaultChecked /> Active
          </label>
          <div className="sm:col-span-2">
            <button className="btn btn-primary" type="submit">
              Save rule
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
