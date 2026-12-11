import { useMemo } from "react";
import type {
  CalendarEvent,
  ISODate,
  Person,
  SelectedSlot,
  SlotState,
} from "../../types";
import {
  formatLongDate,
  plural,
} from "../../lib/date";
import {
  bestWindowForDay,
  bestWindows,
  combinationDescription,
  combinationForPersonAtSlot,
  combinationLabel,
  getDayAvailability,
  personEventsAtSlot,
  slotTimeLabel,
  windowLabel,
} from "../../lib/availability";
import {
  STATUS_META,
  eventTitle,
  joinNatural,
  scheduleTimeLabelForDate,
} from "../../lib/events";
import { Avatar, Button, IconButton, cx } from "../ui/primitives";
import {
  IconChevronLeft,
  IconChevronRight,
  IconClose,
  IconPlus,
} from "../icons";
import { KIND_FILL_CLASS } from "./availabilityVisual";

const PERSON_STATE_LABEL: Record<SlotState, string> = {
  free: "Libre",
  maybe: STATUS_META.maybe.label,
  hard: STATUS_META.hard.label,
  busy: STATUS_META.busy.label,
};

function describeEvent(event: CalendarEvent, date: ISODate): string {
  return `${eventTitle(event)}, ${STATUS_META[event.status].label}, ${scheduleTimeLabelForDate(event.schedule, date)}`;
}

interface DayDetailProps {
  date: ISODate;
  visiblePeople: Person[];
  self: Person;
  selectedSlot: SelectedSlot | null;
  onSelectSlot: (slot: SelectedSlot) => void;
  onClearSlot: () => void;
  onPreviousDay: () => void;
  onNextDay: () => void;
  onAddEvent: (personId: string) => void;
}

