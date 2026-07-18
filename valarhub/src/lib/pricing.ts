import { prisma } from "./prisma";
import { isWeekend } from "./time";
import type { PaymentMode, Sport, DayType } from "@prisma/client";

export type ResolvedPrice = {
  price: number;
  paymentMode: PaymentMode;
  advanceValue: number;
  advanceAmount: number; // amount payable now for ADVANCE_* modes
  label: string | null;
};

function dayTypeMatches(rule: DayType, weekend: boolean): boolean {
  if (rule === "ALL") return true;
  if (rule === "WEEKEND") return weekend;
  return !weekend; // WEEKDAY
}

// Resolve the applicable price for a (sport, date, hour). The most specific
// active rule wins: WEEKEND/WEEKDAY over ALL, then narrowest hour window.
export async function resolvePrice(
  sport: Sport,
  dateISO: string,
  hour: number,
): Promise<ResolvedPrice> {
  const weekend = isWeekend(dateISO);
  const rules = await prisma.pricingRule.findMany({
    where: { sport, active: true },
  });

  const candidates = rules.filter(
    (r) => dayTypeMatches(r.dayType, weekend) && hour >= r.startHour && hour < r.endHour,
  );

  candidates.sort((a, b) => {
    // Prefer specific day types over ALL.
    const spec = (d: DayType) => (d === "ALL" ? 0 : 1);
    if (spec(b.dayType) !== spec(a.dayType)) return spec(b.dayType) - spec(a.dayType);
    // Prefer the narrower hour window.
    return a.endHour - a.startHour - (b.endHour - b.startHour);
  });

  const rule = candidates[0];
  if (!rule) {
    return { price: 0, paymentMode: "PAY_AT_VENUE", advanceValue: 0, advanceAmount: 0, label: null };
  }

  return {
    price: rule.price,
    paymentMode: rule.paymentMode,
    advanceValue: rule.advanceValue,
    advanceAmount: computeAdvance(rule.price, rule.paymentMode, rule.advanceValue),
    label: rule.label,
  };
}

export type PayChoice = "full" | "advance" | "venue";

export type PayResolution = {
  valid: boolean;
  price: number;
  paidNow: number;
  paymentMode: PaymentMode;
};

// Validate a customer's payment choice against the slot's pricing rule and
// return the amount payable now. Never trust a client-supplied amount.
export async function resolvePayChoice(
  sport: Sport,
  dateISO: string,
  hour: number,
  choice: PayChoice,
): Promise<PayResolution> {
  const priced = await resolvePrice(sport, dateISO, hour);
  const { price, paymentMode, advanceAmount } = priced;

  const isAdvanceRule = paymentMode === "ADVANCE_PERCENT" || paymentMode === "ADVANCE_FIXED";

  if (choice === "full") {
    // Full payment is always allowed unless the slot is venue-only.
    const ok = paymentMode !== "PAY_AT_VENUE";
    return { valid: ok, price, paidNow: price, paymentMode: "FULL" };
  }
  if (choice === "advance") {
    // Advance is only offered when the rule allows it; pays the advance now.
    return { valid: isAdvanceRule, price, paidNow: advanceAmount, paymentMode };
  }
  // venue: only when the slot is explicitly pay-at-venue.
  return {
    valid: paymentMode === "PAY_AT_VENUE",
    price,
    paidNow: 0,
    paymentMode: "PAY_AT_VENUE",
  };
}

export function computeAdvance(
  price: number,
  mode: PaymentMode,
  advanceValue: number,
): number {
  switch (mode) {
    case "FULL":
      return price;
    case "ADVANCE_PERCENT":
      return Math.max(0, Math.min(price, Math.round((price * advanceValue) / 100)));
    case "ADVANCE_FIXED":
      return Math.max(0, Math.min(price, advanceValue));
    case "PAY_AT_VENUE":
      return 0;
    default:
      return price;
  }
}
