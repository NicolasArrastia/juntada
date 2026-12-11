import { describe, expect, it } from "vitest";
import type { Person } from "../types";
import { compressToEncodedURIComponent } from "lz-string";
import {
  buildSharedCalendar,
  decodeSharedCalendar,
  encodeSharedCalendar,
  parseImportHash,
} from "./share";
import { sanitizeSharedCalendar } from "./validation";

const person: Person = {
  id: "local-id",
  originId: "origin-id",
  name: "Julio",
  color: "#A79BFF",
  isSelf: false,
  visible: true,
  events: [
    {
      id: "event-1",
      title: "Trabajo",
      status: "busy",
      schedule: {
        kind: "weekly",
        days: [0, 1, 2, 3, 4],
        start: 540,
        end: 1080,
        allDay: false,
      },
    },
    {
      id: "event-2",
      title: "Cumpleaños de mamá",
      status: "maybe",
      schedule: {
        kind: "annual",
        month: 3,
        day: 1,
        start: 0,
        end: 1440,
        allDay: true,
      },
    },
  ],
};

describe("sharing codec", () => {
  it("round-trips a named calendar", () => {
    const code = encodeSharedCalendar(person, {
      includeTitles: true,
      name: "Julio en el trabajo",
    });
    const decoded = decodeSharedCalendar(code);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.calendar.name).toBe("Julio en el trabajo");
    expect(decoded.calendar.id).toBe("origin-id");
    expect(decoded.calendar.events).toHaveLength(2);
    expect(decoded.calendar.events[0]?.title).toBe("Trabajo");
    expect(decoded.calendar.events[1]?.schedule.kind).toBe("annual");
  });

  it("keeps the calendar name but hides activity titles when asked", () => {
    const payload = buildSharedCalendar(person, {
      includeTitles: false,
      name: "Julio en el trabajo",
    });
    expect(payload.name).toBe("Julio en el trabajo");
    expect(payload.events.every((event) => event.title === undefined)).toBe(true);
    expect(
      buildSharedCalendar(person, { includeTitles: false }).name,
    ).toBe("Julio");

    const decoded = decodeSharedCalendar(
      encodeSharedCalendar(person, {
        includeTitles: false,
        name: "Julio en el trabajo",
      }),
    );
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.calendar.name).toBe("Julio en el trabajo");
    expect(decoded.calendar.events[0]?.status).toBe("busy");
    expect(decoded.calendar.events[0]?.title).toBeUndefined();
  });

  it("rejects damaged and oversized codes", () => {
    expect(decodeSharedCalendar("").ok).toBe(false);
    expect(
      decodeSharedCalendar(
        compressToEncodedURIComponent("this is not a calendar"),
      ).ok,
    ).toBe(false);
    expect(decodeSharedCalendar("a".repeat(64_001))).toMatchObject({
      ok: false,
      error: "too-large",
    });
  });

  it("sanitizes unsafe or malformed payloads", () => {
    expect(
      sanitizeSharedCalendar({
        v: 1,
        id: "x",
        events: [
          {
            status: "evil",
            schedule: {
              kind: "weekly",
              days: [0],
              start: 0,
              end: 60,
              allDay: false,
            },
          },
        ],
      }),
    ).toBeNull();

    expect(
      sanitizeSharedCalendar({
        v: 1,
        id: "x",
        events: [
          {
            status: "busy",
            schedule: {
              kind: "once",
              startDate: "2026-02-30",
              endDate: "2026-02-30",
              start: 0,
              end: 60,
              allDay: false,
            },
          },
        ],
      }),
    ).toBeNull();
  });

  it("round-trips split weekly schedules", () => {
    const splitPerson: Person = {
      ...person,
      events: [
        {
          id: "split",
          title: "Trabajo",
          status: "busy",
          schedule: {
            kind: "weekly",
            days: [0, 1, 2, 3, 4],
            start: 540,
            end: 1230,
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
        },
      ],
    };

    const decoded = decodeSharedCalendar(
      encodeSharedCalendar(splitPerson, { includeTitles: true }),
    );
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.calendar.events[0]?.schedule).toMatchObject({
      kind: "weekly",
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
    });
  });

  it("sanitizes legacy and malformed weekly ranges", () => {
    const legacy = sanitizeSharedCalendar({
      v: 1,
      id: "x",
      events: [
        {
          status: "busy",
          schedule: {
            kind: "weekly",
            days: [0],
            start: 540,
            end: 660,
            allDay: false,
          },
        },
      ],
    });
    expect(legacy?.events[0]?.schedule).toMatchObject({
      kind: "weekly",
      start: 540,
      end: 660,
      ranges: [{ start: 540, end: 660 }],
    });

    const messy = sanitizeSharedCalendar({
      v: 1,
      id: "x",
      events: [
        {
          status: "busy",
          schedule: {
            kind: "weekly",
            days: [0, 1],
            start: 0,
            end: 0,
            allDay: false,
            ranges: [
              { start: 1020, end: 1170 },
              { start: 540, end: 780 },
              { start: 720, end: 900 },
              { start: 600, end: 500 },
            ],
            dayRanges: {
              0: [{ start: 600, end: 840 }],
              1: [{ start: 900, end: 900 }],
              9: [{ start: 0, end: 60 }],
            },
          },
        },
      ],
    });
    expect(messy?.events[0]?.schedule).toMatchObject({
      kind: "weekly",
      start: 540,
      end: 1170,
      ranges: [
        { start: 540, end: 900 },
        { start: 1020, end: 1170 },
      ],
      dayRanges: {
        0: [{ start: 600, end: 840 }],
      },
    });
  });

  it("parses import hashes with encoded plus signs", () => {
    const code = encodeSharedCalendar(person, { includeTitles: true });
    const encodedHash = `#/importar?c=${encodeURIComponent(code)}`;
    const result = parseImportHash(encodedHash);
    expect(result).toEqual({ kind: "import", code });
  });

  it("ignores unrelated hashes", () => {
    expect(parseImportHash("")).toEqual({ kind: "none" });
    expect(parseImportHash("#/")).toEqual({ kind: "none" });
    expect(parseImportHash("#/importar")).toEqual({ kind: "invalid" });
    expect(parseImportHash("#/importar?c=")).toEqual({ kind: "invalid" });
  });
});
