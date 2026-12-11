import type {
  AnnualSchedule,
  AppData,
  CalendarEvent,
  EventStatus,
  OnceSchedule,
  Person,
  RotationSchedule,
  Schedule,
  SharedCalendar,
  SharedCalendarEvent,
  TimeRange,
  WeeklySchedule,
} from "../types";
import { nextPersonColor } from "./colors";
import { isValidISODate, parseISODate } from "./date";
import { normalizeTimeRanges } from "./events";
import { newId } from "./id";

const MAX_EVENTS = 300;
const MAX_PEOPLE = 200;
const MAX_NAME = 40;
const MAX_TITLE = 80;
const MAX_ID = 100;
const MAX_RANGES_PER_DAY = 6;

const VALID_STATUSES: EventStatus[] = ["busy", "hard", "maybe"];
const MAX_DAY_BY_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readTrimmed(
  value: unknown,
  maxLength: number,
): string | undefined {
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  if (text.length === 0) return undefined;
  return text.slice(0, maxLength);
}

function readId(value: unknown): string | undefined {
  return readTrimmed(value, MAX_ID);
}

function isStatus(value: unknown): value is EventStatus {
  return typeof value === "string" && VALID_STATUSES.includes(value as EventStatus);
}

function readMinutes(value: unknown): number | null {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > 1440
  ) {
    return null;
  }
  return value;
}

function readBoolean(value: unknown): boolean {
  return value === true;
}

function readTimeWindow(
  startValue: unknown,
  endValue: unknown,
): { start: number; end: number } | null {
  const start = readMinutes(startValue);
  const end = readMinutes(endValue);
  if (start === null || end === null || end <= start) return null;
  return { start, end };
}

function sanitizeTimeRanges(value: unknown): TimeRange[] {
  if (!Array.isArray(value)) return [];
  const ranges: TimeRange[] = [];
  for (const item of value.slice(0, MAX_RANGES_PER_DAY)) {
    if (!isRecord(item)) continue;
    const window = readTimeWindow(item.start, item.end);
    if (window) ranges.push(window);
  }
  return normalizeTimeRanges(ranges);
}

function sanitizeWeeklySchedule(
  value: Record<string, unknown>,
): WeeklySchedule | null {
  if (!Array.isArray(value.days)) return null;
  const days = [
    ...new Set(
      value.days.filter(
        (day): day is number =>
          typeof day === "number" &&
          Number.isInteger(day) &&
          day >= 0 &&
          day <= 6,
      ),
    ),
  ].sort((a, b) => a - b);
  if (days.length === 0) return null;

  const allDay = readBoolean(value.allDay);
  if (allDay) {
    return {
      kind: "weekly",
      days,
      start: 0,
      end: 1440,
      allDay: true,
    };
  }

  const ranges = sanitizeTimeRanges(value.ranges);
  if (ranges.length === 0) {
    const legacyRange = readTimeWindow(value.start, value.end);
    if (!legacyRange) return null;
    ranges.push(legacyRange);
  }

  const dayRanges: Partial<Record<number, TimeRange[]>> = {};
  if (isRecord(value.dayRanges)) {
    for (const day of days) {
      const override = sanitizeTimeRanges(value.dayRanges[String(day)]);
      if (override.length > 0) dayRanges[day] = override;
    }
  }

  const allRanges = [
    ...ranges,
    ...Object.values(dayRanges)
      .filter((entry): entry is TimeRange[] => Boolean(entry))
      .flat(),
  ];
  return {
    kind: "weekly",
    days,
    start: Math.min(...allRanges.map((range) => range.start)),
    end: Math.max(...allRanges.map((range) => range.end)),
    allDay: false,
    ranges,
    ...(Object.keys(dayRanges).length > 0 ? { dayRanges } : {}),
  };
}

export function sanitizeSchedule(value: unknown): Schedule | null {
  if (!isRecord(value)) return null;
  if (value.kind === "weekly") {
    return sanitizeWeeklySchedule(value);
  }

  const allDay = readBoolean(value.allDay);
  const window = readTimeWindow(value.start, value.end);
  if (!window) return null;
  const time = allDay ? { start: 0, end: 1440 } : window;

  switch (value.kind) {
    case "rotation": {
      if (!isValidISODate(value.anchor)) return null;
      const onDays = value.onDays;
      const offDays = value.offDays;
      if (
        typeof onDays !== "number" ||
        typeof offDays !== "number" ||
        !Number.isInteger(onDays) ||
        !Number.isInteger(offDays) ||
        onDays < 1 ||
        onDays > 30 ||
        offDays < 1 ||
        offDays > 30
      ) {
        return null;
      }
      const schedule: RotationSchedule = {
        kind: "rotation",
        anchor: value.anchor,
        onDays,
        offDays,
        start: time.start,
        end: time.end,
        allDay,
      };
      return schedule;
    }
    case "annual": {
      const month = value.month;
      const day = value.day;
      if (
        typeof month !== "number" ||
        typeof day !== "number" ||
        !Number.isInteger(month) ||
        !Number.isInteger(day) ||
        month < 0 ||
        month > 11 ||
        day < 1 ||
        day > (MAX_DAY_BY_MONTH[month] ?? 0)
      ) {
        return null;
      }
      const schedule: AnnualSchedule = {
        kind: "annual",
        month,
        day,
        start: time.start,
        end: time.end,
        allDay,
      };
      return schedule;
    }
    case "once": {
      if (!isValidISODate(value.startDate) || !isValidISODate(value.endDate)) {
        return null;
      }
      if (value.startDate > value.endDate) return null;
      const schedule: OnceSchedule = {
        kind: "once",
        startDate: value.startDate,
        endDate: value.endDate,
        start: time.start,
        end: time.end,
        allDay,
      };
      return schedule;
    }
    default:
      return null;
  }
}

