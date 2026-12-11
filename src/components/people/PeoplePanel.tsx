import type { CalendarEvent, Person } from "../../types";
import { Button } from "../ui/primitives";
import { IconLock, IconPlus } from "../icons";
import { PersonCard } from "./PersonCard";

interface PeoplePanelProps {
  people: Person[];
  visibleCount: number;
  onAddPerson: () => void;
  onToggleVisible: (personId: string) => void;
  onEditPerson: (personId: string) => void;
  onAddEvent: (personId: string) => void;
  onEditEvent: (personId: string, event: CalendarEvent) => void;
  onDeletePerson: (personId: string) => void;
  onSharePerson: (personId: string) => void;
  onReset: () => void;
  inSheet?: boolean;
}

export function PeoplePanel({
  people,
  visibleCount,
  onAddPerson,
  onToggleVisible,
  onEditPerson,
  onAddEvent,
  onEditEvent,
  onDeletePerson,
  onSharePerson,
  onReset,
  inSheet = false,
}: PeoplePanelProps) {
  return (
    <section
      className={`people-panel${inSheet ? " people-panel--sheet" : ""}`}
      aria-label="Personas"
    >
      {!inSheet ? (
        <header className="people-panel__head">
          <h2 className="people-panel__title">Personas</h2>
          <span className="people-panel__sub">
            {visibleCount} de {people.length} visibles
          </span>
        </header>
      ) : null}

      <div className="people-panel__list">
        {people.map((person) => (
          <PersonCard
            key={person.id}
            person={person}
            onToggleVisible={() => onToggleVisible(person.id)}
            onEditPerson={() => onEditPerson(person.id)}
            onAddEvent={() => onAddEvent(person.id)}
            onEditEvent={(event) => onEditEvent(person.id, event)}
            onDeletePerson={() => onDeletePerson(person.id)}
            onShare={() => onSharePerson(person.id)}
          />
        ))}
      </div>

      <div className="people-panel__add">
        <Button variant="secondary" block onClick={onAddPerson}>
          <IconPlus size={16} />
          Agregar persona
        </Button>
      </div>

      <footer className="people-panel__footer">
        <span className="people-panel__data-note">
          <IconLock size={12} />
          Tus datos quedan guardados solo en este navegador.
        </span>
        <button
          type="button"
          className="people-panel__reset"
          onClick={onReset}
        >
          Borrar todos los datos
        </button>
      </footer>
    </section>
  );
}
