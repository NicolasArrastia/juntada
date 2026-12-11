import type { AppData, CalendarView, Person, UiPreferences } from "../types";
import { nextPersonColor } from "./colors";
import { isValidISODate, todayISO } from "./date";
import { newId } from "./id";
import { sanitizeAppData } from "./validation";

export const DATA_KEY = "juntada.data.v1";
export const UI_KEY = "juntada.ui.v1";

const VIEWS: CalendarView[] = ["month", "week", "year"];

export function createInitialData(): AppData {
  const id = newId();
  const self: Person = {
    id,
    originId: id,
    name: "Yo",
    color: nextPersonColor([]),
    isSelf: true,
    visible: true,
    events: [],
  };
  return { version: 1, people: [self] };
}

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function loadAppData(): AppData {
  if (typeof window === "undefined") return createInitialData();
  const raw = readStorage(DATA_KEY);
  if (!raw) return createInitialData();
  try {
    const parsed: unknown = JSON.parse(raw);
    const data = sanitizeAppData(parsed);
    return data ?? createInitialData();
  } catch {
    return createInitialData();
  }
}

export function saveAppData(data: AppData): boolean {
  try {
    window.localStorage.setItem(DATA_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function loadUiPreferences(): UiPreferences {
  const fallback: UiPreferences = { view: "month", focusDate: todayISO() };
  if (typeof window === "undefined") return fallback;
  const raw = readStorage(UI_KEY);
  if (!raw) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return fallback;
    const record = parsed as Record<string, unknown>;
    const view =
      typeof record.view === "string" &&
      VIEWS.includes(record.view as CalendarView)
        ? (record.view as CalendarView)
        : fallback.view;
    const focusDate =
      typeof record.focusDate === "string" && isValidISODate(record.focusDate)
        ? record.focusDate
        : fallback.focusDate;
    return { view, focusDate };
  } catch {
    return fallback;
  }
}

export function saveUiPreferences(preferences: UiPreferences): void {
  try {
    window.localStorage.setItem(UI_KEY, JSON.stringify(preferences));
  } catch {
    // UI preferences are non-critical.
  }
}

export function clearAppStorage(): void {
  try {
    window.localStorage.removeItem(DATA_KEY);
    window.localStorage.removeItem(UI_KEY);
  } catch {
    // Nothing else to do.
  }
}
