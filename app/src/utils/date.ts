/**
 * Asia/Kolkata date/time helpers for booking rules.
 * Kolkata = UTC+5:30, no DST. Offset is constant.
 * All business-rule time math uses UTC instants so device clock never matters.
 */
const KOLKATA_OFFSET_MINUTES = 5 * 60 + 30; // +5:30

/**
 * Current time as a JS Date (UTC instant).
 */
export function now(): Date {
  return new Date();
}

/**
 * Combine a Kolkata date (YYYY-MM-DD) with HH:mm time into a UTC-instant Date.
 * Example: "2026-11-28" + "15:30" → a Date whose getUTCHours() === 10.
 */
export function kolkataDateTime(dateStr: string, timeStr: string): Date {
  const [hh, mm] = timeStr.split(":").map(Number);
  const [yyyy, mo, dd] = dateStr.split("-").map(Number);
  // Kolkata wall-clock (yyyy,mo,dd,hh,mm) = UTC - 5:30
  const utcMs = Date.UTC(yyyy, mo - 1, dd, hh, mm) - KOLKATA_OFFSET_MINUTES * 60 * 1000;
  return new Date(utcMs);
}

/**
 * Today's date in Asia/Kolkata as YYYY-MM-DD.
 */
export function todayKolkata(): string {
  const utcNow = now();
  // Shift UTC back by 5:30 to get Kolkata wall-clock date
  const kolkataMs = utcNow.getTime() - KOLKATA_OFFSET_MINUTES * 60 * 1000;
  const d = new Date(kolkataMs);
  const yyyy = d.getUTCFullYear();
  const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mo}-${dd}`;
}

/**
 * Add days to a Kolkata date string.
 */
export function addDaysKolkata(dateStr: string, days: number): string {
  const [yyyy, mo, dd] = dateStr.split("-").map(Number);
  const d = new Date(Date.UTC(yyyy, mo - 1, dd));
  d.setUTCDate(d.getUTCDate() + days);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Is the given Kolkata date today?
 */
export function isKolkataToday(dateStr: string): boolean {
  return dateStr === todayKolkata();
}

/**
 * Is the given Kolkata date strictly in the future (after today)?
 */
export function isKolkataFuture(dateStr: string): boolean {
  return dateStr > todayKolkata();
}

/**
 * Parse HH:mm to minutes since midnight.
 */
export function timeToMinutes(timeStr: string): number {
  const [hh, mm] = timeStr.split(":").map(Number);
  return hh * 60 + mm;
}

// Not used by rules but kept for potential display formatting.
export function formatKolkata(date: Date, fmt: string): string {
  const kolkataMs = date.getTime() + KOLKATA_OFFSET_MINUTES * 60 * 1000;
  const d = new Date(kolkataMs);
  const yyyy = d.getUTCFullYear();
  const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mi = String(d.getUTCMinutes()).padStart(2, "0");
  return fmt
    .replace("yyyy", String(yyyy))
    .replace("MM", mo)
    .replace("dd", dd)
    .replace("HH", hh)
    .replace("mm", mi);
}