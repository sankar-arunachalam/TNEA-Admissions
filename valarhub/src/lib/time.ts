// Date & slot helpers. All slots are 1 hour, keyed by an integer start hour.
// Dates are handled as "yyyy-mm-dd" strings in Asia/Kolkata to avoid TZ drift.

const IST_OFFSET_MIN = 330; // UTC+5:30

export function istNow(): Date {
  const now = new Date();
  return new Date(now.getTime() + (IST_OFFSET_MIN + now.getTimezoneOffset()) * 60000);
}

export function todayISO(): string {
  return toISODate(istNow());
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return toISODate(dt);
}

export function isWeekend(iso: string): boolean {
  const [y, m, d] = iso.split("-").map(Number);
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 Sun ... 6 Sat
  return day === 0 || day === 6;
}

// "14" -> "2:00 PM"
export function formatHour(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const ampm = hour < 12 || hour === 24 ? "AM" : "PM";
  return `${h12}:00 ${ampm}`;
}

// "14" -> "2:00 PM – 3:00 PM"
export function formatSlot(startHour: number): string {
  return `${formatHour(startHour)} – ${formatHour(startHour + 1)}`;
}

export function prettyDate(iso: string, lang: "en" | "ta" = "en"): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const locale = lang === "ta" ? "ta-IN" : "en-IN";
  return dt.toLocaleDateString(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

// Current IST hour, used to disable past slots for "today".
export function currentISTHour(): number {
  return istNow().getHours();
}
