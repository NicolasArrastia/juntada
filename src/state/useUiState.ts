import { useEffect, useState } from "react";
import type { CalendarView } from "../types";
import { loadUiPreferences, saveUiPreferences } from "../lib/storage";

export function useUiState() {
  const [preferences, setPreferences] = useState(loadUiPreferences);

  useEffect(() => {
    saveUiPreferences(preferences);
  }, [preferences]);

  const setView = (view: CalendarView) => {
    setPreferences((current) => ({ ...current, view }));
  };

  const setFocusDate = (focusDate: string) => {
    setPreferences((current) => ({ ...current, focusDate }));
  };

  return {
    view: preferences.view,
    focusDate: preferences.focusDate,
    setView,
    setFocusDate,
  };
}
