import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  ReactNode,
} from "react";
import type { EventStatus } from "../../types";
import { initials } from "../../lib/id";
import { STATUS_META } from "../../lib/events";
import { IconChevronDown } from "../icons";

export function cx(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(" ");
}

export function Logo() {
  return (
    <div className="logo" aria-label="Juntada?">
      <span className="logo__mark" aria-hidden="true">
        ?
      </span>
      <span className="logo__word">Juntada</span>
    </div>
  );
}

type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "danger-ghost"
  | "dashed";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  block?: boolean;
}

export function Button({
  variant = "secondary",
  size = "md",
  block = false,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        "btn",
        `btn--${variant}`,
        size !== "md" && `btn--${size}`,
        block && "btn--block",
        className,
      )}
      {...props}
    />
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  bordered?: boolean;
  size?: "sm" | "md";
  tone?: "default" | "danger";
}

export function IconButton({
  label,
  bordered = false,
  size = "md",
  tone = "default",
  className,
  type = "button",
  children,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        "icon-btn",
        bordered && "icon-btn--bordered",
        size === "sm" && "icon-btn--sm",
        tone === "danger" && "icon-btn--danger",
        className,
      )}
      aria-label={label}
      title={label}
      {...props}
    >
      {children}
    </button>
  );
}

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  value: T;
  options: Array<SegmentedOption<T>>;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: SegmentedControlProps<T>) {
  return (
    <div className={cx("segmented", className)} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="segmented__button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  className?: string;
  disabled?: boolean;
}

export function Switch({
  checked,
  onChange,
  label,
  className,
  disabled = false,
}: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      className={cx("switch", className)}
      onClick={() => onChange(!checked)}
      disabled={disabled}
    >
      <span className="switch__track" aria-hidden="true">
        <span className="switch__thumb" />
      </span>
    </button>
  );
}

interface AvatarProps {
  name: string;
  color: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function Avatar({ name, color, size = "md", className }: AvatarProps) {
  return (
    <span
      className={cx("avatar", size !== "md" && `avatar--${size}`, className)}
      style={{ backgroundColor: color }}
      aria-hidden="true"
      title={name}
    >
      {initials(name)}
    </span>
  );
}

export function Badge({
  children,
  tone = "default",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & {
  tone?: "default" | "self" | "plain";
}) {
  return (
    <span
      className={cx(
        "badge",
        tone === "self" && "badge--self",
        tone === "plain" && "badge--plain",
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export type DotState = EventStatus | "free";

export function StatusDot({ status }: { status: DotState }) {
  return (
    <span
      className={cx("status-dot", `status-dot--${status}`)}
      aria-hidden="true"
    />
  );
}

export function StatusChip({
  status,
  label,
  className,
}: {
  status: DotState;
  label?: string;
  className?: string;
}) {
  const text =
    label ??
    (status === "free" ? "Libre" : STATUS_META[status].label);
  return (
    <span className={cx("status-chip", `status-chip--${status}`, className)}>
      <StatusDot status={status} />
      {text}
    </span>
  );
}

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  text: string;
  actions?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  text,
  actions,
  className,
}: EmptyStateProps) {
  return (
    <div className={cx("empty-state", className)}>
      {icon ? <div className="empty-state__icon">{icon}</div> : null}
      <h3 className="empty-state__title">{title}</h3>
      <p className="empty-state__text">{text}</p>
      {actions ? <div className="empty-state__actions">{actions}</div> : null}
    </div>
  );
}

export function SelectWrap({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("select-wrap", className)}>
      {children}
      <IconChevronDown size={16} className="select-wrap__icon" />
    </div>
  );
}
