import type {
  CalendarEvent,
  EventStatus,
  ISODate,
  Person,
  Schedule,
  TimeRange,
  WeeklySchedule,
} from "../types";
import {
  MINUTES_PER_DAY,
  MONTHS,
  WEEKDAYS,
  capitalize,
  diffCalendarDays,
  formatDayMonth,
  formatTimeRange,
  parseISODate,
  weekdayIndex,
} from "./date";

export const STATUS_META: Record<
  EventStatus,
  { label: string; hint: string; className: string }
> = {
  busy: {
    label: "No puede",
    hint: "No está disponible",
    className: "status-busy",
  },
  hard: {
    label: "Complicado",
    hint: "Puede, con esfuerzo",
    className: "status-hard",
  },
  maybe: {
    label: "Incierto",
    hint: "Todavía no sabe",
    className: "status-maybe",
  },
};

export const STATUS_SEVERITY: Record<EventStatus, number> = {
  busy: 3,
  hard: 2,
  maybe: 1,
};

export const SCHEDULE_KIND_LABEL: Record<Schedule["kind"], string> = {
  weekly: "Semanal",
  rotation: "Rotativa",
  annual: "Anual",
  once: "Una vez",
};

export function eventStatusLabel(status: EventStatus): string {
  return STATUS_META[status].label;
}

export function eventTitle(event: CalendarEvent): string {
  const title = event.title?.trim();
  return title && title.length > 0 ? title : "Actividad sin nombre";
}

export function joinNatural(parts: string[]): string {
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0]!;
  if (parts.length === 2) return `${parts[0]} y ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")} y ${parts[parts.length - 1]}`;
}

export function describeWeekdays(days: number[]): string {
  const unique = [...new Set(days)]
    .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6)
    .sort((a, b) => a - b);
  if (unique.length === 0) return "Sin días";
  if (unique.length === 7) return "Todos los días";
  if (unique.length === 5 && unique.every((day) => day <= 4)) {
    return "Lunes a viernes";
  }
  if (unique.length === 2 && unique[0] === 5 && unique[1] === 6) {
    return "Sábados y domingos";
  }
  if (unique.length >= 3) {
    let contiguous = true;
    for (let index = 1; index < unique.length; index += 1) {
      if (unique[index]! !== unique[index - 1]! + 1) {
        contiguous = false;
        break;
      }
    }
    if (contiguous) {
      return `${capitalize(WEEKDAYS[unique[0]!]!)} a ${WEEKDAYS[unique[unique.length - 1]!]}`;
    }
  }
  return capitalize(joinNatural(unique.map((day) => WEEKDAYS[day]!)));
}

export function normalizeTimeRanges(ranges: TimeRange[]): TimeRange[] {
  const valid = ranges
    .filter(
      (range) =>
        Number.isInteger(range.start) &&
        Number.isInteger(range.end) &&
        range.start >= 0 &&
        range.end <= MINUTES_PER_DAY &&
        range.end > range.start,
    )
    .map((range) => ({ start: range.start, end: range.end }))
    .sort((a, b) => a.start - b.start || a.end - b.end);

  const merged: TimeRange[] = [];
  for (const range of valid) {
    const current = merged[merged.length - 1];
    if (current && range.start <= current.end) {
      current.end = Math.max(current.end, range.end);
    } else {
      merged.push(range);
    }
  }
  return merged;
}

export function sameTimeRanges(a: TimeRange[], b: TimeRange[]): boolean {
  const left = normalizeTimeRanges(a);
  const right = normalizeTimeRanges(b);
  return (
    left.length === right.length &&
    left.every(
      (range, index) =>
        range.start === right[index]?.start && range.end === right[index]?.end,
    )
  );
}

export function weeklyBaseRanges(schedule: WeeklySchedule): TimeRange[] {
  if (schedule.allDay) {
    return [{ start: 0, end: MINUTES_PER_DAY }];
  }
  const ranges = schedule.ranges?.length
    ? normalizeTimeRanges(schedule.ranges)
    : [];
  if (ranges.length > 0) return ranges;
  if (schedule.end > schedule.start) {
    return [{ start: schedule.start, end: schedule.end }];
  }
  return [];
}

export function scheduleRangesForDate(
  schedule: Schedule,
  date: ISODate,
): TimeRange[] {
  if (schedule.allDay) {
    return [{ start: 0, end: MINUTES_PER_DAY }];
  }
  if (schedule.kind === "weekly") {
    const override = schedule.dayRanges?.[weekdayIndex(date)];
    if (override) {
      const ranges = normalizeTimeRanges(override);
      if (ranges.length > 0) return ranges;
    }
    return weeklyBaseRanges(schedule);
  }
  return schedule.end > schedule.start
    ? [{ start: schedule.start, end: schedule.end }]
    : [];
}

