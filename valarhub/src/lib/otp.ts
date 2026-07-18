import { logNotification } from "./notify";

// Demo OTP store (in-memory). Replace with an SMS provider + short-lived store
// (Redis) in production. In dev the code is returned to the client for testing.
type Entry = { code: string; expiresAt: number };
const store = new Map<string, Entry>();

const TTL_MS = 5 * 60_000;

export async function sendOtp(phone: string): Promise<{ devCode?: string }> {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  store.set(phone, { code, expiresAt: Date.now() + TTL_MS });
  await logNotification("sms", phone, "otp", `Your ValarHub OTP is ${code}`);
  // Only expose the code outside production so the flow is testable without SMS.
  return process.env.NODE_ENV === "production" ? {} : { devCode: code };
}

export function verifyOtp(phone: string, code: string): boolean {
  const entry = store.get(phone);
  if (!entry) return false;
  if (entry.expiresAt < Date.now()) {
    store.delete(phone);
    return false;
  }
  const ok = entry.code === code.trim();
  if (ok) store.delete(phone);
  return ok;
}
