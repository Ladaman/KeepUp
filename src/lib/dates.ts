import type { Deadline, Task, TaskStatus } from "../types";
import type { Strings } from "./i18n";
import { DAY_MS, dueDate } from "./status";

const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

const pad = (n: number) => String(n).padStart(2, "0");

/** YYYY-MM-DD in local time, the format used by <input type="date">. */
export function toDateInput(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

// ---------------------------------------------------------------------------
// Low-level formatting. Languages with a `calendar` in their dictionary (Georgian)
// are formatted by hand, because Chrome's Intl has no Georgian data and falls back
// to English. English uses Intl with the device's English variant (en-GB → 24h).
// ---------------------------------------------------------------------------

function englishLocale(): string {
  const preferred =
    typeof navigator === "undefined"
      ? []
      : (navigator.languages ?? [navigator.language]);
  return preferred.find((l) => /^en\b/i.test(l)) ?? "en";
}

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function intl(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const locale = englishLocale();
  const key = `${locale}|${JSON.stringify(options)}`;
  let f = formatterCache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, options);
    formatterCache.set(key, f);
  }
  return f;
}

function formatTime(ms: number, t: Strings): string {
  if (t.calendar) {
    const d = new Date(ms);
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  return intl({ hour: "numeric", minute: "2-digit" }).format(ms);
}

function formatWeekdayShort(ms: number, t: Strings): string {
  return t.calendar
    ? t.calendar.weekdaysShort[new Date(ms).getDay()]!
    : intl({ weekday: "short" }).format(ms);
}

/** "Jan 5" / "5 იან", optionally with the year. */
function formatMonthDay(ms: number, t: Strings, withYear: boolean): string {
  if (t.calendar) {
    const d = new Date(ms);
    const base = `${d.getDate()} ${t.calendar.monthsShort[d.getMonth()]}`;
    return withYear ? `${base} ${d.getFullYear()}` : base;
  }
  return intl(
    withYear
      ? { month: "short", day: "numeric", year: "numeric" }
      : { month: "short", day: "numeric" },
  ).format(ms);
}

function formatDay(ms: number, now: number, t: Strings): string {
  const dayDiff = Math.round((startOfDay(ms) - startOfDay(now)) / DAY_MS);
  if (dayDiff === 0) return t.today;
  if (dayDiff === 1) return t.tomorrow;
  if (dayDiff === -1) return t.yesterday;
  if (dayDiff > 1 && dayDiff < 7) return formatWeekdayShort(ms, t);
  return formatMonthDay(
    ms,
    t,
    new Date(ms).getFullYear() !== new Date(now).getFullYear(),
  );
}

// ---------------------------------------------------------------------------
// Public helpers
// ---------------------------------------------------------------------------

/** "Today 18:00", "Tomorrow", "Fri", "Jan 5", "Jan 5, 2028" (or the Georgian equivalents). */
export function formatDeadline(
  deadline: Deadline,
  now: number,
  t: Strings,
): string {
  const due = dueDate(deadline).getTime();
  const day = formatDay(due, now, t);
  return deadline.time ? `${day} ${formatTime(due, t)}` : day;
}

/** Day only: "Today", "Mon", "Jan 5". */
export function formatDate(iso: string, now: number, t: Strings): string {
  return formatDay(Date.parse(iso), now, t);
}

export function formatTimestamp(iso: string, now: number, t: Strings): string {
  const ms = Date.parse(iso);
  return `${formatDay(ms, now, t)} ${formatTime(ms, t)}`;
}

/** Compact duration: "12m", "5h", "1d 4h", "3d", "2w". */
export function formatDuration(ms: number, t: Strings): string {
  const abs = Math.abs(ms);
  if (abs < HOUR_MS) return t.minutes(Math.max(1, Math.floor(abs / MINUTE_MS)));
  if (abs < DAY_MS) return t.hours(Math.floor(abs / HOUR_MS));
  if (abs < 2 * DAY_MS) {
    const hours = Math.floor((abs - DAY_MS) / HOUR_MS);
    return hours ? `${t.days(1)} ${t.hours(hours)}` : t.days(1);
  }
  if (abs < 14 * DAY_MS) return t.days(Math.floor(abs / DAY_MS));
  return t.weeks(Math.floor(abs / (7 * DAY_MS)));
}

/** The one-line deadline description shown on a task card. */
export function deadlineLabel(
  task: Task,
  status: TaskStatus,
  now: number,
  t: Strings,
): string | null {
  if (status === "done" && task.completedAt)
    return t.doneOn(formatTimestamp(task.completedAt, now, t));
  if (status === "failed" && task.failedAt)
    return t.failedOn(formatTimestamp(task.failedAt, now, t));
  if (!task.deadline) return null;
  const due = dueDate(task.deadline).getTime();
  const when = formatDeadline(task.deadline, now, t);
  if (status === "overdue")
    return t.overdueBy(formatDuration(now - due, t), when);
  if (status === "soon") return t.dueIn(formatDuration(due - now, t), when);
  return t.dueOn(when);
}

/** "Monday, December 28" / "ორშაბათი, 28 დეკემბერი". */
export function formatHeaderDate(now: number, t: Strings): string {
  if (t.calendar) {
    const d = new Date(now);
    return `${t.calendar.weekdays[d.getDay()]}, ${d.getDate()} ${t.calendar.months[d.getMonth()]}`;
  }
  return intl({ weekday: "long", month: "long", day: "numeric" }).format(now);
}

export function greeting(now: number, t: Strings): string {
  const hour = new Date(now).getHours();
  if (hour >= 5 && hour < 12) return t.greeting.morning;
  if (hour >= 12 && hour < 17) return t.greeting.afternoon;
  if (hour >= 17 && hour < 22) return t.greeting.evening;
  return t.greeting.night;
}
