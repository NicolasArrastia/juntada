import { useRef, useState } from "react";
import type {
  CalendarView,
  EventDraft,
  ISODate,
  Person,
  SelectedSlot,
} from "../types";
import type { AppDataApi } from "../state/useAppData";
import {
  addDaysISO,
  addMonthsISO,
  addYearsISO,
  makeISODate,
  parseISODate,
  plural,
  todayISO,
} from "../lib/date";
import { eventTitle } from "../lib/events";
import { nextPersonColor } from "../lib/colors";
import { Button, EmptyState, Logo } from "../components/ui/primitives";
import { ConfirmDialog, Modal } from "../components/ui/Modal";
import type { ToastTone } from "../components/ui/Toast";
import {
  IconLock,
  IconPlus,
  IconShare,
  IconUsers,
} from "../components/icons";
import { PeoplePanel } from "../components/people/PeoplePanel";
import { PersonEditor } from "../components/people/PersonEditor";
import { EventEditor } from "../components/people/EventEditor";
import { ShareSheet } from "../components/share/ShareSheet";
import { CalendarToolbar } from "../components/calendar/CalendarToolbar";
import { MonthView } from "../components/calendar/MonthView";
import { WeekView } from "../components/calendar/WeekView";
import { YearView } from "../components/calendar/YearView";
import { DayDetail } from "../components/calendar/DayDetail";

interface UiApi {
  view: CalendarView;
  focusDate: ISODate;
  setView: (view: CalendarView) => void;
  setFocusDate: (date: ISODate) => void;
}

type ModalState =
  | { kind: "add-person" }
  | { kind: "edit-person"; personId: string }
  | { kind: "add-event"; personId: string }
  | { kind: "edit-event"; personId: string; eventId: string }
  | { kind: "share"; personId?: string }
  | { kind: "people" }
  | { kind: "confirm-person"; personId: string }
  | { kind: "confirm-event"; personId: string; eventId: string }
  | { kind: "confirm-reset" };

interface AppViewProps {
  api: AppDataApi;
  ui: UiApi;
  notify: (message: string, tone?: ToastTone) => void;
}

