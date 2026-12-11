import {
  useEffect,
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import type { Minutes } from "../../types";
import { PERSON_COLORS } from "../../lib/colors";
import { WEEKDAYS, WEEKDAYS_MIN } from "../../lib/date";
import { cx, SelectWrap } from "./primitives";
import {
  IconCheck,
  IconClock,
  IconMinus,
  IconPlus,
} from "../icons";

interface FieldProps {
  label: string;
  htmlFor?: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
  labelAsGroup?: boolean;
}

export function Field({
  label,
  htmlFor,
  optional = false,
  hint,
  error,
  children,
  className,
  labelAsGroup = false,
}: FieldProps) {
  const labelContent = (
    <>
      <span>{label}</span>
      {optional ? <span className="field__optional">Opcional</span> : null}
    </>
  );

  return (
    <div className={cx("field", className)}>
      {labelAsGroup || !htmlFor ? (
        <span className="field__label">{labelContent}</span>
      ) : (
        <label className="field__label" htmlFor={htmlFor}>
          {labelContent}
        </label>
      )}
      {children}
      {error ? (
        <span className="field__error" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span className="field__hint">{hint}</span>
      ) : null}
    </div>
  );
}

interface SelectFieldProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  label: string;
  options: Array<{ value: string; label: string }>;
  optional?: boolean;
  hint?: string;
  error?: string;
}

export function SelectField({
  label,
  options,
  optional,
  hint,
  error,
  id,
  className,
  ...props
}: SelectFieldProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  return (
    <Field
      label={label}
      htmlFor={selectId}
      optional={optional}
      hint={hint}
      error={error}
      className={className}
    >
      <SelectWrap>
        <select
          id={selectId}
          className="select"
          aria-invalid={Boolean(error)}
          {...props}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </SelectWrap>
    </Field>
  );
}

interface DateFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  optional?: boolean;
  hint?: string;
  error?: string;
}

export function DateField({
  label,
  optional,
  hint,
  error,
  id,
  className,
  ...props
}: DateFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <Field
      label={label}
      htmlFor={inputId}
      optional={optional}
      hint={hint}
      error={error}
      className={className}
    >
      <input
        id={inputId}
        type="date"
        lang="es-AR"
        className="input input--date"
        aria-invalid={Boolean(error)}
        {...props}
      />
    </Field>
  );
}

interface TimeFieldProps {
  value: Minutes;
  onChange: (value: Minutes) => void;
  label: string;
  allow24?: boolean;
  disabled?: boolean;
}

export function TimeField({
  value,
  onChange,
  label,
  allow24 = false,
  disabled = false,
}: TimeFieldProps) {
  const maxHour = allow24 ? 24 : 23;
  const safeValue = allow24 ? value : Math.min(value, 1439);
  const hour = Math.min(maxHour, Math.floor(safeValue / 60));
  const minute = safeValue % 60 === 30 ? 30 : 0;

  const handleHour = (nextHour: number) => {
    if (nextHour === 24) {
      onChange(1440);
      return;
    }
    onChange(nextHour * 60 + minute);
  };

  const handleMinute = (nextMinute: number) => {
    onChange(hour * 60 + nextMinute);
  };

  return (
    <div className="time-field" role="group" aria-label={label}>
      <IconClock size={14} className="time-field__icon" />
      <select
        aria-label={`${label}: hora`}
        value={String(hour)}
        onChange={(event) => handleHour(Number(event.target.value))}
        disabled={disabled}
      >
        {Array.from({ length: maxHour + 1 }, (_, index) => (
          <option key={index} value={index}>
            {String(index).padStart(2, "0")}
          </option>
        ))}
      </select>
      <span className="time-field__colon" aria-hidden="true">
        :
      </span>
      <select
        aria-label={`${label}: minutos`}
        value={String(hour === 24 ? 0 : minute)}
        onChange={(event) => handleMinute(Number(event.target.value))}
        disabled={disabled || hour === 24}
      >
        <option value="0">00</option>
        <option value="30">30</option>
      </select>
    </div>
  );
}

interface DayPickerProps {
  value: number[];
  onChange: (days: number[]) => void;
}

export function DayPicker({ value, onChange }: DayPickerProps) {
  const toggle = (day: number) => {
    if (value.includes(day)) {
      onChange(value.filter((item) => item !== day));
    } else {
      onChange([...value, day].sort((a, b) => a - b));
    }
  };

  return (
    <div className="day-picker" role="group" aria-label="Días de la semana">
      {WEEKDAYS_MIN.map((label, day) => (
        <button
          key={day}
          type="button"
          className="day-picker__day"
          aria-label={WEEKDAYS[day]}
          aria-pressed={value.includes(day)}
          onClick={() => toggle(day)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

export function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: StepperProps) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const setClamped = (next: number) => {
    const clamped = Math.min(max, Math.max(min, next));
    onChange(clamped);
    setDraft(String(clamped));
  };

  return (
    <div className="stepper">
      <button
        type="button"
        className="stepper__btn"
        aria-label={`Restar uno a ${label}`}
        onClick={() => setClamped(value - 1)}
        disabled={value <= min}
      >
        <IconMinus size={15} />
      </button>
      <input
        className="stepper__input"
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={draft}
        aria-label={label}
        onChange={(event) => {
          const nextDraft = event.target.value;
          setDraft(nextDraft);
          const parsed = Number(nextDraft);
          if (
            nextDraft !== "" &&
            Number.isFinite(parsed) &&
            parsed >= min &&
            parsed <= max
          ) {
            onChange(parsed);
          }
        }}
        onBlur={() => {
          const parsed = Number(draft);
          setClamped(Number.isFinite(parsed) ? Math.round(parsed) : value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
      />
      <button
        type="button"
        className="stepper__btn"
        aria-label={`Sumar uno a ${label}`}
        onClick={() => setClamped(value + 1)}
        disabled={value >= max}
      >
        <IconPlus size={15} />
      </button>
    </div>
  );
}

const SWATCH_NAMES = [
  "Coral",
  "Lavanda",
  "Verde agua",
  "Mostaza",
  "Rosa",
  "Celeste",
  "Oliva",
];

export function ColorSwatches({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <div className="swatch-group" role="group" aria-label="Color de la persona">
      {PERSON_COLORS.map((color, index) => (
        <button
          key={color}
          type="button"
          className="swatch"
          style={{ backgroundColor: color }}
          aria-label={SWATCH_NAMES[index] ?? "Color"}
          aria-pressed={value.toLowerCase() === color.toLowerCase()}
          onClick={() => onChange(color)}
        >
          {value.toLowerCase() === color.toLowerCase() ? (
            <IconCheck size={15} />
          ) : null}
        </button>
      ))}
    </div>
  );
}
