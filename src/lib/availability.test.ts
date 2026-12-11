import { describe, expect, it } from "vitest";
import type { CalendarEvent, Person, SlotState } from "../types";
import {
  bestWindows,
  combinePeopleAtSlot,
  combinationDescription,
  combinationForBlock,
  computePersonStates,
  daySummaryKind,
  getDayAvailability,
} from "./availability";

function person(name: string, events: CalendarEvent[]): Person {
  return {
    id: name,
    originId: name,
    name,
    color: "#FF9B7D",
    isSelf: false,
    visible: true,
    events,
  };
}

const work: CalendarEvent = {
  id: "work",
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

const badDate = "2026-01-07";

describe("availability engine", () => {
  it("classifies group states from every combination", () => {
    const free: SlotState[] = ["free", "free", "free"];
    expect(combinePeopleAtSlot([person("A", []), person("B", []), person("C", [])], free).kind).toBe("free");

    const withBusy: SlotState[] = ["busy", "free", "maybe"];
    const blocked = combinePeopleAtSlot(
      [person("A", []), person("B", []), person("C", [])],
      withBusy,
    );
    expect(blocked).toMatchObject({
      kind: "blocked",
      free: 1,
      maybe: 1,
      busy: 1,
      hard: 0,
      total: 3,
    });

    const hardAndMaybe = combinePeopleAtSlot(
      [person("A", []), person("B", []), person("C", [])],
      ["hard", "maybe", "free"],
    );
    expect(hardAndMaybe.kind).toBe("mixed");

    expect(
      combinePeopleAtSlot([person("A", [])], ["hard"]).kind,
    ).toBe("hard");
    expect(
      combinePeopleAtSlot([person("A", [])], ["maybe"]).kind,
    ).toBe("maybe");
    expect(combinePeopleAtSlot([], []).kind).toBe("none");
  });

  it("uses the most restrictive state when events overlap", () => {
    const overlapping = person("Ana", [
      {
        id: "maybe",
        status: "maybe",
        schedule: {
          kind: "weekly",
          days: [2],
          start: 540,
          end: 660,
          allDay: false,
        },
      },
      {
        id: "busy",
        status: "busy",
        schedule: {
          kind: "weekly",
          days: [2],
          start: 570,
          end: 630,
          allDay: false,
        },
      },
    ]);
    const states = computePersonStates(overlapping, badDate);
    expect(states[18]).toBe("maybe"); // 09:00
    expect(states[19]).toBe("busy"); // 09:30
    expect(states[20]).toBe("busy"); // 10:00
    expect(states[21]).toBe("maybe"); // 10:30
    expect(states[22]).toBe("free"); // 11:00
  });

  it("combines people for a real day", () => {
    const ana = person("Ana", [work]);
    const beto = person("Beto", []);
    const caro = person("Caro", [
      {
        id: "hard",
        status: "hard",
        schedule: {
          kind: "weekly",
          days: [2],
          start: 720,
          end: 840,
          allDay: false,
        },
      },
    ]);
    const availability = getDayAvailability([ana, beto, caro], badDate);
    expect(availability.date).toBe(badDate);
    expect(availability.slots).toHaveLength(48);
    expect(availability.people).toHaveLength(3);
    expect(availability.slots[20]).toMatchObject({
      kind: "blocked",
      free: 2,
      busy: 1,
    });
    expect(availability.slots[25]).toMatchObject({
      kind: "blocked",
      free: 1,
      hard: 1,
      busy: 1,
    });
    expect(availability.slots[36]).toMatchObject({
      kind: "free",
      free: 3,
      total: 3,
    });
  });

  it("finds the best windows and ignores blocked ones", () => {
    const ana = person("Ana", [work]);
    const beto = person("Beto", []);
    const availability = getDayAvailability([ana, beto], badDate);
    const windows = bestWindows(availability);
    expect(windows.length).toBeGreaterThan(0);
    expect(windows.every((window) => window.kind === "free")).toBe(true);
    expect(windows[0]!.start).toBe(0);
    expect(windows[0]!.end).toBe(540);

    const allFree = getDayAvailability([beto], badDate);
    const fullWindow = bestWindows(allFree)[0]!;
    expect(fullWindow.start).toBe(0);
    expect(fullWindow.end).toBe(1440);
    expect(daySummaryKind(allFree)).toBe("free");
  });

  it("applies split ranges and weekday overrides", () => {
    const split = person("Ana", [
      {
        id: "split",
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
      },
    ]);

    const monday = computePersonStates(split, "2026-01-05");
    expect(monday[18]).toBe("free"); // 09:00
    expect(monday[20]).toBe("busy"); // 10:00
    expect(monday[27]).toBe("busy"); // 13:30
    expect(monday[28]).toBe("free"); // 14:00
    expect(monday[34]).toBe("free"); // 17:00
    expect(monday[36]).toBe("busy"); // 18:00
    expect(monday[40]).toBe("busy"); // 20:00
    expect(monday[42]).toBe("free"); // 21:00

    const tuesday = computePersonStates(split, "2026-01-06");
    expect(tuesday[18]).toBe("busy"); // 09:00
    expect(tuesday[26]).toBe("free"); // 13:00
    expect(tuesday[34]).toBe("busy"); // 17:00
    expect(tuesday[39]).toBe("free"); // 19:30

    const availability = getDayAvailability([split], "2026-01-05");
    expect(availability.people[0]?.date).toBe("2026-01-05");
  });

  it("describes combinations in plain language", () => {
    expect(
      combinationDescription({
        kind: "maybe",
        free: 2,
        hard: 0,
        maybe: 1,
        busy: 0,
        total: 3,
      }),
    ).toBe("2 de 3 libres y 1 incierto");
    expect(
      combinationDescription({
        kind: "blocked",
        free: 1,
        hard: 1,
        maybe: 1,
        busy: 1,
        total: 3,
      }),
    ).toBe("1 de 3 libres, 1 no puede, 1 complicado y 1 incierto");
  });

  it("conservatively summarizes mini-blocks", () => {
    const ana = person("Ana", [work]);
    const beto = person("Beto", []);
    const availability = getDayAvailability([ana, beto], badDate);
    // 00:00–03:00 free, 09:00–12:00 blocked.
    expect(combinationForBlock(availability, 0, 6)).toBe("free");
    expect(combinationForBlock(availability, 18, 6)).toBe("blocked");
  });
});
