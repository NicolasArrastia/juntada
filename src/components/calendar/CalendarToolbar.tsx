import type { CalendarView, ISODate } from "../../types";
import {
  formatMonthYear,
  formatWeekRange,
  parseISODate,
  startOfWeekISO,
} from "../../lib/date";
import { Button, IconButton, SegmentedControl } from "../ui/primitives";
import {
  IconChevronLeft,
  IconChevronRight,
  IconUsers,
} from "../icons";
import { Legend } from "./Legend";

const VIEW_OPTIONS: Array<{ value: CalendarView; label: string }> = [
  { value: "month", label: "Mes" },
  { value: "week", label: "Semana" },
  { value: "year", label: "Año" },
];

function titleFor(view: CalendarView, focusDate: ISODate): string {
  switch (view) {
    case "week":
      return formatWeekRange(startOfWeekISO(focusDate));
    case "year": {
      const parts = parseISODate(focusDate);
      return parts ? String(parts.year) : "Año";
    }
    case "month":
    default:
      return formatMonthYear(focusDate);
  }
}

function stepLabel(view: CalendarView, direction: "prev" | "next"): string {
  const amount =
    direction === "prev" ? "anterior" : "siguiente";
  switch (view) {
    case "week":
      return `Semana ${amount}`;
    case "year":
      return `Año ${amount}`;
    case "month":
    default:
      return `Mes ${amount}`;
  }
}

interface CalendarToolbarProps {
  view: CalendarView;
  focusDate: ISODate;
  visibleCount: number;
  totalCount: number;
  onViewChange: (view: CalendarView) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onOpenPeople: () => void;
}

export function CalendarToolbar({
  view,
  focusDate,
  visibleCount,
  totalCount,
  onViewChange,
  onPrev,
  onNext,
  onToday,
  onOpenPeople,
}: CalendarToolbarProps) {
  return (
    <div className="cal-toolbar">
      <div className="cal-toolbar__main">
        <div className="cal-title-group">
          <h1 className="cal-title" title={titleFor(view, focusDate)}>
            {titleFor(view, focusDate)}
          </h1>
          <div className="cal-nav">
            <IconButton
              label={stepLabel(view, "prev")}
              size="sm"
              onClick={onPrev}
            >
              <IconChevronLeft size={17} />
            </IconButton>
            <button
              type="button"
              className="cal-nav__today"
              onClick={onToday}
            >
              Hoy
            </button>
            <IconButton
              label={stepLabel(view, "next")}
              size="sm"
              onClick={onNext}
            >
              <IconChevronRight size={17} />
            </IconButton>
          </div>
        </div>

        <div className="cal-toolbar__right">
          <SegmentedControl
            value={view}
            options={VIEW_OPTIONS}
            onChange={onViewChange}
            label="Vista del calendario"
          />
          <Button
            variant="secondary"
            size="sm"
            className="people-trigger"
            aria-label={`Abrir personas. ${visibleCount} de ${totalCount} visibles`}
            onClick={onOpenPeople}
          >
            <IconUsers size={15} />
            Personas
            <span className="people-trigger__count">
              {visibleCount}/{totalCount}
            </span>
          </Button>
        </div>
      </div>

      <div className="cal-toolbar__legend">
        <Legend />
      </div>
    </div>
  );
}
