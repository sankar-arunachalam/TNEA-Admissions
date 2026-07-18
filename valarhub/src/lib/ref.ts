import { randomBytes } from "crypto";

// Human-friendly booking reference, e.g. "VH-7K3QF2".
export function bookingRef(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no confusing chars
  const bytes = randomBytes(6);
  let out = "";
  for (let i = 0; i < 6; i++) out += alphabet[bytes[i] % alphabet.length];
  return `VH-${out}`;
}

export function randomToken(): string {
  return randomBytes(24).toString("hex");
}