function sanitizeEventBase(value: unknown): Omit<CalendarEvent, "id"> | null {
  if (!isRecord(value)) return null;
  if (!isStatus(value.status)) return null;
  const schedule = sanitizeSchedule(value.schedule);
  if (!schedule) return null;
  const title = readTrimmed(value.title, MAX_TITLE);
  return {
    ...(title ? { title } : {}),
    status: value.status,
    schedule,
  };
}

export function sanitizeSharedEvent(
  value: unknown,
): SharedCalendarEvent | null {
  return sanitizeEventBase(value);
}

export function sanitizeStoredEvent(value: unknown): CalendarEvent | null {
  const base = sanitizeEventBase(value);
  if (!base) return null;
  if (!isRecord(value)) return null;
  const id = readId(value.id) ?? newId();
  return { id, ...base };
}

export function sanitizePerson(value: unknown): Person | null {
  if (!isRecord(value)) return null;
  const name = readTrimmed(value.name, MAX_NAME);
  if (!name) return null;
  const id = readId(value.id) ?? newId();
  const originId = readId(value.originId) ?? id;
  const rawEvents = Array.isArray(value.events) ? value.events : [];
  const seen = new Set<string>();
  const events: CalendarEvent[] = [];
  for (const rawEvent of rawEvents.slice(0, MAX_EVENTS)) {
    const event = sanitizeStoredEvent(rawEvent);
    if (!event) continue;
    if (seen.has(event.id)) event.id = newId();
    seen.add(event.id);
    events.push(event);
  }
  return {
    id,
    originId,
    name,
    color:
      typeof value.color === "string" && /^#[0-9a-fA-F]{6}$/.test(value.color)
        ? value.color
        : nextPersonColor([]),
    isSelf: value.isSelf === true,
    visible: value.visible !== false,
    events,
  };
}

export function sanitizeSharedCalendar(value: unknown): SharedCalendar | null {
  if (!isRecord(value) || value.v !== 1) return null;
  const id = readId(value.id);
  if (!id) return null;
  if (!Array.isArray(value.events)) return null;
  if (value.events.length > MAX_EVENTS) return null;

  const name = readTrimmed(value.name, MAX_NAME);
  const events: SharedCalendarEvent[] = [];
  for (const rawEvent of value.events) {
    const event = sanitizeSharedEvent(rawEvent);
    if (!event) return null;
    events.push(event);
  }

  return {
    v: 1,
    id,
    ...(name ? { name } : {}),
    events,
  };
}

export function sanitizeAppData(value: unknown): AppData | null {
  if (!isRecord(value) || !Array.isArray(value.people)) return null;
  const people: Person[] = [];
  const seenIds = new Set<string>();
  for (const rawPerson of value.people.slice(0, MAX_PEOPLE)) {
    const person = sanitizePerson(rawPerson);
    if (!person) continue;
    if (seenIds.has(person.id)) person.id = newId();
    seenIds.add(person.id);
    people.push(person);
  }
  if (people.length === 0) return null;

  let selfFound = false;
  for (const person of people) {
    if (person.isSelf && !selfFound) {
      selfFound = true;
    } else if (person.isSelf) {
      person.isSelf = false;
    }
  }

  if (!selfFound) {
    const id = newId();
    people.unshift({
      id,
      originId: id,
      name: "Yo",
      color: nextPersonColor(people),
      isSelf: true,
      visible: true,
      events: [],
    });
  }

  return { version: 1, people };
}

export function sanitizeAnnualDate(
  month: number,
  day: number,
): { month: number; day: number } | null {
  if (!Number.isInteger(month) || month < 0 || month > 11) return null;
  if (!Number.isInteger(day) || day < 1 || day > (MAX_DAY_BY_MONTH[month] ?? 0)) {
    return null;
  }
  return { month, day };
}

export function annualDateExistsInYear(
  month: number,
  day: number,
  year: number,
): boolean {
  const parsed = parseISODate(
    `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
  );
  return parsed !== null;
}
