import { prisma } from "./prisma";
import { VENUE } from "./config";
import { todayISO } from "./time";

const SLOTS_PER_DAY = VENUE.closeHour - VENUE.openHour;

export async function dashboardStats() {
  const today = todayISO();

  const todays = await prisma.booking.findMany({
    where: { date: today, status: { in: ["CONFIRMED", "COMPLETED", "NO_SHOW", "BLOCKED"] } },
    include: { customer: true },
    orderBy: { startHour: "asc" },
  });

  const bookableToday = todays.filter((b) => b.status !== "BLOCKED");
  const revenueToday = bookableToday.reduce((sum, b) => sum + b.amountPaid, 0);
  const pendingBalance = bookableToday.reduce(
    (sum, b) => sum + Math.max(0, b.amount - b.amountPaid),
    0,
  );
  const occupancy = Math.round((todays.length / SLOTS_PER_DAY) * 100);

  return {
    today,
    todaysBookings: todays,
    countToday: bookableToday.length,
    revenueToday,
    pendingBalance,
    occupancy,
  };
}

export async function rangeReport(days = 14) {
  const rows: {
    date: string;
    bookings: number;
    revenue: number;
    occupancy: number;
  }[] = [];

  const bookings = await prisma.booking.findMany({
    where: { status: { in: ["CONFIRMED", "COMPLETED", "NO_SHOW"] } },
    select: { date: true, amountPaid: true },
  });

  const byDate = new Map<string, { bookings: number; revenue: number }>();
  for (const b of bookings) {
    const cur = byDate.get(b.date) ?? { bookings: 0, revenue: 0 };
    cur.bookings += 1;
    cur.revenue += b.amountPaid;
    byDate.set(b.date, cur);
  }

  const today = todayISO();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const data = byDate.get(iso) ?? { bookings: 0, revenue: 0 };
    rows.push({
      date: iso,
      bookings: data.bookings,
      revenue: data.revenue,
      occupancy: Math.round((data.bookings / SLOTS_PER_DAY) * 100),
    });
  }

  const totalRevenue = rows.reduce((s, r) => s + r.revenue, 0);
  const totalBookings = rows.reduce((s, r) => s + r.bookings, 0);

  // Peak hour analysis
  const hourCounts = new Map<number, number>();
  const allByHour = await prisma.booking.findMany({
    where: { status: { in: ["CONFIRMED", "COMPLETED", "NO_SHOW"] } },
    select: { startHour: true },
  });
  for (const b of allByHour) {
    hourCounts.set(b.startHour, (hourCounts.get(b.startHour) ?? 0) + 1);
  }
  const peakHours = [...hourCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([hour, count]) => ({ hour, count }));

  return { rows, totalRevenue, totalBookings, peakHours };
}
