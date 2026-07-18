import { prisma } from "./prisma";
import { VENUE } from "./config";
import { resolvePrice } from "./pricing";
import { currentISTHour, todayISO } from "./time";
import type { Sport } from "@prisma/client";

export type SlotStatus = "available" | "booked" | "blocked" | "held" | "past";

export type SlotView = {
  hour: number;
  status: SlotStatus;
  price: number;
  paymentMode: string;
  advanceAmount: number;
  label: string | null;
  bookedSport?: string | null;
};

// Compute the availability board for a ground on a date.
// The ground is shared: ANY active booking (any sport) blocks the slot.
export async function getAvailability(
  groundId: string,
  dateISO: string,
  sport: Sport,
): Promise<SlotView[]> {
  const now = new Date();

  const [bookings, holds] = await Promise.all([
    prisma.booking.findMany({
      where: {
        groundId,
        date: dateISO,
        status: { in: ["CONFIRMED", "COMPLETED", "NO_SHOW", "BLOCKED"] },
      },
      select: { startHour: true, sport: true, status: true },
    }),
    prisma.slotHold.findMany({
      where: { groundId, date: dateISO, expiresAt: { gt: now } },
      select: { startHour: true },
    }),
  ]);

  const bookedMap = new Map<number, { sport: string | null; blocked: boolean }>();
  for (const b of bookings) {
    bookedMap.set(b.startHour, { sport: b.sport, blocked: b.status === "BLOCKED" });
  }
  const heldSet = new Set(holds.map((h) => h.startHour));

  const isToday = dateISO === todayISO();
  const nowHour = currentISTHour();

  const slots: SlotView[] = [];
  for (let hour = VENUE.openHour; hour < VENUE.closeHour; hour++) {
    const priced = await resolvePrice(sport, dateISO, hour);
    let status: SlotStatus = "available";
    let bookedSport: string | null | undefined;

    if (bookedMap.has(hour)) {
      const info = bookedMap.get(hour)!;
      status = info.blocked ? "blocked" : "booked";
      bookedSport = info.sport;
    } else if (heldSet.has(hour)) {
      status = "held";
    } else if (isToday && hour <= nowHour) {
      status = "past";
    }

    slots.push({
      hour,
      status,
      price: priced.price,
      paymentMode: priced.paymentMode,
      advanceAmount: priced.advanceAmount,
      label: priced.label,
      bookedSport,
    });
  }
  return slots;
}

// Cheap best-effort cleanup of expired holds; safe to call before availability reads.
export async function purgeExpiredHolds(): Promise<void> {
  await prisma.slotHold.deleteMany({ where: { expiresAt: { lte: new Date() } } });
}
