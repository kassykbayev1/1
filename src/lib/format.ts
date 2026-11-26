// Форматы для всей системы: тенге, даты ДД.ММ.ГГГГ, часовой пояс Алматы.
// Используйте ТОЛЬКО эти функции, чтобы везде было одинаково.

export const TIME_ZONE = "Asia/Almaty";

const moneyFmt = new Intl.NumberFormat("ru-RU", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const numberFmt = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 3 });
const dateFmt = new Intl.DateTimeFormat("ru-RU", { timeZone: TIME_ZONE, day: "2-digit", month: "2-digit", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat("ru-RU", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" });

/** 1234567.5 → «1 234 567,5 ₸» */
export function formatMoney(value: number | null | undefined): string {
  if (value == null) return "—";
  return `${moneyFmt.format(value)} ₸`;
}

/** 16.5 → «16,5» */
export function formatNumber(value: number | null | undefined): string {
  if (value == null) return "—";
  return numberFmt.format(value);
}

function toDate(value: string | Date): Date {
  // Строка вида 2026-11-26 (только дата) — это календарный день, без времени.
  // Берём полдень по Алматы, чтобы день не «съезжал» из-за часовых поясов.
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T12:00:00+05:00`);
  }
  return new Date(value);
}

/** → «26.11.2026» */
export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  return dateFmt.format(toDate(value));
}

/** → «26.11.2026 14:05» (время по Алматы) */
export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = toDate(value);
  return `${dateFmt.format(d)} ${timeFmt.format(d)}`;
}

/** 400 → «6 ч 40 мин», 45 → «45 мин», 120 → «2 ч» */
export function formatMinutes(total: number | null | undefined): string {
  if (total == null) return "—";
  const rounded = Math.round(total);
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  if (h === 0) return `${m} мин`;
  if (m === 0) return `${h} ч`;
  return `${h} ч ${m} мин`;
}

/** Сегодняшняя дата по Алматы в виде «2026-11-26» (для полей ввода и базы). */
export function todayIso(now: Date = new Date()): string {
  // en-CA выдаёт дату в формате ГГГГ-ММ-ДД
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
}
