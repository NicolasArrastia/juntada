import { useId, useState, type FormEvent } from "react";
import type {
  CalendarEvent,
  EventDraft,
  EventStatus,
  Minutes,
  Person,
  Schedule,
  ScheduleKind,
  TimeRange,
} from "../../types";
import {
  MONTHS,
  WEEKDAYS,
  WEEKDAYS_MIN,
  addDaysISO,
  capitalize,
  daysInMonth,
  isValidISODate,
  todayISO,
  weekdayIndex,
} from "../../lib/date";
import {
  SCHEDULE_KIND_LABEL,
  STATUS_META,
  describeSchedule,
  normalizeTimeRanges,
  sameTimeRanges,
  weeklyBaseRanges,
} from "../../lib/events";
import {
  DateField,
  DayPicker,
  Field,
  SelectField,
  Stepper,
  TimeField,
} from "../ui/fields";
import {
  Button,
  IconButton,
  SegmentedControl,
  StatusDot,
  Switch,
  cx,
} from "../ui/primitives";
import { Modal } from "../ui/Modal";
import { IconClose, IconPlus, IconTrash } from "../icons";

const STATUS_ORDER: EventStatus[] = ["busy", "hard", "maybe"];
const MAX_WEEKLY_RANGES = 6;

function cloneTimeRanges(ranges: TimeRange[]): TimeRange[] {
  return ranges.map((range) => ({ start: range.start, end: range.end }));
}

function cloneDayRanges(
  source?: Partial<Record<number, TimeRange[]>>,
): Partial<Record<number, TimeRange[]>> {
  const result: Partial<Record<number, TimeRange[]>> = {};
  if (!source) return result;
  for (const [day, ranges] of Object.entries(source)) {
    if (ranges && ranges.length > 0) {
      result[Number(day)] = cloneTimeRanges(ranges);
    }
  }
  return result;
}

function nextTimeRange(ranges: TimeRange[]): TimeRange {
  const last = ranges[ranges.length - 1];
  if (!last) return { start: 540, end: 1080 };
  const start = Math.min(last.end, 1380);
  return { start, end: Math.min(start + 120, 1440) };
}

interface RangeListEditorProps {
  ranges: TimeRange[];
  onChange: (ranges: TimeRange[]) => void;
  label: string;
  showErrors: boolean;
}

function RangeListEditor({
  ranges,
  onChange,
  label,
  showErrors,
}: RangeListEditorProps) {
  const invalid =
    ranges.length === 0 || ranges.some((range) => range.end <= range.start);

  const updateRange = (index: number, patch: Partial<TimeRange>) => {
    onChange(
      ranges.map((range, rangeIndex) =>
        rangeIndex === index ? { ...range, ...patch } : range,
      ),
    );
  };

  return (
    <div className="range-editor">
      <div className="range-list">
        {ranges.map((range, index) => (
          <div className="range-row" key={`${label}-${index}`}>
            <Field label="Desde" labelAsGroup>
              <TimeField
                label={`${label}: inicio del tramo ${index + 1}`}
                value={range.start}
                onChange={(start) => updateRange(index, { start })}
              />
            </Field>
            <span className="range-row__join" aria-hidden="true">
              a
            </span>
            <Field label="Hasta" labelAsGroup>
              <TimeField
                label={`${label}: fin del tramo ${index + 1}`}
                value={range.end}
                onChange={(end) => updateRange(index, { end })}
                allow24
              />
            </Field>
            {ranges.length > 1 ? (
              <IconButton
                label={`Quitar tramo ${index + 1} de ${label}`}
                size="sm"
                bordered
                className="range-row__remove"
                onClick={() =>
                  onChange(ranges.filter((_, rangeIndex) => rangeIndex !== index))
                }
              >
                <IconClose size={14} />
              </IconButton>
            ) : (
              <span className="range-row__remove-spacer" aria-hidden="true" />
            )}
          </div>
        ))}
      </div>

      <div className="range-editor__actions">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onChange([...ranges, nextTimeRange(ranges)])}
          disabled={ranges.length >= MAX_WEEKLY_RANGES}
        >
          <IconPlus size={14} />
          Agregar corte
        </Button>
        <span className="range-editor__hint">
          Sumá otro tramo para horarios cortados.
        </span>
      </div>

      {showErrors && invalid ? (
        <span className="field__error" role="alert">
          Cada tramo necesita un fin posterior al inicio.
        </span>
      ) : null}
    </div>
  );
}
const SCHEDULE_ORDER: ScheduleKind[] = [
  "weekly",
  "rotation",
  "annual",
  "once",
];

