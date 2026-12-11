import { useMemo } from "react";
import type { ISODate, Person } from "../../types";
import {
  MONTHS,
  daysInMonth,
  formatLongDate,
  makeISODate,
  parseISODate,
  todayISO,
  weekdayIndex,
} from "../../lib/date";
import {
  bestWindowForDay,
  getDayAvailability,
} from "../../lib/availability";
import { cx } from "../ui/primitives";
import { IconInfo } from "../icons";
import { KIND_FILL_CLASS } from "./availabilityVisual";

interface YearViewProps {
  year: number;
  focusDate: ISODate;
  visiblePeople: Person[];
  onOpenMonth: (month: number) => void;
}

export function YearView({
  year,
  focusDate,
  visiblePeople,
  onOpenMonth,
}: YearViewProps) {
  const today = todayISO();
  const focusParts = parseISODate(focusDate);
  const months = useMemo(
    () =>
      MONTHS.map((name, month) => {
        const offset = weekdayIndex(makeISODate(year, month, 1));
        const total = daysInMonth(year, month);
        const days = Array.from({ length: offset + total }, (_, index) => {
          if (index < offset) return null;
          const date = makeISODate(year, month, index - offset + 1);
          const availability = getDayAvailability(visiblePeople, date);
          const window = bestWindowForDay(availability);
          const hasVisiblePeople = availability.slots.some(
            (slot) => slot.total > 0,
          );
          const kind = !hasVisiblePeople
            ? "none"
            : (window?.kind ?? "blocked");
          return { date, kind };
        });
        return { name, month, days };
      }),
    [year, visiblePeople],
  );

  return (
    <div className="year-view">
      <div className="year-intro">
        <IconInfo size={14} />
        <span>
          Cada punto marca el mejor momento del día del grupo visible. Tocá un
          mes para verlo en detalle.
        </span>
      </div>

      <div className="year-grid">
        {months.map(({ name, month, days }) => {
          const isCurrent =
            focusParts?.year === year && focusParts.month === month;
          return (
            <button
              key={month}
              type="button"
              className={cx(
                "year-month",
                isCurrent && "year-month--current",
              )}
              aria-label={`Abrir ${name} de ${year}`}
              onClick={() => onOpenMonth(month)}
            >
              <span className="year-month__head">
                <span className="year-month__name">{name}</span>
                {isCurrent ? (
                  <span className="year-month__current">Actual</span>
                ) : null}
              </span>

              <span className="year-mini" aria-hidden="true">
                {days.map((day, index) =>
                  day ? (
                    <span
                      key={day.date}
                      className={cx(
                        "year-mini__day",
                        KIND_FILL_CLASS[day.kind],
                        day.date === today && "year-mini__day--today",
                      )}
                      title={formatLongDate(day.date)}
                    >
                      {Number(day.date.slice(8, 10))}
                    </span>
                  ) : (
                    <span
                      key={`blank-${index}`}
                      className="year-mini__day year-mini__day--blank"
                    />
                  ),
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
