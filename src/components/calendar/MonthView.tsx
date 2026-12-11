import { useMemo } from "react";
import type { ISODate, Person } from "../../types";
import {
  formatLongDate,
  isSameMonth,
  monthMatrix,
  todayISO,
  WEEKDAYS_SHORT,
} from "../../lib/date";
import {
  combinationForBlock,
  dayAriaDescription,
  getDayAvailability,
} from "../../lib/availability";
import { cx } from "../ui/primitives";
import { KIND_FILL_CLASS } from "./availabilityVisual";

const BLOCKS_PER_DAY = 8;
const BLOCK_SIZE = 6;

interface MonthViewProps {
  year: number;
  month: number;
  visiblePeople: Person[];
  selectedDate: ISODate | null;
  onSelectDate: (date: ISODate) => void;
}

export function MonthView({
  year,
  month,
  visiblePeople,
  selectedDate,
  onSelectDate,
}: MonthViewProps) {
  const today = todayISO();
  const days = useMemo(
    () =>
      monthMatrix(year, month).map((date) => ({
        date,
        availability: getDayAvailability(visiblePeople, date),
      })),
    [year, month, visiblePeople],
  );

  return (
    <div className="month-view">
      <div className="month-weekdays" aria-hidden="true">
        {WEEKDAYS_SHORT.map((weekday) => (
          <span className="month-weekday" key={weekday}>
            {weekday}
          </span>
        ))}
      </div>

      <div className="month-grid" role="group" aria-label="Días del mes">
        {days.map(({ date, availability }) => {
          const visible = isSameMonth(date, year, month);
          const blocks = Array.from({ length: BLOCKS_PER_DAY }, (_, index) =>
            combinationForBlock(availability, index * BLOCK_SIZE, BLOCK_SIZE),
          );
          return (
            <button
              key={date}
              type="button"
              className={cx(
                "month-day",
                !visible && "month-day--outside",
                date === today && "month-day--today",
                date === selectedDate && "month-day--selected",
              )}
              aria-label={`${formatLongDate(date)}. ${dayAriaDescription(availability)}.`}
              aria-pressed={date === selectedDate}
              onClick={() => onSelectDate(date)}
            >
              <span className="month-day__top">
                <span className="month-day__num">
                  {Number(date.slice(8, 10))}
                </span>
              </span>

              <span className="month-day__strip" aria-hidden="true">
                {blocks.map((kind, index) => (
                  <span
                    key={index}
                    className={cx(
                      "month-strip__block",
                      KIND_FILL_CLASS[kind],
                    )}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
