import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import type { ISODate, Person, SelectedSlot } from "../../types";
import {
  SLOTS_PER_DAY,
  SLOT_MINUTES,
  WEEKDAYS_SHORT,
  formatLongDate,
  formatTime,
  getWeekDates,
  startOfWeekISO,
  todayISO,
  weekdayIndex,
} from "../../lib/date";
import {
  combinationDescription,
  getDayAvailability,
  slotTimeLabel,
} from "../../lib/availability";
import { cx } from "../ui/primitives";
import { KIND_FILL_CLASS } from "./availabilityVisual";

const DEFAULT_SLOT = 16;
const ROW_HEIGHT = 26;

interface ActiveCell {
  day: number;
  slot: number;
}

interface WeekViewProps {
  focusDate: ISODate;
  visiblePeople: Person[];
  selectedDate: ISODate;
  selectedSlot: SelectedSlot | null;
  onSelectDate: (date: ISODate) => void;
  onSelectSlot: (slot: SelectedSlot) => void;
}

function resolveActive(
  weekDates: ISODate[],
  selectedDate: ISODate,
  selectedSlot: SelectedSlot | null,
  fallbackSlot: number,
): ActiveCell {
  if (selectedSlot) {
    const slotDay = weekDates.indexOf(selectedSlot.date);
    if (slotDay >= 0) {
      return {
        day: slotDay,
        slot: Math.max(
          0,
          Math.min(
            SLOTS_PER_DAY - 1,
            Math.floor(selectedSlot.start / SLOT_MINUTES),
          ),
        ),
      };
    }
  }
  const day = Math.max(0, weekDates.indexOf(selectedDate));
  return { day, slot: fallbackSlot };
}

export function WeekView({
  focusDate,
  visiblePeople,
  selectedDate,
  selectedSlot,
  onSelectDate,
  onSelectSlot,
}: WeekViewProps) {
  const weekStart = startOfWeekISO(focusDate);
  const weekDates = useMemo(() => getWeekDates(weekStart), [weekStart]);
  const days = useMemo(
    () =>
      weekDates.map((date) => ({
        date,
        availability: getDayAvailability(visiblePeople, date),
      })),
    [weekDates, visiblePeople],
  );

  const [active, setActive] = useState<ActiveCell>(() =>
    resolveActive(weekDates, selectedDate, selectedSlot, DEFAULT_SLOT),
  );
  const scrollRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActive((current) =>
      resolveActive(weekDates, selectedDate, selectedSlot, current.slot),
    );
  }, [weekStart, selectedDate, selectedSlot, weekDates]);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTop = DEFAULT_SLOT * ROW_HEIGHT;
  }, [weekStart]);

  const focusCell = (cell: ActiveCell) => {
    setActive(cell);
    const node = gridRef.current?.querySelector<HTMLButtonElement>(
      `[data-week-cell="${cell.day}-${cell.slot}"]`,
    );
    node?.focus();
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    day: number,
    slot: number,
  ) => {
    let nextDay = day;
    let nextSlot = slot;
    switch (event.key) {
      case "ArrowUp":
        nextSlot = slot - 1;
        break;
      case "ArrowDown":
        nextSlot = slot + 1;
        break;
      case "ArrowLeft":
        nextDay = day - 1;
        break;
      case "ArrowRight":
        nextDay = day + 1;
        break;
      case "Home":
        nextSlot = 0;
        break;
      case "End":
        nextSlot = SLOTS_PER_DAY - 1;
        break;
      default:
        return;
    }
    if (
      nextDay < 0 ||
      nextDay > 6 ||
      nextSlot < 0 ||
      nextSlot >= SLOTS_PER_DAY
    ) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    focusCell({ day: nextDay, slot: nextSlot });
  };

  return (
    <div className="week-view">
      <div className="week-scroll" ref={scrollRef}>
        <div
          className="week-grid"
          ref={gridRef}
          role="group"
          aria-label="Disponibilidad de la semana"
        >
          <div className="week-corner" aria-hidden="true">
            hora
          </div>

          {days.map(({ date }) => {
            const dayNumber = Number(date.slice(8, 10));
            return (
              <div
                key={date}
                className={cx(
                  "week-day-head",
                  date === selectedDate && "week-day-head--selected",
                  date === todayISO() && "week-day-head--today",
                )}
              >
                <button
                  type="button"
                  className="week-day-head__button"
                  aria-label={`Ver el detalle de ${formatLongDate(date)}`}
                  onClick={() => onSelectDate(date)}
                >
                  <span className="week-day-head__name">
                    {WEEKDAYS_SHORT[weekdayIndex(date)]}
                  </span>
                  <span className="week-day-head__num">{dayNumber}</span>
                </button>
              </div>
            );
          })}

          {Array.from({ length: SLOTS_PER_DAY }, (_, slot) => {
            const hourStart = slot % 2 === 0;
            return (
              <Fragment key={slot}>
                <div
                  className={cx("week-time", hourStart && "week-time--hour")}
                  aria-hidden="true"
                >
                  {hourStart ? formatTime(slot * 30) : ""}
                </div>

                {days.map(({ date, availability }, dayIndex) => {
                  const combination =
                    availability.slots[slot] ?? {
                      kind: "none" as const,
                      free: 0,
                      hard: 0,
                      maybe: 0,
                      busy: 0,
                      total: 0,
                    };
                  const isSelected =
                    selectedSlot?.date === date &&
                    Math.floor(selectedSlot.start / 30) === slot;
                  const isActive =
                    active.day === dayIndex && active.slot === slot;
                  return (
                    <button
                      key={`${date}-${slot}`}
                      type="button"
                      data-week-cell={`${dayIndex}-${slot}`}
                      tabIndex={isActive ? 0 : -1}
                      className={cx(
                        "week-cell",
                        hourStart && "week-cell--hour",
                        KIND_FILL_CLASS[combination.kind],
                        isSelected && "week-cell--selected",
                      )}
                      aria-label={`${formatLongDate(date)}, ${slotTimeLabel(slot)}. ${combinationDescription(combination)}.`}
                      aria-pressed={isSelected}
                      onFocus={() =>
                        setActive({ day: dayIndex, slot })
                      }
                      onClick={() =>
                        onSelectSlot({ date, start: slot * 30 })
                      }
                      onKeyDown={(event) =>
                        handleKeyDown(event, dayIndex, slot)
                      }
                    >
                      <span className="week-cell__count" aria-hidden="true">
                        {combination.total > 0
                          ? `${combination.free}/${combination.total}`
                          : "—"}
                      </span>
                    </button>
                  );
                })}
              </Fragment>
            );
          })}
        </div>
      </div>

      <div className="week-footnote">
        <span>
          Cada celda muestra cuántas personas están libres del total visible.
        </span>
        <span className="week-footnote__hint">
          Deslizá para ver más días. Tocá una celda para el detalle.
        </span>
      </div>
    </div>
  );
}
