import type {
  AvailabilityWindow,
  CalendarEvent,
  CombinationKind,
  DayAvailability,
  ISODate,
  Person,
  PersonDay,
  SlotCombination,
  SlotState,
} from "../types";
import {
  MINUTES_PER_DAY,
  SLOTS_PER_DAY,
  SLOT_MINUTES,
  formatTime,
  formatTimeRange,
  plural,
} from "./date";
import {
  eventsForDay,
  joinNatural,
  scheduleRangesForDate,
} from "./events";

const STATE_SEVERITY: Record<SlotState, number> = {
  free: 0,
  maybe: 1,
  hard: 2,
  busy: 3,
};

const KIND_RANK: Record<CombinationKind, number> = {
  free: 3,
  maybe: 2,
  hard: 1,
  mixed: 0.5,
  blocked: 0,
  none: 0,
};

export function combinationLabel(kind: CombinationKind): string {
  switch (kind) {
    case "free":
      return "Todos libres";
    case "maybe":
      return "Hay inciertos";
    case "hard":
      return "Hay complicados";
    case "mixed":
      return "Inciertos y complicados";
    case "blocked":
      return "Alguien no puede";
    case "none":
    default:
      return "Sin personas visibles";
  }
}

export function combinationDescription(combination: SlotCombination): string {
  if (combination.total === 0) return "Sin personas visibles";
  if (
    combination.kind === "free" &&
    combination.free === combination.total
  ) {
    return "Todos libres";
  }
  const parts = [`${combination.free} de ${combination.total} libres`];
  if (combination.busy > 0) {
    parts.push(
      `${combination.busy} ${plural(combination.busy, "no puede", "no pueden")}`,
    );
  }
  if (combination.hard > 0) {
    parts.push(
      `${combination.hard} ${plural(combination.hard, "complicado", "complicados")}`,
    );
  }
  if (combination.maybe > 0) {
    parts.push(
      `${combination.maybe} ${plural(combination.maybe, "incierto", "inciertos")}`,
    );
  }
  return joinNatural(parts);
}

export function computePersonStates(
  person: Person,
  date: ISODate,
): SlotState[] {
  const states: SlotState[] = Array.from(
    { length: SLOTS_PER_DAY },
    () => "free",
  );

  for (const event of person.events) {
    if (!eventAppliesOn(event, date)) continue;
    const ranges = scheduleRangesForDate(event.schedule, date);

    for (const range of ranges) {
      const firstSlot = Math.max(
        0,
        Math.min(SLOTS_PER_DAY - 1, Math.floor(range.start / SLOT_MINUTES)),
      );
      const afterLastSlot = Math.max(
        firstSlot + 1,
        Math.min(SLOTS_PER_DAY, Math.ceil(range.end / SLOT_MINUTES)),
      );

      for (let slot = firstSlot; slot < afterLastSlot; slot += 1) {
        if (!states[slot]) continue;
        if (STATE_SEVERITY[event.status] > STATE_SEVERITY[states[slot]!]) {
          states[slot] = event.status === "busy" ? "busy" : event.status;
        }
      }
    }
  }

  return states;
}

function eventAppliesOn(event: CalendarEvent, date: ISODate): boolean {
  return eventsForDay([event], date).length > 0;
}

export function combinePeopleAtSlot(
  people: Person[],
  states: SlotState[],
): SlotCombination {
  const total = people.length;
  if (total === 0) {
    return { kind: "none", free: 0, hard: 0, maybe: 0, busy: 0, total: 0 };
  }

  let free = 0;
  let hard = 0;
  let maybe = 0;
  let busy = 0;

  for (let index = 0; index < total; index += 1) {
    const state = states[index] ?? "free";
    if (state === "free") free += 1;
    else if (state === "hard") hard += 1;
    else if (state === "maybe") maybe += 1;
    else busy += 1;
  }

  let kind: CombinationKind;
  if (busy > 0) kind = "blocked";
  else if (hard > 0 && maybe > 0) kind = "mixed";
  else if (hard > 0) kind = "hard";
  else if (maybe > 0) kind = "maybe";
  else kind = "free";

  return { kind, free, hard, maybe, busy, total };
}

export function getDayAvailability(
  people: Person[],
  date: ISODate,
): DayAvailability {
  const personDays: PersonDay[] = people.map((person) => ({
    person,
    date,
    states: computePersonStates(person, date),
    events: eventsForDay(person.events, date),
  }));

  const slots: SlotCombination[] = [];
  for (let slot = 0; slot < SLOTS_PER_DAY; slot += 1) {
    const states = personDays.map((day) => day.states[slot] ?? "free");
    slots.push(combinePeopleAtSlot(people, states));
  }

  return { date, slots, people: personDays };
}

export function combinationForSlot(
  availability: DayAvailability,
  slot: number,
): SlotCombination {
  return (
    availability.slots[slot] ?? {
      kind: "none",
      free: 0,
      hard: 0,
      maybe: 0,
      busy: 0,
      total: 0,
    }
  );
}

