// Central app configuration for ValarHub.
export const VENUE = {
  name: "ValarHub",
  tagline: "Box Turf — Tirunelveli",
  city: "Tirunelveli",
  state: "Tamil Nadu",
  country: "India",
  currency: "INR",
  openHour: 6, // first slot starts 06:00
  closeHour: 21, // last slot ends 21:00 (so last start is 20:00)
  slotMinutes: 60,
} as const;

// How long a slot is held while the customer completes payment.
export const HOLD_MINUTES = 8;

// Sports available on the shared ground.
export const SPORTS = ["CRICKET", "FOOTBALL"] as const;
export type SportKey = (typeof SPORTS)[number];

export const PAYMENT_GATEWAY = process.env.PAYMENT_GATEWAY ?? "mock";
export const NOTIFY_CHANNEL = process.env.NOTIFY_CHANNEL ?? "log";

export function appUrl(): string {
  return process.env.APP_URL ?? "http://localhost:3000";
}
