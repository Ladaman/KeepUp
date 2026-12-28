import { useId, type CSSProperties } from "react";
import { Check, ChevronDown, ChevronsUp, Equal, X } from "lucide-react";
import {
  LIST_COLORS,
  PRIORITIES,
  type Deadline,
  type ListColor,
  type Priority,
} from "../types";
import { addDays, toDateInput } from "../lib/dates";
import { useT } from "../lib/i18n";
import { dueDate } from "../lib/status";

/** Jira-style priority glyphs: the shape carries the meaning, so they don't compete with status colors. */
export function PriorityIcon({
  priority,
  size = 16,
}: {
  priority: Priority;
  size?: number;
}) {
  const Icon =
    priority === "high"
      ? ChevronsUp
      : priority === "medium"
        ? Equal
        : ChevronDown;
  return (
    <Icon
      className={`priority-icon p-${priority}`}
      size={size}
      strokeWidth={2.75}
      aria-hidden="true"
    />
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const t = useT();
  return (
    <span className="priority-badge">
      <PriorityIcon priority={priority} size={14} />
      {t.priority[priority]}
    </span>
  );
}

export function PriorityPicker({
  value,
  onChange,
}: {
  value: Priority;
  onChange: (p: Priority) => void;
}) {
  const t = useT();
  const name = useId();
  return (
    <fieldset className="field">
      <legend className="field-label">{t.priorityHeading}</legend>
      <div className="segmented" role="radiogroup">
        {PRIORITIES.map((p) => (
          <label key={p} className={`segment p-${p}`}>
            <input
              type="radio"
              name={name}
              value={p}
              checked={value === p}
              onChange={() => onChange(p)}
            />
            <span>
              <PriorityIcon priority={p} />
              {t.priority[p]}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const makeDeadline = (date: string, time?: string): Deadline =>
  time ? { date, time } : { date };

export function DeadlineField({
  value,
  onChange,
  now,
}: {
  value: Deadline | null;
  onChange: (d: Deadline | null) => void;
  now: number;
}) {
  const t = useT();
  const dateId = useId();
  const timeId = useId();
  const today = new Date(now);
  const quickPicks = [
    { label: t.today, date: toDateInput(today) },
    { label: t.tomorrow, date: toDateInput(addDays(today, 1)) },
    { label: t.inAWeek, date: toDateInput(addDays(today, 7)) },
  ];
  const passed = value !== null && dueDate(value).getTime() < now;

  return (
    <fieldset className="field">
      <legend className="field-label">
        {t.deadline} <span className="optional">{t.optional}</span>
      </legend>
      <div className="chips">
        {quickPicks.map((pick) => (
          <button
            key={pick.label}
            type="button"
            className="chip"
            aria-pressed={value?.date === pick.date}
            onClick={() => onChange(makeDeadline(pick.date, value?.time))}
          >
            {pick.label}
          </button>
        ))}
      </div>
      <div className="deadline-inputs">
        <label className="mini-field" htmlFor={dateId}>
          <span>{t.date}</span>
          <input
            id={dateId}
            type="date"
            className="input"
            value={value?.date ?? ""}
            onChange={(e) =>
              onChange(
                e.target.value
                  ? makeDeadline(e.target.value, value?.time)
                  : null,
              )
            }
          />
        </label>
        <label className="mini-field" htmlFor={timeId}>
          <span>{t.time}</span>
          <input
            id={timeId}
            type="time"
            className="input"
            value={value?.time ?? ""}
            disabled={!value}
            onChange={(e) =>
              value &&
              onChange(makeDeadline(value.date, e.target.value || undefined))
            }
          />
        </label>
        {value && (
          <button
            type="button"
            className="icon-btn clear-deadline"
            aria-label={t.clearDeadline}
            onClick={() => onChange(null)}
          >
            <X size={18} />
          </button>
        )}
      </div>
      {value && !value.time && <p className="hint">{t.noTimeHint}</p>}
      {passed && <p className="hint warn">{t.deadlinePassed}</p>}
    </fieldset>
  );
}

/** Swatch colors for lists. Mid-tone, so white text and checkmarks read well in both themes. */
export const LIST_COLOR_HEX: Record<ListColor, string> = {
  violet: "#7c5cfa",
  blue: "#2f7cf6",
  teal: "#0ea5a4",
  green: "#22a35a",
  yellow: "#e2a00b",
  orange: "#f06a2a",
  red: "#e5484d",
  pink: "#e2489a",
};

export function ColorPicker({
  value,
  onChange,
}: {
  value: ListColor;
  onChange: (c: ListColor) => void;
}) {
  const t = useT();
  const name = useId();
  return (
    <fieldset className="field">
      <legend className="field-label">{t.list.color}</legend>
      <div className="swatches" role="radiogroup">
        {LIST_COLORS.map((color) => (
          <label
            key={color}
            className="swatch"
            style={{ "--swatch": LIST_COLOR_HEX[color] } as CSSProperties}
          >
            <input
              type="radio"
              name={name}
              value={color}
              checked={value === color}
              aria-label={t.list.colors[color]}
              onChange={() => onChange(color)}
            />
            <span aria-hidden="true">
              <Check size={18} strokeWidth={3} />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className={`row${disabled ? " disabled" : ""}`}>
      <label className="row-text" htmlFor={id}>
        <span className="row-label">{label}</span>
        {hint && <span className="row-hint">{hint}</span>}
      </label>
      <input
        id={id}
        type="checkbox"
        role="switch"
        className="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
    </div>
  );
}
