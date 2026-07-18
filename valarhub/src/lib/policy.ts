import { istNow } from "./time";

// Cancellation policy (configurable defaults). Returns the refundable fraction
// of the amount already paid, based on hours remaining before the slot starts.
export const CANCELLATION_POLICY = {
  fullRefundBeforeHours: 24, // >24h before -> 100%
  partialRefundBeforeHours: 6, // 6-24h before -> 50%
  partialRefundFraction: 0.5,
  // <6h before or after start -> 0%
};

export function hoursUntilSlot(dateISO: string, startHour: number): number {
  const [y, m, d] = dateISO.split("-").map(Number);
  // Slot start in IST.
  const slotStart = new Date(Date.UTC(y, m - 1, d, startHour - 5, -30));
  const now = istNow();
  const nowUtc = new Date(now.getTime() - (330 + now.getTimezoneOffset()) * 60000);
  return (slotStart.getTime() - nowUtc.getTime()) / 3_600_000;
}

export function refundFor(amountPaid: number, dateISO: string, startHour: number): number {
  const hrs = hoursUntilSlot(dateISO, startHour);
  if (hrs >= CANCELLATION_POLICY.fullRefundBeforeHours) return amountPaid;
  if (hrs >= CANCELLATION_POLICY.partialRefundBeforeHours) {
    return Math.round(amountPaid * CANCELLATION_POLICY.partialRefundFraction);
  }
  return 0;
}

export function canCustomerCancel(dateISO: string, startHour: number): boolean {
  return hoursUntilSlot(dateISO, startHour) > 0;
}