export function DayDetail({
  date,
  visiblePeople,
  self,
  selectedSlot,
  onSelectSlot,
  onClearSlot,
  onPreviousDay,
  onNextDay,
  onAddEvent,
}: DayDetailProps) {
  const availability = useMemo(
    () => getDayAvailability(visiblePeople, date),
    [visiblePeople, date],
  );
  const windows = bestWindows(availability, 3);
  const best = bestWindowForDay(availability);
  const hasEvents = availability.people.some((day) => day.events.length > 0);

  const slotIndex =
    selectedSlot && selectedSlot.date === date
      ? Math.max(0, Math.min(47, Math.floor(selectedSlot.start / 30)))
      : null;
  const focusedCombination =
    slotIndex === null ? null : availability.slots[slotIndex] ?? null;

  return (
    <section className="day-detail" aria-label="Detalle del día">
      <div className="day-detail__head">
        <div className="day-detail__heading">
          <h2 className="day-detail__title">{formatLongDate(date)}</h2>
          <p className="day-detail__sub">
            {visiblePeople.length}{" "}
            {plural(
              visiblePeople.length,
              "persona visible",
              "personas visibles",
            )}
            .{" "}
            {focusedCombination && slotIndex !== null
              ? `Foco en ${slotTimeLabel(slotIndex)}. ${combinationDescription(focusedCombination)}.`
              : best
                ? `Mejor momento: ${windowLabel(best)}, ${combinationLabel(best.kind).toLowerCase()}.`
                : "No hay un horario en común para todo el grupo."}
          </p>
        </div>

        {focusedCombination && slotIndex !== null ? (
          <div className="day-detail__combo">
            <span
              className={cx(
                "legend__swatch",
                KIND_FILL_CLASS[focusedCombination.kind],
              )}
              aria-hidden="true"
            />
            {slotTimeLabel(slotIndex)}
            <span>{combinationLabel(focusedCombination.kind)}</span>
          </div>
        ) : null}

        <div className="day-detail__actions">
          <IconButton
            label="Día anterior"
            size="sm"
            bordered
            onClick={onPreviousDay}
          >
            <IconChevronLeft size={15} />
          </IconButton>
          <IconButton
            label="Día siguiente"
            size="sm"
            bordered
            onClick={onNextDay}
          >
            <IconChevronRight size={15} />
          </IconButton>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onAddEvent(self.id)}
          >
            <IconPlus size={14} />
            <span>Agregar plan</span>
          </Button>
          {focusedCombination ? (
            <Button variant="ghost" size="sm" onClick={onClearSlot}>
              <IconClose size={14} />
              <span>Quitar foco</span>
            </Button>
          ) : null}
        </div>
      </div>

      <div className="detail-columns">
        <section className="detail-section">
          <h3 className="detail-section__title">Mejores ventanas</h3>
          {windows.length > 0 ? (
            <div className="window-list">
              {windows.map((window) => (
                <button
                  key={`${window.start}-${window.kind}`}
                  type="button"
                  className="window-row"
                  aria-label={`Ver ${windowLabel(window)}. ${combinationDescription(window.combination)}.`}
                  onClick={() =>
                    onSelectSlot({ date, start: window.start })
                  }
                >
                  <span
                    className={cx(
                      "window-row__swatch",
                      KIND_FILL_CLASS[window.kind],
                    )}
                    aria-hidden="true"
                  />
                  <span className="window-row__time">
                    {windowLabel(window)}
                  </span>
                  <span className="window-row__label">
                    {combinationLabel(window.kind)}
                  </span>
                  <span className="window-row__count">
                    {window.combination.free}/{window.combination.total}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="detail-empty">
              No hay una ventana sin bloqueos para este día.
            </div>
          )}
        </section>

        {focusedCombination && slotIndex !== null ? (
          <section className="detail-section">
            <h3 className="detail-section__title">En este horario</h3>
            <div className="focus-card">
              <div className="focus-card__head">
                <span
                  className={cx(
                    "window-row__swatch",
                    KIND_FILL_CLASS[focusedCombination.kind],
                  )}
                  aria-hidden="true"
                />
                <span className="focus-card__time">
                  {slotTimeLabel(slotIndex)}
                </span>
                <span className="badge">
                  {combinationLabel(focusedCombination.kind)}
                </span>
              </div>
              <p className="focus-card__desc">
                {combinationDescription(focusedCombination)}
              </p>

              <div className="focus-person-list">
                {availability.people.map((personDay) => {
                  const state = combinationForPersonAtSlot(
                    personDay,
                    slotIndex,
                  );
                  const events = personEventsAtSlot(personDay, slotIndex);
                  return (
                    <div
                      className="focus-person"
                      key={personDay.person.id}
                    >
                      <Avatar
                        name={personDay.person.name}
                        color={personDay.person.color}
                        size="sm"
                      />
                      <div className="focus-person__name">
                        {personDay.person.name}
                        <div className="focus-person__events">
                          {events.length > 0
                            ? joinNatural(
                                events.map((event) =>
                                  describeEvent(event, availability.date),
                                ),
                              )
                            : "Sin actividades"}
                        </div>
                      </div>
                      <span className="focus-person__state">
                        {PERSON_STATE_LABEL[state]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        ) : (
          <section className="detail-section">
            <h3 className="detail-section__title">Planes del día</h3>
            {hasEvents ? (
              <div className="detail-person-list">
                {availability.people.map((personDay) => (
                  <div
                    className="detail-person"
                    key={personDay.person.id}
                  >
                    <Avatar
                      name={personDay.person.name}
                      color={personDay.person.color}
                      size="sm"
                    />
                    <div className="detail-person__text">
                      <div className="detail-person__name">
                        {personDay.person.name}
                      </div>
                      <div className="detail-person__events">
                        {personDay.events.length > 0 ? (
                          personDay.events.map((event) => (
                            <span
                              className="detail-event"
                              key={event.id}
                            >
                              {describeEvent(event, availability.date)}
                            </span>
                          ))
                        ) : (
                          <span className="detail-event">
                            Sin actividades
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="detail-empty">
                <span className="detail-empty__title">
                  Todo el día está libre
                </span>
                <span>
                  Nadie cargó actividades para este día. Podés sumar un plan
                  propio.
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onAddEvent(self.id)}
                >
                  <IconPlus size={14} />
                  Agregar actividad
                </Button>
              </div>
            )}
          </section>
        )}
      </div>
    </section>
  );
}
