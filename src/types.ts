export type ISODate = string;

/** Minutes since midnight. */
export type Minutes = number;

export type EventStatus = "busy" | "hard" | "maybe";

export interface TimeRange {
  start: Minutes;
  end: Minutes;
}

export type WeeklySchedule = {
  kind: "weekly";
  days: number[];
  /** Legacy single range. Kept as the fallback when `ranges` is absent. */
  start: Minutes;
  end: Minutes;
  allDay: boolean;
  /** Base ranges shared by every selected weekday. */
  ranges?: TimeRange[];
  /** Ranges that replace the base ranges on a specific weekday (0 = Monday). */
  dayRanges?: Partial<Record<number, TimeRange[]>>;
};

export type RotationSchedule = {
  kind: "rotation";
  anchor: ISODate;
  onDays: number;
  offDays: number;
  start: Minutes;
  end: Minutes;
  allDay: boolean;
};

export type AnnualSchedule = {
  kind: "annual";
  month: number;
  day: number;
  start: Minutes;
  end: Minutes;
  allDay: boolean;
};

export type OnceSchedule = {
  kind: "once";
  startDate: ISODate;
  endDate: ISODate;
  start: Minutes;
  end: Minutes;
  allDay: boolean;
};

export type Schedule =
  | WeeklySchedule
  | RotationSchedule
  | AnnualSchedule
  | OnceSchedule;

export type ScheduleKind = Schedule["kind"];

export interface CalendarEvent {
  id: string;
  title?: string;
  status: EventStatus;
  schedule: Schedule;
}

export interface Person {
  id: string;
  originId: string;
  name: string;
  color: string;
  isSelf: boolean;
  visible: boolean;
  events: CalendarEvent[];
}

export interface AppData {
  version: 1;
  people: Person[];
}

export type CalendarView = "month" | "week" | "year";

export interface UiPreferences {
  view: CalendarView;
  focusDate: ISODate;
}

export interface SelectedSlot {
  date: ISODate;
  start: Minutes;
}

export type SlotState = "free" | "hard" | "maybe" | "busy";

export type CombinationKind =
  | "free"
  | "maybe"
  | "hard"
  | "mixed"
  | "blocked"
  | "none";

export interface SlotCombination {
  kind: CombinationKind;
  free: number;
  hard: number;
  maybe: number;
  busy: number;
  total: number;
}

export interface PersonDay {
  person: Person;
  date: ISODate;
  states: SlotState[];
  events: CalendarEvent[];
}

export interface DayAvailability {
  date: ISODate;
  slots: SlotCombination[];
  people: PersonDay[];
}

export interface AvailabilityWindow {
  start: Minutes;
  end: Minutes;
  kind: CombinationKind;
  combination: SlotCombination;
  score: number;
}

export interface SharedCalendarEvent {
  title?: string;
  status: EventStatus;
  schedule: Schedule;
}

export interface SharedCalendar {
  v: 1;
  id: string;
  /** Always present in new links. Optional to read old anonymous links. */
  name?: string;
  events: SharedCalendarEvent[];
}

export interface PersonDraft {
  name: string;
  color: string;
}

export interface EventDraft {
  title: string;
  status: EventStatus;
  schedule: Schedule;
}