const SCHEDULE_OPTIONS = SCHEDULE_ORDER.map((kind) => ({
  value: kind,
  label: SCHEDULE_KIND_LABEL[kind],
}));

interface EventEditorProps {
  person: Person;
  event?: CalendarEvent;
  onClose: () => void;
  onSave: (draft: EventDraft) => void;
  onRequestDelete?: () => void;
}

export function EventEditor({
  person,
  event,
  onClose,
  onSave,
  onRequestDelete,
}: EventEditorProps) {
  const formId = useId();
  const today = todayISO();
  const schedule = event?.schedule;
  const isEditing = Boolean(event);

  const initialWeekly = schedule?.kind === "weekly" ? schedule : null;
  const initialWeeklyRanges = initialWeekly
    ? weeklyBaseRanges(initialWeekly)
    : null;
  const initialDayRanges = cloneDayRanges(initialWeekly?.dayRanges);
  const initialOverrideDays = Object.keys(initialDayRanges)
    .map(Number)
    .sort((a, b) => a - b);
  const initialOverrideDay =
    initialOverrideDays.find((day) =>
      (initialWeekly?.days ?? []).includes(day),
    ) ?? null;

  const [title, setTitle] = useState(event?.title ?? "");
  const [status, setStatus] = useState<EventStatus>(event?.status ?? "busy");
  const [kind, setKind] = useState<ScheduleKind>(schedule?.kind ?? "weekly");
  const [allDay, setAllDay] = useState(schedule?.allDay ?? false);
  const [start, setStart] = useState<Minutes>(schedule?.start ?? 540);
  const [end, setEnd] = useState<Minutes>(schedule?.end ?? 1080);
  const [weeklyRanges, setWeeklyRanges] = useState<TimeRange[]>(
    () =>
      initialWeeklyRanges ?? [
        { start: schedule?.start ?? 540, end: schedule?.end ?? 1080 },
      ],
  );
  const [dayRanges, setDayRanges] =
    useState<Partial<Record<number, TimeRange[]>>>(initialDayRanges);
  const [overrideEnabled, setOverrideEnabled] = useState(
    initialOverrideDay !== null,
  );
  const [overrideDay, setOverrideDay] = useState<number | null>(
    initialOverrideDay,
  );

  const [weeklyDays, setWeeklyDays] = useState<number[]>(
    schedule?.kind === "weekly" ? schedule.days : [weekdayIndex(today)],
  );
  const [rotationAnchor, setRotationAnchor] = useState(
    schedule?.kind === "rotation" ? schedule.anchor : today,
  );
  const [onDays, setOnDays] = useState(
    schedule?.kind === "rotation" ? schedule.onDays : 2,
  );
  const [offDays, setOffDays] = useState(
    schedule?.kind === "rotation" ? schedule.offDays : 2,
  );

  const initialAnnual = schedule?.kind === "annual" ? schedule : null;
  const todayParts = today.split("-").map(Number);
  const [annualMonth, setAnnualMonth] = useState(
    initialAnnual?.month ?? (todayParts[1] ?? 1) - 1,
  );
  const [annualDay, setAnnualDay] = useState(
    initialAnnual?.day ?? todayParts[2] ?? 1,
  );

  const initialOnce = schedule?.kind === "once" ? schedule : null;
  const [onceStart, setOnceStart] = useState(initialOnce?.startDate ?? today);
  const [onceEnd, setOnceEnd] = useState(initialOnce?.endDate ?? today);
  const [multiDay, setMultiDay] = useState(
    initialOnce ? initialOnce.startDate !== initialOnce.endDate : false,
  );

  const [showErrors, setShowErrors] = useState(false);

  const weeklyRangesInvalid =
    kind === "weekly" &&
    !allDay &&
    (weeklyRanges.length === 0 ||
      weeklyRanges.some((range) => range.end <= range.start));
  const weeklyOverridesInvalid =
    kind === "weekly" &&
    !allDay &&
    overrideEnabled &&
    Object.values(dayRanges).some(
      (ranges) =>
        !ranges ||
        ranges.length === 0 ||
        ranges.some((range) => range.end <= range.start),
    );
  const timeInvalid =
    !allDay &&
    (kind === "weekly"
      ? weeklyRangesInvalid || weeklyOverridesInvalid
      : end <= start);
  const daysInvalid = kind === "weekly" && weeklyDays.length === 0;
  const rotationDateInvalid =
    kind === "rotation" && !isValidISODate(rotationAnchor);
  const onceDateInvalid =
    kind === "once" &&
    (!isValidISODate(onceStart) ||
      !isValidISODate(onceEnd) ||
      onceEnd < onceStart);
  const formInvalid =
    timeInvalid || daysInvalid || rotationDateInvalid || onceDateInvalid;

  const buildSchedule = (): Schedule | null => {
    if (timeInvalid) return null;
    const time = allDay
      ? { start: 0, end: 1440, allDay: true }
      : { start, end, allDay: false };
    switch (kind) {
      case "weekly": {
        if (weeklyDays.length === 0) return null;
        const days = [...weeklyDays].sort((a, b) => a - b);
        if (allDay) {
          return {
            kind: "weekly",
            days,
            start: 0,
            end: 1440,
            allDay: true,
          };
        }

        const baseRanges = normalizeTimeRanges(weeklyRanges);
        if (baseRanges.length === 0) return null;

        const cleanDayRanges: Partial<Record<number, TimeRange[]>> = {};
        if (overrideEnabled) {
          for (const [dayValue, ranges] of Object.entries(dayRanges)) {
            const day = Number(dayValue);
            if (!days.includes(day) || !ranges) continue;
            const normalized = normalizeTimeRanges(ranges);
            if (normalized.length === 0) return null;
            if (!sameTimeRanges(normalized, baseRanges)) {
              cleanDayRanges[day] = normalized;
            }
          }
        }

        const allRanges = [
          ...baseRanges,
          ...Object.values(cleanDayRanges)
            .filter((ranges): ranges is TimeRange[] => Boolean(ranges))
            .flat(),
        ];
        return {
          kind: "weekly",
          days,
          start: Math.min(...allRanges.map((range) => range.start)),
          end: Math.max(...allRanges.map((range) => range.end)),
          allDay: false,
          ranges: baseRanges,
          ...(Object.keys(cleanDayRanges).length > 0
            ? { dayRanges: cleanDayRanges }
            : {}),
        };
      }
      case "rotation":
        if (!isValidISODate(rotationAnchor)) return null;
        return {
          kind: "rotation",
          anchor: rotationAnchor,
          onDays,
          offDays,
          ...time,
        };
      case "annual":
        return {
          kind: "annual",
          month: annualMonth,
          day: annualDay,
          ...time,
        };
      case "once":
        if (
          !isValidISODate(onceStart) ||
          !isValidISODate(onceEnd) ||
          onceEnd < onceStart
        ) {
          return null;
        }
        return {
          kind: "once",
          startDate: onceStart,
          endDate: multiDay ? onceEnd : onceStart,
          ...time,
        };
      default:
        return null;
    }
  };

  const previewSchedule = buildSchedule();

  const handleSubmit = (submitEvent: FormEvent) => {
    submitEvent.preventDefault();
    setShowErrors(true);
    const nextSchedule = buildSchedule();
    if (!nextSchedule) return;
    onSave({
      title,
      status,
      schedule: nextSchedule,
    });
  };

  const handleKindChange = (nextKind: ScheduleKind) => {
    if (kind === "weekly" && nextKind !== "weekly") {
      const firstRange = weeklyRanges[0];
      if (firstRange) {
        setStart(firstRange.start);
        setEnd(firstRange.end);
      }
    }
    setKind(nextKind);
  };

  const handleWeeklyDaysChange = (days: number[]) => {
    setWeeklyDays(days);
    setDayRanges((current) => {
      const next = { ...current };
      let changed = false;
      for (const dayValue of Object.keys(next)) {
        const day = Number(dayValue);
        if (!days.includes(day)) {
          delete next[day];
          changed = true;
        }
      }
      return changed ? next : current;
    });
    if (overrideDay !== null && !days.includes(overrideDay)) {
      setOverrideDay(null);
    }
  };

  const handleOverrideToggle = (checked: boolean) => {
    setOverrideEnabled(checked);
    if (!checked) {
      setOverrideDay(null);
      setDayRanges({});
      return;
    }
    const firstDay = weeklyDays[0];
    if (firstDay === undefined) return;
    setOverrideDay(firstDay);
    setDayRanges((current) =>
      current[firstDay]
        ? current
        : {
            ...current,
            [firstDay]: cloneTimeRanges(
              weeklyRanges.length > 0
                ? weeklyRanges
                : [{ start: 540, end: 1080 }],
            ),
          },
    );
  };

  const handleOverrideDay = (day: number) => {
    if (overrideDay === day) {
      setOverrideDay(null);
      return;
    }
    setOverrideDay(day);
    if (!dayRanges[day]) {
      setDayRanges((current) => ({
        ...current,
        [day]: cloneTimeRanges(
          weeklyRanges.length > 0
            ? weeklyRanges
            : [{ start: 540, end: 1080 }],
        ),
      }));
    }
  };

  const clearOverrideDay = (day: number) => {
    const next = { ...dayRanges };
    delete next[day];
    setDayRanges(next);
    setOverrideDay(null);
    if (Object.keys(next).length === 0) {
      setOverrideEnabled(false);
    }
  };

  const handleAllDayChange = (checked: boolean) => {
    if (!checked) {
      if (kind === "weekly") {
        if (
          weeklyRanges.length === 1 &&
          weeklyRanges[0]?.start === 0 &&
          weeklyRanges[0]?.end === 1440
        ) {
          setWeeklyRanges([{ start: 540, end: 1080 }]);
        }
      } else if (start === 0 && end === 1440) {
        setStart(540);
        setEnd(1080);
      }
    }
    setAllDay(checked);
  };

  return (
    <Modal
      title={isEditing ? "Editar actividad" : "Agregar actividad"}
      description={`En el calendario de ${person.name}.`}
      onClose={onClose}
      footerStart={
        isEditing && onRequestDelete ? (
          <Button variant="danger-ghost" size="sm" onClick={onRequestDelete}>
            <IconTrash size={15} />
            Borrar actividad
          </Button>
        ) : undefined
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form={formId}>
            {isEditing ? "Guardar cambios" : "Agregar actividad"}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        className="form-stack"
        onSubmit={handleSubmit}
        noValidate
      >
        <Field label="Nombre" htmlFor="event-title" optional>
          <input
            id="event-title"
            className="input"
            value={title}
            maxLength={80}
            placeholder="Ejemplo: Trabajo, cumpleaños de mamá"
            data-autofocus
            onChange={(changeEvent) => setTitle(changeEvent.target.value)}
          />
        </Field>

        <Field label="Estado" labelAsGroup>
          <div className="status-options">
            {STATUS_ORDER.map((option) => (
              <button
                key={option}
                type="button"
                className={cx("status-option", `status-option--${option}`)}
                aria-pressed={status === option}
                onClick={() => setStatus(option)}
              >
                <span className="status-option__top">
                  <StatusDot status={option} />
                  {STATUS_META[option].label}
                </span>
                <span className="status-option__hint">
                  {STATUS_META[option].hint}
                </span>
              </button>
            ))}
          </div>
        </Field>

        <div className="form-section">
          <div className="field">
            <span className="field__label">Se repite</span>
            <SegmentedControl
              value={kind}
              options={SCHEDULE_OPTIONS}
              onChange={handleKindChange}
              label="Tipo de repetición"
            />
          </div>

          {kind === "weekly" ? (
            <Field
              label="Días"
              labelAsGroup
              error={
                showErrors && daysInvalid
                  ? "Elegí al menos un día."
                  : undefined
              }
            >
              <DayPicker
                value={weeklyDays}
                onChange={handleWeeklyDaysChange}
              />
            </Field>
          ) : null}

          {kind === "rotation" ? (
            <>
              <div className="form-grid">
                <Field label="Días activos" labelAsGroup>
                  <Stepper
                    label="Días activos"
                    value={onDays}
                    min={1}
                    max={30}
                    onChange={setOnDays}
                  />
                </Field>
                <Field label="Días libres" labelAsGroup>
                  <Stepper
                    label="Días libres"
                    value={offDays}
                    min={1}
                    max={30}
                    onChange={setOffDays}
                  />
                </Field>
              </div>
              <DateField
                label="Primer día del ciclo"
                value={rotationAnchor}
                hint="El ciclo se repite desde esta fecha."
                error={
                  showErrors && rotationDateInvalid
                    ? "Elegí una fecha válida."
                    : undefined
                }
                onChange={(changeEvent) =>
                  setRotationAnchor(changeEvent.target.value)
                }
              />
            </>
          ) : null}

          {kind === "annual" ? (
            <div className="form-grid">
              <SelectField
                label="Mes"
                value={String(annualMonth)}
                onChange={(changeEvent) => {
                  const nextMonth = Number(changeEvent.target.value);
                  setAnnualMonth(nextMonth);
                  setAnnualDay((current) =>
                    Math.min(current, daysInMonth(2024, nextMonth)),
                  );
                }}
                options={MONTHS.map((month, index) => ({
                  value: String(index),
                  label: capitalize(month),
                }))}
              />
              <SelectField
                label="Día"
                value={String(annualDay)}
                onChange={(changeEvent) =>
                  setAnnualDay(Number(changeEvent.target.value))
                }
                options={Array.from(
                  { length: daysInMonth(2024, annualMonth) },
                  (_, index) => ({
                    value: String(index + 1),
                    label: String(index + 1),
                  }),
                )}
              />
            </div>
          ) : null}

          {kind === "once" ? (
            <>
              <div className="form-grid">
                <DateField
                  label={multiDay ? "Desde" : "Fecha"}
                  value={onceStart}
                  error={
                    showErrors && !isValidISODate(onceStart)
                      ? "Elegí una fecha válida."
                      : undefined
                  }
                  onChange={(changeEvent) => {
                    const next = changeEvent.target.value;
                    setOnceStart(next);
                    if (isValidISODate(next) && onceEnd < next) {
                      setOnceEnd(next);
                    }
                  }}
                />
                {multiDay ? (
                  <DateField
                    label="Hasta"
                    value={onceEnd}
                    min={onceStart}
                    error={
                      showErrors && onceDateInvalid
                        ? "La fecha final no puede ser anterior al inicio."
                        : undefined
                    }
                    onChange={(changeEvent) =>
                      setOnceEnd(changeEvent.target.value)
                    }
                  />
                ) : null}
              </div>
              <div className="switch-row">
                <div className="switch-row__text">
                  <span className="switch-row__title">Termina otro día</span>
                  <span className="switch-row__hint">
                    Para viajes o períodos de varios días.
                  </span>
                </div>
                <Switch
                  checked={multiDay}
                  onChange={(checked) => {
                    setMultiDay(checked);
                    if (!checked) {
                      setOnceEnd(onceStart);
                    } else if (onceEnd <= onceStart) {
                      setOnceEnd(addDaysISO(onceStart, 1));
                    }
                  }}
                  label="Termina otro día"
                />
              </div>
            </>
          ) : null}

          <div className="switch-row">
            <div className="switch-row__text">
              <span className="switch-row__title">Todo el día</span>
              <span className="switch-row__hint">
                El horario no importa: ocupa el día completo.
              </span>
            </div>
            <Switch
              checked={allDay}
              onChange={handleAllDayChange}
              label="Todo el día"
            />
          </div>

          {!allDay && kind === "weekly" ? (
            <div className="weekly-times">
              <div className="weekly-times__head">
                <span className="field__label">Horario general</span>
                <span className="weekly-times__hint">
                  Se aplica a los días elegidos.
                </span>
              </div>

              <RangeListEditor
                ranges={weeklyRanges}
                onChange={setWeeklyRanges}
                label="Horario general"
                showErrors={showErrors}
              />

              <div className="switch-row">
                <div className="switch-row__text">
                  <span className="switch-row__title">
                    Algún día tiene otro horario
                  </span>
                  <span className="switch-row__hint">
                    Ejemplo: los lunes entrás más tarde.
                  </span>
                </div>
                <Switch
                  checked={overrideEnabled}
                  onChange={handleOverrideToggle}
                  label="Algún día tiene otro horario"
                />
              </div>

              {overrideEnabled ? (
                <div className="day-overrides">
                  <div
                    className="day-overrides__picker"
                    role="group"
                    aria-label="Día con horario especial"
                  >
                    {weeklyDays.map((day) => (
                      <button
                        key={day}
                        type="button"
                        className="day-override"
                        aria-pressed={overrideDay === day}
                        aria-label={`${capitalize(WEEKDAYS[day] ?? "")}${dayRanges[day] ? ", con horario especial" : ", usar horario general"}`}
                        onClick={() => handleOverrideDay(day)}
                      >
                        {WEEKDAYS_MIN[day]}
                        {dayRanges[day] ? (
                          <span
                            className="day-override__dot"
                            aria-hidden="true"
                          />
                        ) : null}
                      </button>
                    ))}
                  </div>

                  {overrideDay !== null ? (
                    <>
                      <div className="weekly-times__head">
                        <span className="field__label">
                          Horario del {WEEKDAYS[overrideDay]}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => clearOverrideDay(overrideDay)}
                        >
                          Usar horario general
                        </Button>
                      </div>
                      <RangeListEditor
                        ranges={dayRanges[overrideDay] ?? weeklyRanges}
                        onChange={(ranges) =>
                          setDayRanges((current) => ({
                            ...current,
                            [overrideDay]: ranges,
                          }))
                        }
                        label={`Horario del ${WEEKDAYS[overrideDay]}`}
                        showErrors={showErrors}
                      />
                    </>
                  ) : (
                    <p className="weekly-times__hint">
                      Elegí un día para darle otro horario.
                    </p>
                  )}
                </div>
              ) : null}
            </div>
          ) : null}

          {!allDay && kind !== "weekly" ? (
            <div className="time-range">
              <Field
                label="Desde"
                labelAsGroup
                error={
                  showErrors && timeInvalid
                    ? "El fin debe ser posterior."
                    : undefined
                }
              >
                <TimeField
                  label="Hora de inicio"
                  value={start}
                  onChange={setStart}
                />
              </Field>
              <span className="time-range__join" aria-hidden="true">
                a
              </span>
              <Field label="Hasta" labelAsGroup>
                <TimeField
                  label="Hora de fin"
                  value={end}
                  onChange={setEnd}
                  allow24
                />
              </Field>
            </div>
          ) : null}

          <div className="event-preview" aria-live="polite">
            <span className="event-preview__label">Se va a ver así</span>
            <div className="event-preview__main">
              <StatusDot status={status} />
              <span className="event-preview__title">
                {title.trim() || "Actividad sin nombre"}
              </span>
            </div>
            <span className="event-preview__meta">
              {previewSchedule
                ? `${STATUS_META[status].label}, ${describeSchedule(previewSchedule)}`
                : `${STATUS_META[status].label}. Completá el horario.`}
            </span>
          </div>

          {showErrors && formInvalid ? (
            <p className="form-error-banner" role="alert">
              Revisá los datos marcados para guardar la actividad.
            </p>
          ) : null}
        </div>
      </form>
    </Modal>
  );
}