export function combinationForMinute(
  availability: DayAvailability,
  minute: number,
): SlotCombination {
  const slot = Math.max(
    0,
    Math.min(SLOTS_PER_DAY - 1, Math.floor(minute / SLOT_MINUTES)),
  );
  return combinationForSlot(availability, slot);
}

export function combinationForBlock(
  availability: DayAvailability,
  blockStartSlot: number,
  blockSize: number,
): CombinationKind {
  const slots = availability.slots.slice(
    blockStartSlot,
    blockStartSlot + blockSize,
  );
  if (slots.length === 0 || slots.every((slot) => slot.total === 0)) {
    return "none";
  }
  if (slots.some((slot) => slot.kind === "blocked")) return "blocked";
  const hasHard = slots.some((slot) => slot.hard > 0);
  const hasMaybe = slots.some((slot) => slot.maybe > 0);
  if (hasHard && hasMaybe) return "mixed";
  if (hasHard) return "hard";
  if (hasMaybe) return "maybe";
  return "free";
}

export function combinationForPersonAtSlot(
  personDay: PersonDay,
  slot: number,
): SlotState {
  return personDay.states[slot] ?? "free";
}

export function personEventsAtSlot(
  personDay: PersonDay,
  slot: number,
): CalendarEvent[] {
  const start = slot * SLOT_MINUTES;
  const end = start + SLOT_MINUTES;
  return personDay.events.filter((event) => {
    if (event.schedule.allDay) return true;
    return scheduleRangesForDate(event.schedule, personDay.date).some(
      (range) => range.start < end && range.end > start,
    );
  });
}

interface WindowGroup {
  startSlot: number;
  endSlot: number;
  kind: CombinationKind;
  slots: SlotCombination[];
}

function buildWindowGroups(availability: DayAvailability): WindowGroup[] {
  const groups: WindowGroup[] = [];
  let current: WindowGroup | null = null;

  availability.slots.forEach((combination, slot) => {
    const joinable =
      combination.kind !== "blocked" && combination.kind !== "none";
    if (!joinable) {
      if (current) groups.push(current);
      current = null;
      return;
    }
    if (current && current.kind === combination.kind) {
      current.endSlot = slot + 1;
      current.slots.push(combination);
      return;
    }
    if (current) groups.push(current);
    current = {
      startSlot: slot,
      endSlot: slot + 1,
      kind: combination.kind,
      slots: [combination],
    };
  });
  if (current) groups.push(current);
  return groups;
}

export function bestWindows(
  availability: DayAvailability,
  limit = 3,
): AvailabilityWindow[] {
  const windows = buildWindowGroups(availability).map((group) => {
    const freeRatios = group.slots.map((slot) =>
      slot.total === 0 ? 0 : slot.free / slot.total,
    );
    const freeRatio =
      freeRatios.reduce((total, value) => total + value, 0) /
      Math.max(1, freeRatios.length);
    const durationHours = ((group.endSlot - group.startSlot) * SLOT_MINUTES) / 60;
    const combination = group.slots.reduce(
      (best, slot) => (slot.free > best.free ? slot : best),
      group.slots[0]!,
    );
    const score =
      KIND_RANK[group.kind] * 100 + freeRatio * 50 + Math.min(durationHours, 4);
    return {
      start: group.startSlot * SLOT_MINUTES,
      end: group.endSlot * SLOT_MINUTES,
      kind: group.kind,
      combination,
      score,
    };
  });

  return windows
    .sort((a, b) => b.score - a.score || a.start - b.start)
    .slice(0, limit);
}

export function bestWindowForDay(
  availability: DayAvailability,
): AvailabilityWindow | null {
  return bestWindows(availability, 1)[0] ?? null;
}

export function daySummaryKind(availability: DayAvailability): CombinationKind {
  if (availability.slots.every((slot) => slot.total === 0)) return "none";
  const window = bestWindowForDay(availability);
  if (window) return window.kind;
  return "blocked";
}

export function windowLabel(window: AvailabilityWindow): string {
  if (window.start === 0 && window.end === MINUTES_PER_DAY) {
    return "Todo el día";
  }
  return formatTimeRange(window.start, window.end);
}

export function slotTimeLabel(slot: number): string {
  return formatTimeRange(slot * SLOT_MINUTES, (slot + 1) * SLOT_MINUTES);
}

export function dayAriaDescription(availability: DayAvailability): string {
  if (availability.people.length === 0) return "Sin personas visibles";
  const window = bestWindowForDay(availability);
  if (!window) return "No hay un horario en común";
  const label = combinationLabel(window.kind).toLowerCase();
  const time =
    window.start === 0 && window.end === MINUTES_PER_DAY
      ? "todo el día"
      : `de ${formatTime(window.start)} a ${formatTime(window.end)}`;
  return `${label} ${time}, ${combinationDescription(window.combination)}`;
}

export const availabilityConstants = {
  slotMinutes: SLOT_MINUTES,
  slotsPerDay: SLOTS_PER_DAY,
};
