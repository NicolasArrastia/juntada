import { describe, expect, it } from "vitest";
import type { CalendarEvent } from "../types";
import {
  describeSchedule,
  eventOccursOn,
  normalizeTimeRanges,
  scheduleOccursOn,
  scheduleRangesForDate,
  describeWeekdays,
} from "./events";

const weekly: CalendarEvent = {
  id: "weekly",
  title: "Trabajo",
  status: "busy",
  schedule: {
    kind: "weekly",
    days: [0, 1, 2, 3, 4],
    start: 540,
    end: 1080,
    allDay: false,
  },
};

const splitWeekly: CalendarEvent = {
  id: "split",
  title: "Trabajo cortado",
  status: "busy",
  schedule: {
    kind: "weekly",
    days: [0, 1, 2, 3, 4],
    start: 540,
    end: 1170,
    allDay: false,
    ranges: [
      { start: 540, end: 780 },
      { start: 1020, end: 1170 },
    ],
    dayRanges: {
      0: [
        { start: 600, end: 840 },
        { start: 1080, end: 1230 },
      ],
    },
  },
};

const rotation: CalendarEvent = {  id: "rotation",
  status: "hard",
  schedule: {
    kind: "rotation",
    anchor: "2026-01-01",
    onDays: 2,
    offDays: 2,
    start: 0,
    end: 1440,
    allDay: true,
  },
};

const annual: CalendarEvent = {
  id: "annual",
  status: "maybe",
  schedule: {
    kind: "annual",
    month: 3,
    day: 1,
    start: 0,
    end: 1440,
    allDay: true,
  },
};

const leapAnnual: CalendarEvent = {
  id: "leap",
  status: "busy",
  schedule: {
    kind: "annual",
    month: 1,
    day: 29,
    start: 0,
    end: 1440,
    allDay: true,
  },
};

const once: CalendarEvent = {
  id: "once",
  status: "hard",
  schedule: {
    kind: "once",
    startDate: "2026-12-20",
    endDate: "2027-01-05",
    start: 0,
    end: 1440,
    allDay: true,
  },
};

describe("recurrences", () => {
  it("only occurs on selected weekdays", () => {
    expect(eventOccursOn(weekly, "2026-01-05")).toBe(true);
    expect(eventOccursOn(weekly, "2026-01-09")).toBe(true);
    expect(eventOccursOn(weekly, "2026-01-10")).toBe(false);
  });

  it("rotates from its anchor, including dates before it", () => {
    expect(eventOccursOn(rotation, "2026-01-01")).toBe(true);
    expect(eventOccursOn(rotation, "2026-01-02")).toBe(true);
    expect(eventOccursOn(rotation, "2026-01-03")).toBe(false);
    expect(eventOccursOn(rotation, "2026-01-04")).toBe(false);
    expect(eventOccursOn(rotation, "2026-01-05")).toBe(true);
    expect(eventOccursOn(rotation, "2025-12-31")).toBe(false);
    expect(eventOccursOn(rotation, "2025-12-30")).toBe(false);
    expect(eventOccursOn(rotation, "2025-12-29")).toBe(true);
  });

  it("handles annual dates and leap years", () => {
    expect(eventOccursOn(annual, "2026-04-01")).toBe(true);
    expect(eventOccursOn(annual, "2025-04-01")).toBe(true);
    expect(eventOccursOn(annual, "2026-04-02")).toBe(false);
    expect(eventOccursOn(leapAnnual, "2024-02-29")).toBe(true);
    expect(eventOccursOn(leapAnnual, "2027-02-28")).toBe(false);
  });

  it("includes both ends of a single-occurrence range", () => {
    expect(eventOccursOn(once, "2026-12-19")).toBe(false);
    expect(eventOccursOn(once, "2026-12-20")).toBe(true);
    expect(eventOccursOn(once, "2027-01-05")).toBe(true);
    expect(eventOccursOn(once, "2027-01-06")).toBe(false);
  });

  it("produces readable labels", () => {
    expect(describeWeekdays([0, 1, 2, 3, 4])).toBe("Lunes a viernes");
    expect(describeWeekdays([5, 6])).toBe("Sábados y domingos");
    expect(describeWeekdays([1, 3, 5])).toBe("Martes, jueves y sábado");
    expect(describeSchedule(weekly.schedule)).toBe(
      "Lunes a viernes, 09:00–18:00",
    );
    expect(describeSchedule(rotation.schedule)).toBe(
      "Rotación 2 días sí, 2 días no, todo el día",
    );
    expect(describeSchedule(annual.schedule)).toBe(
      "Cada 1 de abril, todo el día",
    );
    expect(describeSchedule(once.schedule)).toBe(
      "Del 20 de diciembre de 2026 al 5 de enero de 2027, todo el día",
    );
  });

  it("accepts a manual schedule check", () => {
    expect(scheduleOccursOn(weekly.schedule, "2026-01-08")).toBe(true);
  });

  it("uses split ranges and weekday overrides", () => {
    // Monday 2026-01-05 uses its own ranges.
    expect(scheduleRangesForDate(splitWeekly.schedule, "2026-01-05")).toEqual([
      { start: 600, end: 840 },
      { start: 1080, end: 1230 },
    ]);
    // Tuesday 2026-01-06 falls back to the shared ranges.
    expect(scheduleRangesForDate(splitWeekly.schedule, "2026-01-06")).toEqual([
      { start: 540, end: 780 },
      { start: 1020, end: 1170 },
    ]);
    expect(eventOccursOn(splitWeekly, "2026-01-05")).toBe(true);
    expect(eventOccursOn(splitWeekly, "2026-01-10")).toBe(false);
  });

  it("labels split schedules per weekday", () => {
    expect(describeSchedule(splitWeekly.schedule)).toBe(
      "Martes a viernes, 09:00–13:00 y 17:00–19:30; Lunes, 10:00–14:00 y 18:00–20:30",
    );
  });

  it("normalizes and merges overlapping ranges", () => {
    expect(
      normalizeTimeRanges([
        { start: 1020, end: 1170 },
        { start: 540, end: 780 },
        { start: 720, end: 900 },
        { start: 600, end: 500 },
      ]),
    ).toEqual([
      { start: 540, end: 900 },
      { start: 1020, end: 1170 },
    ]);
  });
});