export function formatTimeRanges(ranges: TimeRange[]): string {
  const visible = normalizeTimeRanges(ranges);
  if (visible.length === 0) return "Sin horario";
  return visible
    .map((range) => formatTimeRange(range.start, range.end))
    .join(" y ");
}

function describeWeeklySchedule(schedule: WeeklySchedule): string {
  if (schedule.allDay) {
    return `${describeWeekdays(schedule.days)}, todo el día`;
  }

  const overrideEntries = Object.entries(schedule.dayRanges ?? {})
    .map(([dayValue, ranges]) => ({
      day: Number(dayValue),
      ranges: normalizeTimeRanges(ranges ?? []),
    }))
    .filter(
      (entry) =>
        Number.isInteger(entry.day) &&
        schedule.days.includes(entry.day) &&
        entry.ranges.length > 0,
    )
    .sort((a, b) => a.day - b.day);

  const overrideDays = new Set(overrideEntries.map((entry) => entry.day));
  const baseDays = schedule.days.filter((day) => !overrideDays.has(day));
  const parts: string[] = [];

  if (baseDays.length > 0) {
    parts.push(
      `${describeWeekdays(baseDays)}, ${formatTimeRanges(weeklyBaseRanges(schedule))}`,
    );
  }
  for (const entry of overrideEntries) {
    parts.push(
      `${capitalize(WEEKDAYS[entry.day] ?? "")}, ${formatTimeRanges(entry.ranges)}`,
    );
  }

  return parts.join("; ");
}

export function scheduleTimeLabel(schedule: Schedule): string {
  if (schedule.allDay) return "todo el día";
  if (schedule.kind === "weekly") {
    return formatTimeRanges(weeklyBaseRanges(schedule));
  }
  return formatTimeRange(schedule.start, schedule.end);
}

export function scheduleTimeLabelForDate(
  schedule: Schedule,
  date: ISODate,
): string {
  if (schedule.allDay) return "todo el día";
  return formatTimeRanges(scheduleRangesForDate(schedule, date));
}

export function describeSchedule(schedule: Schedule): string {
  const time = scheduleTimeLabel(schedule);
  switch (schedule.kind) {
    case "weekly":
      return describeWeeklySchedule(schedule);
    case "rotation": {
      const active = schedule.onDays === 1 ? "1 día sí" : `${schedule.onDays} días sí`;
      const rest = schedule.offDays === 1 ? "1 día no" : `${schedule.offDays} días no`;
      return `Rotación ${active}, ${rest}, ${time}`;
    }
    case "annual": {
      const month = MONTHS[schedule.month] ?? "";
      return `Cada ${schedule.day} de ${month}, ${time}`;
    }
    case "once": {
      if (schedule.startDate === schedule.endDate) {
        return `${formatDayMonth(schedule.startDate)}, ${time}`;
      }
      const start = parseISODate(schedule.startDate);
      const end = parseISODate(schedule.endDate);
      if (start && end && start.year === end.year && start.month === end.month) {
        return `Del ${start.day} al ${end.day} de ${MONTHS[start.month]} de ${end.year}, ${time}`;
      }
      return `Del ${formatDayMonth(schedule.startDate)} al ${formatDayMonth(schedule.endDate)}, ${time}`;
    }
    default:
      return time;
  }
}

export function describeEventSummary(event: CalendarEvent): string {
  return `${STATUS_META[event.status].label}, ${describeSchedule(event.schedule)}`;
}

export function eventOccursOn(event: CalendarEvent, date: ISODate): boolean {
  return scheduleOccursOn(event.schedule, date);
}

export function scheduleOccursOn(schedule: Schedule, date: ISODate): boolean {
  switch (schedule.kind) {
    case "weekly":
      return schedule.days.includes(weekdayIndex(date));
    case "rotation": {
      const cycle = schedule.onDays + schedule.offDays;
      if (cycle <= 0) return false;
      const difference = diffCalendarDays(date, schedule.anchor);
      const offset = ((difference % cycle) + cycle) % cycle;
      return offset < schedule.onDays;
    }
    case "annual": {
      const parts = parseISODate(date);
      if (!parts) return false;
      return parts.month === schedule.month && parts.day === schedule.day;
    }
    case "once":
      return date >= schedule.startDate && date <= schedule.endDate;
    default:
      return false;
  }
}

export function eventsForDay(
  events: CalendarEvent[],
  date: ISODate,
): CalendarEvent[] {
  return events.filter((event) => eventOccursOn(event, date));
}

export function personEventsForDay(
  person: Person,
  date: ISODate,
): CalendarEvent[] {
  return eventsForDay(person.events, date);
}

export function compareByStart(a: CalendarEvent, b: CalendarEvent): number {
  if (a.schedule.allDay !== b.schedule.allDay) {
    return a.schedule.allDay ? -1 : 1;
  }
  return a.schedule.start - b.schedule.start;
}
