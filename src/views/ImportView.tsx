import { useEffect, useMemo, useState } from "react";
import type { Person, SharedCalendar } from "../types";
import { describeSchedule } from "../lib/events";
import { nextPersonColor } from "../lib/colors";
import {
  decodeErrorMessage,
  decodeSharedCalendar,
} from "../lib/share";
import { plural } from "../lib/date";
import { Avatar, Button, Logo, StatusDot } from "../components/ui/primitives";
import {
  IconAlert,
  IconLink,
  IconLock,
} from "../components/icons";

interface ImportViewProps {
  code: string | null;
  people: Person[];
  onAdd: (calendar: SharedCalendar, name: string) => void;
  onUpdate: (person: Person, calendar: SharedCalendar) => void;
  onDismiss: () => void;
}

export function ImportView({
  code,
  people,
  onAdd,
  onUpdate,
  onDismiss,
}: ImportViewProps) {
  const decoded = useMemo(
    () =>
      code
        ? decodeSharedCalendar(code)
        : ({ ok: false, error: "empty" } as const),
    [code],
  );

  if (!decoded.ok) {
    return (
      <div className="import-shell">
        <header className="import-topbar">
          <Logo />
          <Button variant="ghost" size="sm" onClick={onDismiss}>
            Ir a mi calendario
          </Button>
        </header>
        <main className="import-main">
          <div className="import-hero">
            <span className="import-hero__kicker">
              <IconAlert size={15} />
              Link sin calendario
            </span>
            <h1 className="import-hero__title">
              No pudimos leer este link
            </h1>
            <p className="import-hero__text">
              {decodeErrorMessage(decoded.error)}
            </p>
          </div>
          <div className="import-error">
            <h2 className="import-error__title">El link está incompleto</h2>
            <p className="import-error__text">
              Pedile a la persona que lo envió que copie el link completo otra
              vez. También podés volver a tu calendario y seguir donde estabas.
            </p>
            <div className="import-actions">
              <Button variant="primary" onClick={onDismiss}>
                Ir a mi calendario
              </Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <ImportCalendar
      calendar={decoded.calendar}
      people={people}
      onAdd={onAdd}
      onUpdate={onUpdate}
      onDismiss={onDismiss}
    />
  );
}

interface ImportCalendarProps {
  calendar: SharedCalendar;
  people: Person[];
  onAdd: (calendar: SharedCalendar, name: string) => void;
  onUpdate: (person: Person, calendar: SharedCalendar) => void;
  onDismiss: () => void;
}

function ImportCalendar({
  calendar,
  people,
  onAdd,
  onUpdate,
  onDismiss,
}: ImportCalendarProps) {
  const existing =
    people.find((person) => person.originId === calendar.id) ?? null;
  const [name, setName] = useState(calendar.name ?? "");
  const anonymous = !calendar.name;
  const hasTitles = calendar.events.some(
    (event) => event.title !== undefined,
  );

  useEffect(() => {
    setName(calendar.name ?? "");
  }, [calendar]);

  const color = existing?.color ?? nextPersonColor(people);
  const displayName =
    name.trim() ||
    calendar.name ||
    (anonymous ? "Calendario sin nombres" : "Calendario");
  const samples = calendar.events.slice(0, 4);
  const remaining = calendar.events.length - samples.length;

  return (
    <div className="import-shell">
      <header className="import-topbar">
        <Logo />
        <Button variant="ghost" size="sm" onClick={onDismiss}>
          Ahora no
        </Button>
      </header>

      <main className="import-main">
        <div className="import-hero">
          <span className="import-hero__kicker">
            <IconLink size={15} />
            Te compartieron un calendario
          </span>
          <h1 className="import-hero__title">
            {anonymous
              ? "Sumá un calendario sin nombres"
              : `Sumá el calendario de ${calendar.name}`}
          </h1>
          <p className="import-hero__text">
            Los datos vienen dentro del link y quedan guardados en este
            navegador. Revisá la vista previa antes de agregarlo a tus personas.
          </p>
        </div>

        <section className="import-card" aria-label="Vista previa">
          <div className="import-card__head">
            <Avatar name={displayName} color={color} size="lg" />
            <div className="grow">
              <h2 className="import-card__title">{displayName}</h2>
              <p className="import-card__meta">
                {calendar.events.length}{" "}
                {plural(
                  calendar.events.length,
                  "actividad",
                  "actividades",
                )}
                .{" "}
                {anonymous
                  ? "Solo horarios y estados."
                  : hasTitles
                    ? "Incluye el nombre y los títulos."
                    : "Incluye el nombre, sin títulos de actividades."}
              </p>
            </div>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="import-name">
              Nombre en tu lista
            </label>
            <input
              id="import-name"
              className="input"
              value={name}
              maxLength={40}
              placeholder={calendar.name ?? "Calendario"}
              data-autofocus
              onChange={(event) => setName(event.target.value)}
            />
            <span className="field__hint">
              Podés cambiarlo. No modifica el nombre en el calendario de la otra
              persona.
            </span>
          </div>

          {anonymous ? (
            <div className="privacy-note">
              <IconLock size={15} />
              <span>
                Este link no incluye el nombre de la persona ni los títulos de
                sus actividades. Se importan solo los horarios y los estados.
              </span>
            </div>
          ) : hasTitles ? (
            <div className="privacy-note">
              <IconLink size={15} />
              <span>
                El nombre del calendario y los títulos viajan dentro del link.
                Si actualizás este calendario más adelante, se reemplazan sus
                actividades.
              </span>
            </div>
          ) : (
            <div className="privacy-note">
              <IconLock size={15} />
              <span>
                El link incluye el nombre del calendario, pero no los títulos de
                las actividades. Se importan solo los horarios y los estados.
              </span>
            </div>
          )}

          {calendar.events.length > 0 ? (
            <div>
              <div className="import-events">
                {samples.map((event, index) => (
                  <div className="import-event" key={index}>
                    <StatusDot status={event.status} />
                    <div>
                      <div className="import-event__title">
                        {event.title ?? "Actividad sin nombre"}
                      </div>
                      <div className="import-event__meta">
                        {describeSchedule(event.schedule)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {remaining > 0 ? (
                <p className="import-more">
                  Y {remaining}{" "}
                  {plural(remaining, "actividad más", "actividades más")}.
                </p>
              ) : null}
            </div>
          ) : (
            <div className="detail-empty">
              Este calendario todavía no tiene actividades. Se puede agregar
              igual.
            </div>
          )}

          {existing ? (
            <div className="import-warning">
              <IconAlert size={15} />
              <span>
                Ya tenés un calendario de {existing.name}. Si actualizás, sus
                actividades se reemplazan por las de este link. Conservás tu
                nombre, tu color y su visibilidad.
              </span>
            </div>
          ) : null}

          <div className="import-actions">
            {existing ? (
              <Button
                variant="primary"
                onClick={() => onUpdate(existing, calendar)}
              >
                Actualizar actividades
              </Button>
            ) : null}
            <Button
              variant={existing ? "secondary" : "primary"}
              onClick={() =>
                onAdd(calendar, name.trim() || calendar.name || "Calendario")
              }
            >
              {existing
                ? "Agregar como persona nueva"
                : "Agregar a mis personas"}
            </Button>
            <Button variant="ghost" onClick={onDismiss}>
              Ahora no
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
