import type { ISODate, Minutes } from "../types";

export const MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const;

export const MONTHS_SHORT = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
] as const;

/** 0 = monday ... 6 = sunday */
export const WEEKDAYS = [
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
  "domingo",
] as const;

export const WEEKDAYS_SHORT = [
  "lun",
  "mar",
  "mié",
  "jue",
  "vie",
  "sáb",
  "dom",
] as const;

export const WEEKDAYS_MIN = ["L", "M", "X", "J", "V", "S", "D"] as const;

export const DAY_MS = 86_400_000;
export const MINUTES_PER_DAY = 1440;
export const SLOT_MINUTES = 30;
export const SLOTS_PER_DAY = MINUTES_PER_DAY / SLOT_MINUTES;

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

export function makeISODate(year: number, month: number, day: number): ISODate {
  return `${year}-${pad2(month + 1)}-${pad2(day)}`;
}

export function parseISODate(value: string): {
  year: number;
  month: number;
  day: number;
} | null {
  const match = ISO_RE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (month < 0 || month > 11 || day < 1) return null;
  const maxDay = daysInMonth(year, month);
  if (day > maxDay) return null;
  return { year, month, day };
}

export function isValidISODate(value: unknown): value is ISODate {
  return typeof value === "string" && parseISODate(value) !== null;
}

export function toISODate(date: Date): ISODate {
  return makeISODate(date.getFullYear(), date.getMonth(), date.getDate());
}

export function fromISODate(value: ISODate): Date {
  const parts = parseISODate(value);
  if (!parts) return new Date(NaN);
  return new Date(parts.year, parts.month, parts.day);
}

export function todayISO(): ISODate {
  return toISODate(new Date());
}

export function utcDayNumber(value: ISODate): number {
  const parts = parseISODate(value);
  if (!parts) return 0;
  return Date.UTC(parts.year, parts.month, parts.day) / DAY_MS;
}

export function addDaysISO(value: ISODate, days: number): ISODate {
  const parts = parseISODate(value);
  if (!parts) return value;
  const date = new Date(Date.UTC(parts.year, parts.month, parts.day + days));
  return makeISODate(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
}

export function diffCalendarDays(a: ISODate, b: ISODate): number {
  return utcDayNumber(a) - utcDayNumber(b);
}

export function addMonthsISO(value: ISODate, months: number): ISODate {
  const parts = parseISODate(value);
  if (!parts) return value;
  const total = parts.year * 12 + parts.month + months;
  const year = Math.floor(total / 12);
  const month = ((total % 12) + 12) % 12;
  const day = Math.min(parts.day, daysInMonth(year, month));
  return makeISODate(year, month, day);
}

export function addYearsISO(value: ISODate, years: number): ISODate {
  const parts = parseISODate(value);
  if (!parts) return value;
  const year = parts.year + years;
  const day = Math.min(parts.day, daysInMonth(year, parts.month));
  return makeISODate(year, parts.month, day);
}

/** 0 = monday ... 6 = sunday */
export function weekdayIndex(value: ISODate): number {
  const date = fromISODate(value);
  if (Number.isNaN(date.getTime())) return 0;
  return (date.getDay() + 6) % 7;
}

export function startOfWeekISO(value: ISODate): ISODate {
  return addDaysISO(value, -weekdayIndex(value));
}

export function endOfWeekISO(value: ISODate): ISODate {
  return addDaysISO(startOfWeekISO(value), 6);
}

export function getWeekDates(value: ISODate): ISODate[] {
  const start = startOfWeekISO(value);
  return Array.from({ length: 7 }, (_, index) => addDaysISO(start, index));
}

export function monthMatrix(year: number, month: number): ISODate[] {
  const first = makeISODate(year, month, 1);
  const start = addDaysISO(first, -weekdayIndex(first));
  return Array.from({ length: 42 }, (_, index) => addDaysISO(start, index));
}

export function isSameMonth(value: ISODate, year: number, month: number): boolean {
  const parts = parseISODate(value);
  return parts !== null && parts.year === year && parts.month === month;
}

export function formatMonthYear(value: ISODate): string {
  const parts = parseISODate(value);
  if (!parts) return "";
  return `${MONTHS[parts.month]} ${parts.year}`;
}

export function formatMonthYearFromParts(year: number, month: number): string {
  return `${MONTHS[month]} ${year}`;
}

export function formatLongDate(value: ISODate, includeYear = true): string {
  const parts = parseISODate(value);
  if (!parts) return "";
  const weekday = WEEKDAYS[weekdayIndex(value)];
  const base = `${weekday} ${parts.day} de ${MONTHS[parts.month]}`;
  return includeYear ? `${base} de ${parts.year}` : base;
}

export function formatDayMonth(value: ISODate, includeYear = true): string {
  const parts = parseISODate(value);
  if (!parts) return "";
  const base = `${parts.day} de ${MONTHS[parts.month]}`;
  return includeYear ? `${base} de ${parts.year}` : base;
}

export function formatShortDate(value: ISODate, includeYear = false): string {
  const parts = parseISODate(value);
  if (!parts) return "";
  return includeYear
    ? `${parts.day} ${MONTHS_SHORT[parts.month]} ${parts.year}`
    : `${parts.day} ${MONTHS_SHORT[parts.month]}`;
}

export function formatWeekdayDate(value: ISODate): string {
  const parts = parseISODate(value);
  if (!parts) return "";
  return `${WEEKDAYS_SHORT[weekdayIndex(value)]} ${parts.day}`;
}

export function formatWeekRange(weekStart: ISODate): string {
  const start = parseISODate(weekStart);
  const end = parseISODate(addDaysISO(weekStart, 6));
  if (!start || !end) return "";
  if (start.year === end.year && start.month === end.month) {
    return `${start.day} al ${end.day} de ${MONTHS[start.month]} de ${start.year}`;
  }
  if (start.year === end.year) {
    return `${start.day} ${MONTHS_SHORT[start.month]} al ${end.day} ${MONTHS_SHORT[end.month]} de ${end.year}`;
  }
  return `${start.day} ${MONTHS_SHORT[start.month]} ${start.year} al ${end.day} ${MONTHS_SHORT[end.month]} ${end.year}`;
}

export function formatTime(minutes: Minutes): string {
  const safe = clamp(Math.round(minutes), 0, MINUTES_PER_DAY);
  if (safe === MINUTES_PER_DAY) return "24:00";
  return `${pad2(Math.floor(safe / 60))}:${pad2(safe % 60)}`;
}

export function formatTimeRange(start: Minutes, end: Minutes): string {
  return `${formatTime(start)}–${formatTime(end)}`;
}

export function formatHour(minutes: Minutes): string {
  return formatTime(minutes);
}

export function formatDuration(minutes: Minutes): string {
  const safe = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safe / 60);
  const rest = safe % 60;
  if (hours === 0) return `${rest} min`;
  if (rest === 0) return `${hours} h`;
  return `${hours} h ${rest} min`;
}

export function capitalize(value: string): string {
  return value.length === 0 ? value : value[0]!.toUpperCase() + value.slice(1);
}

export function plural(
  amount: number,
  singular: string,
  pluralForm: string,
): string {
  return amount === 1 ? singular : pluralForm;
}
