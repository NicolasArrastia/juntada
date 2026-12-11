import { useState } from "react";
import type { CalendarEvent, Person } from "../../types";
import { compareByStart, describeSchedule, eventTitle } from "../../lib/events";
import { plural } from "../../lib/date";
import {
  Avatar,
  Badge,
  Button,
  IconButton,
  StatusDot,
  Switch,
  cx,
} from "../ui/primitives";
import {
  IconChevronDown,
  IconPencil,
  IconPlus,
  IconShare,
  IconTrash,
} from "../icons";

interface PersonCardProps {
  person: Person;
  onToggleVisible: () => void;
  onEditPerson: () => void;
  onAddEvent: () => void;
  onEditEvent: (event: CalendarEvent) => void;
  onDeletePerson: () => void;
  onShare: () => void;
}

export function PersonCard({
  person,
  onToggleVisible,
  onEditPerson,
  onAddEvent,
  onEditEvent,
  onDeletePerson,
  onShare,
}: PersonCardProps) {
  const [expanded, setExpanded] = useState(person.isSelf);
  const sortedEvents = [...person.events].sort(compareByStart);
  const countLabel =
    person.events.length === 0
      ? "Sin actividades"
      : `${person.events.length} ${plural(person.events.length, "actividad", "actividades")}`;

  return (
    <article
      className={cx(
        "person-card",
        !person.visible && "person-card--hidden",
      )}
    >
      <div className="person-card__head">
        <button
          type="button"
          className="person-card__identity"
          aria-expanded={expanded}
          aria-label={`${expanded ? "Ocultar" : "Mostrar"} actividades de ${person.name}`}
          onClick={() => setExpanded((current) => !current)}
        >
          <Avatar name={person.name} color={person.color} />
          <span className="person-card__text">
            <span className="person-card__name">
              <span>{person.name}</span>
              {person.isSelf ? <Badge tone="self">Vos</Badge> : null}
            </span>
            <span className="person-card__meta">{countLabel}</span>
          </span>
          <IconChevronDown
            size={14}
            className={cx(
              "person-card__chevron",
              expanded && "person-card__chevron--open",
            )}
          />
        </button>
        <div className="person-card__visibility">
          <span className="person-card__visibility-label">
            {person.visible ? "Visible" : "Oculta"}
          </span>
          <Switch
            checked={person.visible}
            onChange={onToggleVisible}
            label={`${person.visible ? "Ocultar" : "Mostrar"} a ${person.name} en el calendario`}
          />
        </div>
      </div>

      {expanded ? (
        <div className="person-card__body">
          <div className="person-card__actions">
            <Button variant="secondary" size="sm" onClick={onAddEvent}>
              <IconPlus size={14} />
              Agregar actividad
            </Button>
            <IconButton
              label={`Compartir el calendario de ${person.name}`}
              size="sm"
              bordered
              onClick={onShare}
            >
              <IconShare size={15} />
            </IconButton>
            <IconButton
              label={`Editar a ${person.name}`}
              size="sm"
              bordered
              onClick={onEditPerson}
            >
              <IconPencil size={15} />
            </IconButton>
          </div>

          {sortedEvents.length > 0 ? (
            <div className="event-list">
              {sortedEvents.map((event) => (
                <button
                  key={event.id}
                  type="button"
                  className="event-row"
                  aria-label={`Editar ${eventTitle(event)}. ${describeSchedule(event.schedule)}`}
                  onClick={() => onEditEvent(event)}
                >
                  <StatusDot status={event.status} />
                  <span className="event-row__text">
                    <span className="event-row__title">
                      {eventTitle(event)}
                    </span>
                    <span className="event-row__meta">
                      {describeSchedule(event.schedule)}
                    </span>
                  </span>
                  <IconPencil
                    size={13}
                    className="event-row__pencil"
                  />
                </button>
              ))}
            </div>
          ) : (
            <p className="person-card__empty">
              Todavía no hay actividades. Agregá una para que se vea su
              disponibilidad.
            </p>
          )}

          {!person.isSelf ? (
            <div className="person-card__danger">
              <Button
                variant="danger-ghost"
                size="sm"
                onClick={onDeletePerson}
              >
                <IconTrash size={14} />
                Eliminar persona
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
