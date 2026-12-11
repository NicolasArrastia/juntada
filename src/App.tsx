import { useCallback, useEffect, useRef, useState } from "react";
import type { Person, SharedCalendar } from "./types";
import { useAppData } from "./state/useAppData";
import { useUiState } from "./state/useUiState";
import { useImportRoute } from "./state/useImportRoute";
import { nextPersonColor } from "./lib/colors";
import {
  ToastRegion,
  type ToastMessage,
  type ToastTone,
} from "./components/ui/Toast";
import { AppView } from "./views/AppView";
import { ImportView } from "./views/ImportView";

export default function App() {
  const api = useAppData();
  const ui = useUiState();
  const { route, dismiss } = useImportRoute();
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastId = useRef(0);
  const saveWasFailing = useRef(false);

  const notify = useCallback((message: string, tone: ToastTone = "success") => {
    toastId.current += 1;
    setToast({ id: toastId.current, message, tone });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (api.saveFailed && !saveWasFailing.current) {
      notify(
        "No pudimos guardar los cambios. Revisá el espacio libre del navegador.",
        "error",
      );
    }
    saveWasFailing.current = api.saveFailed;
  }, [api.saveFailed, notify]);

  const handleAddImported = (
    calendar: SharedCalendar,
    name: string,
  ) => {
    const finalName = name.trim() || "Calendario";
    const color = nextPersonColor(api.data.people);
    api.importCalendar(calendar, finalName, color);
    dismiss();
    notify(`Agregamos el calendario de ${finalName}.`);
  };

  const handleUpdateImported = (
    person: Person,
    calendar: SharedCalendar,
  ) => {
    api.replaceImportedEvents(person.id, calendar);
    dismiss();
    notify(`Actualizamos las actividades de ${person.name}.`);
  };

  return (
    <>
      {route.kind === "none" ? (
        <AppView api={api} ui={ui} notify={notify} />
      ) : (
        <ImportView
          code={route.kind === "import" ? route.code : null}
          people={api.data.people}
          onAdd={handleAddImported}
          onUpdate={handleUpdateImported}
          onDismiss={dismiss}
        />
      )}

      <ToastRegion toast={toast} onDismiss={dismissToast} />
    </>
  );
}