export function AppView({ api, ui, notify }: AppViewProps) {
  const today = todayISO();
  const self =
    api.data.people.find((person) => person.isSelf) ??
    api.data.people[0] ??
    null;
  const visiblePeople = api.data.people.filter((person) => person.visible);
  const focusParts =
    parseISODate(ui.focusDate) ?? parseISODate(today) ?? {
      year: 2026,
      month: 0,
      day: 1,
    };

  const [selectedDate, setSelectedDate] = useState<ISODate>(ui.focusDate);
  const [selectedSlot, setSelectedSlot] = useState<SelectedSlot | null>(null);
  const [modals, setModals] = useState<ModalState[]>([]);
  const detailRef = useRef<HTMLDivElement>(null);

  if (!self) return null;

  const openModal = (modal: ModalState) => {
    setModals((current) => [...current, modal]);
  };

  const closeModal = () => {
    setModals((current) => current.slice(0, -1));
  };

  const closeAllModals = () => {
    setModals([]);
  };

  const replaceModal = (modal: ModalState) => {
    setModals((current) => [...current.slice(0, -1), modal]);
  };

  const revealDetail = () => {
    const node = detailRef.current;
    if (!node || !window.matchMedia("(max-width: 760px)").matches) return;
    const rect = node.getBoundingClientRect();
    if (rect.top > window.innerHeight - 72) {
      window.requestAnimationFrame(() => {
        node.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  };

  const goToDate = (date: ISODate, clearSlot = true) => {
    ui.setFocusDate(date);
    setSelectedDate(date);
    if (clearSlot) setSelectedSlot(null);
  };

  const step = (direction: 1 | -1) => {
    switch (ui.view) {
      case "week":
        goToDate(addDaysISO(ui.focusDate, direction * 7));
        break;
      case "year":
        goToDate(addYearsISO(ui.focusDate, direction));
        break;
      case "month":
      default:
        goToDate(addMonthsISO(ui.focusDate, direction));
        break;
    }
  };

  const handleSelectDate = (date: ISODate) => {
    goToDate(date);
    revealDetail();
  };

  const handleSelectSlot = (slot: SelectedSlot) => {
    setSelectedSlot(slot);
    setSelectedDate(slot.date);
    ui.setFocusDate(slot.date);
  };

  const handleDayStep = (direction: 1 | -1) => {
    goToDate(addDaysISO(selectedDate, direction));
    revealDetail();
  };

  const handleViewChange = (view: CalendarView) => {
    ui.setView(view);
    setSelectedSlot(null);
  };

  const handleToday = () => {
    goToDate(today);
  };

  const handleOpenMonth = (month: number) => {
    const first = makeISODate(focusParts.year, month, 1);
    ui.setView("month");
    goToDate(first);
  };

  const handleToggleVisible = (personId: string) => {
    const person = api.data.people.find((item) => item.id === personId);
    if (!person) return;
    api.updatePerson(personId, { visible: !person.visible });
  };

  const handleSavePerson = (
    person: Person | null,
    name: string,
    color: string,
  ) => {
    if (person) {
      api.updatePerson(person.id, { name, color });
      notify("Cambios guardados.");
    } else {
      api.addPerson({ name, color });
      notify(`${name} se sumó a tus personas.`);
    }
    closeModal();
  };

  const handleSaveEvent = (
    person: Person,
    eventId: string | null,
    draft: EventDraft,
  ) => {
    if (eventId) {
      api.updateEvent(person.id, eventId, draft);
      notify("Actividad actualizada.");
    } else {
      api.addEvent(person.id, draft);
      notify("Actividad agregada.");
    }
    closeModal();
  };

  const handleDeletePerson = (personId: string) => {
    const person = api.data.people.find((item) => item.id === personId);
    if (!person || person.isSelf) return;
    api.deletePerson(personId);
    notify(`${person.name} ya no está en tus personas.`);
    closeModal();
  };

  const handleDeleteEvent = (personId: string, eventId: string) => {
    const person = api.data.people.find((item) => item.id === personId);
    const event = person?.events.find((item) => item.id === eventId);
    if (!person || !event) return;
    api.deleteEvent(personId, eventId);
    notify(`Borramos ${eventTitle(event)} del calendario de ${person.name}.`);
    closeModal();
  };

  const handleReset = () => {
    api.resetAll();
    ui.setView("month");
    ui.setFocusDate(today);
    setSelectedDate(today);
    setSelectedSlot(null);
    closeAllModals();
    notify("Borramos todos los datos guardados en este navegador.", "info");
  };

  const renderModal = () => {
    const modal = modals[modals.length - 1];
    if (!modal) return null;

    switch (modal.kind) {
      case "add-person":
        return (
          <PersonEditor
            defaultColor={nextPersonColor(api.data.people)}
            onClose={closeModal}
            onSave={(name, color) =>
              handleSavePerson(null, name, color)
            }
          />
        );

      case "edit-person": {
        const person =
          api.data.people.find((item) => item.id === modal.personId) ?? null;
        if (!person) return null;
        return (
          <PersonEditor
            person={person}
            defaultColor={nextPersonColor(api.data.people)}
            onClose={closeModal}
            onSave={(name, color) =>
              handleSavePerson(person, name, color)
            }
          />
        );
      }

      case "add-event": {
        const person =
          api.data.people.find((item) => item.id === modal.personId) ?? null;
        if (!person) return null;
        return (
          <EventEditor
            person={person}
            onClose={closeModal}
            onSave={(draft) => handleSaveEvent(person, null, draft)}
          />
        );
      }

      case "edit-event": {
        const person =
          api.data.people.find((item) => item.id === modal.personId) ?? null;
        const event =
          person?.events.find((item) => item.id === modal.eventId) ?? null;
        if (!person || !event) return null;
        return (
          <EventEditor
            person={person}
            event={event}
            onClose={closeModal}
            onSave={(draft) => handleSaveEvent(person, event.id, draft)}
            onRequestDelete={() =>
              replaceModal({
                kind: "confirm-event",
                personId: person.id,
                eventId: event.id,
              })
            }
          />
        );
      }

      case "share":
        return (
          <ShareSheet
            people={api.data.people}
            initialPersonId={modal.personId}
            onClose={closeModal}
          />
        );

      case "people":
        return (
          <Modal
            title="Personas"
            description={`${visiblePeople.length} de ${api.data.people.length} visibles. Ocultá a alguien para sacarlo del cálculo.`}
            onClose={closeModal}
            footer={
              <Button variant="secondary" onClick={closeModal}>
                Listo
              </Button>
            }
          >
            <PeoplePanel
              inSheet
              people={api.data.people}
              visibleCount={visiblePeople.length}
              onAddPerson={() => openModal({ kind: "add-person" })}
              onToggleVisible={handleToggleVisible}
              onEditPerson={(personId) =>
                openModal({ kind: "edit-person", personId })
              }
              onAddEvent={(personId) =>
                openModal({ kind: "add-event", personId })
              }
              onEditEvent={(personId, event) =>
                openModal({
                  kind: "edit-event",
                  personId,
                  eventId: event.id,
                })
              }
              onDeletePerson={(personId) =>
                openModal({ kind: "confirm-person", personId })
              }
              onSharePerson={(personId) =>
                openModal({ kind: "share", personId })
              }
              onReset={() => openModal({ kind: "confirm-reset" })}
            />
          </Modal>
        );

      case "confirm-person": {
        const person =
          api.data.people.find((item) => item.id === modal.personId) ?? null;
        if (!person) return null;
        return (
          <ConfirmDialog
            title={`¿Eliminar a ${person.name}?`}
            description={
              <>
                <p>
                  <strong>{person.name}</strong> y sus{" "}
                  {person.events.length}{" "}
                  {plural(
                    person.events.length,
                    "actividad",
                    "actividades",
                  )}{" "}
                  se van a borrar de este navegador.
                </p>
                <p>Esta acción no se puede deshacer.</p>
              </>
            }
            confirmLabel="Eliminar persona"
            onConfirm={() => handleDeletePerson(person.id)}
            onClose={closeModal}
          />
        );
      }

      case "confirm-event": {
        const person =
          api.data.people.find((item) => item.id === modal.personId) ?? null;
        const event =
          person?.events.find((item) => item.id === modal.eventId) ?? null;
        if (!person || !event) return null;
        return (
          <ConfirmDialog
            title="¿Borrar la actividad?"
            description={
              <>
                <p>
                  <strong>{eventTitle(event)}</strong> se va a borrar del
                  calendario de {person.name}.
                </p>
                <p>Esta acción no se puede deshacer.</p>
              </>
            }
            confirmLabel="Borrar actividad"
            onConfirm={() => handleDeleteEvent(person.id, event.id)}
            onClose={closeModal}
          />
        );
      }

      case "confirm-reset":
        return (
          <ConfirmDialog
            title="¿Borrar todos los datos?"
            description={
              <>
                <p>
                  Se borran todas las personas, sus actividades y las
                  preferencias guardadas en este navegador.
                </p>
                <p>Esta acción no se puede deshacer.</p>
              </>
            }
            confirmLabel="Borrar todos los datos"
            onConfirm={handleReset}
            onClose={closeModal}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar__brand">
          <Logo />
        </div>
        <span className="topbar__privacy">
          <IconLock size={13} />
          Tus datos quedan en este navegador
        </span>
        <div className="topbar__actions">
          <Button
            variant="secondary"
            aria-label="Agregar persona"
            onClick={() => openModal({ kind: "add-person" })}
          >
            <IconPlus size={16} />
            <span className="topbar__add-label">Agregar persona</span>
          </Button>
          <Button
            variant="primary"
            aria-label="Compartir calendario"
            onClick={() => openModal({ kind: "share" })}
          >
            <IconShare size={16} />
            <span className="topbar__share-label">Compartir</span>
          </Button>
        </div>
      </header>

      <div className="app-layout">
        <main className="app-main">
          <div className="calendar-stack">
            <section
              className="calendar-sheet"
              aria-label="Calendario de disponibilidad"
            >
              <CalendarToolbar
                view={ui.view}
                focusDate={ui.focusDate}
                visibleCount={visiblePeople.length}
                totalCount={api.data.people.length}
                onViewChange={handleViewChange}
                onPrev={() => step(-1)}
                onNext={() => step(1)}
                onToday={handleToday}
                onOpenPeople={() => openModal({ kind: "people" })}
              />

              {visiblePeople.length === 0 ? (
                <EmptyState
                  icon={<IconUsers size={26} />}
                  title="No hay personas visibles"
                  text="Activá a alguien en el panel de personas para volver a cruzar horarios."
                  actions={
                    <Button
                      variant="secondary"
                      onClick={() => openModal({ kind: "people" })}
                    >
                      <IconUsers size={15} />
                      Ver personas
                    </Button>
                  }
                />
              ) : (
                <>
                  {ui.view === "month" ? (
                    <MonthView
                      year={focusParts.year}
                      month={focusParts.month}
                      visiblePeople={visiblePeople}
                      selectedDate={selectedDate}
                      onSelectDate={handleSelectDate}
                    />
                  ) : null}

                  {ui.view === "week" ? (
                    <WeekView
                      focusDate={ui.focusDate}
                      visiblePeople={visiblePeople}
                      selectedDate={selectedDate}
                      selectedSlot={selectedSlot}
                      onSelectDate={handleSelectDate}
                      onSelectSlot={handleSelectSlot}
                    />
                  ) : null}

                  {ui.view === "year" ? (
                    <YearView
                      year={focusParts.year}
                      focusDate={ui.focusDate}
                      visiblePeople={visiblePeople}
                      onOpenMonth={handleOpenMonth}
                    />
                  ) : null}

                  <div ref={detailRef}>
                    <DayDetail
                      date={selectedDate}
                      visiblePeople={visiblePeople}
                      self={self}
                      selectedSlot={selectedSlot}
                      onSelectSlot={handleSelectSlot}
                      onClearSlot={() => setSelectedSlot(null)}
                      onPreviousDay={() => handleDayStep(-1)}
                      onNextDay={() => handleDayStep(1)}
                      onAddEvent={(personId) =>
                        openModal({ kind: "add-event", personId })
                      }
                    />
                  </div>
                </>
              )}

              <p className="calendar-note">
                El calendario cruza solo a las personas visibles. Ocultar a
                alguien lo saca del cálculo y del detalle.
              </p>
            </section>
          </div>
        </main>

        <aside className="app-aside" aria-label="Personas">
          <PeoplePanel
            people={api.data.people}
            visibleCount={visiblePeople.length}
            onAddPerson={() => openModal({ kind: "add-person" })}
            onToggleVisible={handleToggleVisible}
            onEditPerson={(personId) =>
              openModal({ kind: "edit-person", personId })
            }
            onAddEvent={(personId) =>
              openModal({ kind: "add-event", personId })
            }
            onEditEvent={(personId, event) =>
              openModal({
                kind: "edit-event",
                personId,
                eventId: event.id,
              })
            }
            onDeletePerson={(personId) =>
              openModal({ kind: "confirm-person", personId })
            }
            onSharePerson={(personId) =>
              openModal({ kind: "share", personId })
            }
            onReset={() => openModal({ kind: "confirm-reset" })}
          />
        </aside>
      </div>

      <footer className="page-footer">
        <span>
          Sin cuentas ni servidores. Compartí un calendario con un link.
        </span>
      </footer>

      {renderModal()}
    </div>
  );
}
