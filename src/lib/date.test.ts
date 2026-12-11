import { describe, expect, it } from "vitest";
import type { CalendarEvent, Person } from "../types";
import {
  addMonthsISO,
  formatTimeRange,
  getWeekDates,
  monthMatrix,
  startOfWeekISO,
  weekdayIndex,
} from "./date";

describe("date utilities", () => {
  it("starts weeks on monday", () => {
    expect(startOfWeekISO("2026-01-07")).toBe("2026-01-05");
    expect(weekdayIndex("2026-01-05")).toBe(0);
    expect(weekdayIndex("2026-01-11")).toBe(6);
    expect(getWeekDates("2026-01-07")).toEqual([
      "2026-01-05",
      "2026-01-06",
      "2026-01-07",
      "2026-01-08",
      "2026-01-09",
      "2026-01-10",
      "2026-01-11",
    ]);
  });

  it("builds a six-week month grid", () => {
    const matrix = monthMatrix(2026, 11);
    expect(matrix).toHaveLength(42);
    expect(matrix[0]).toBe("2026-11-30");
    expect(matrix[41]).toBe("2027-01-10");
  });

  it("clamps month days when navigating", () => {
    expect(addMonthsISO("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonthsISO("2024-01-31", 1)).toBe("2024-02-29");
    expect(addMonthsISO("2026-03-31", -1)).toBe("2026-02-28");
  });

  it("formats time ranges", () => {
    expect(formatTimeRange(540, 1080)).toBe("09:00–18:00");
  });
});

function makePerson(events: CalendarEvent[], name = "Ana"): Person {
  return {
    id: `person-${name}`,
    originId: `person-${name}`,
    name,
    color: "#FF9B7D",
    isSelf: false,
    visible: true,
    events,
  };
}

export { makePerson };
