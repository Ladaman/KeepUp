import {
  LANGUAGES,
  LIST_COLORS,
  PRIORITIES,
  type AppData,
  type Deadline,
  type Language,
  type ListColor,
  type ListItem,
  type Priority,
  type Project,
  type Settings,
  type Task,
  type TodoList,
} from "../types";

/** Also read by the inline theme script in index.html. */
export const STORAGE_KEY = "keepup:data";

/** Georgian when the device prefers it, English otherwise. */
export function detectLanguage(): Language {
  const preferred =
    typeof navigator === "undefined"
      ? []
      : (navigator.languages ?? [navigator.language]);
  return preferred.some((l) => /^ka\b/i.test(l)) ? "ka" : "en";
}

export function defaultSettings(): Settings {
  return {
    userName: "",
    language: detectLanguage(),
    theme: "system",
    notifications: false,
    notifyDueSoon: true,
    notifyOverdue: true,
    appBadge: true,
    warningDays: { high: 3, medium: 2, low: 1 },
    defaultPriority: "medium",
    sortBy: "deadline",
    collapseDone: false,
    autoClearDoneDays: 0,
  };
}

export function emptyData(): AppData {
  return {
    version: 1,
    tasks: [],
    projects: [],
    lists: [],
    listItems: [],
    settings: defaultSettings(),
    notified: {},
  };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? normalizeData(JSON.parse(raw)) : emptyData();
  } catch {
    return emptyData();
  }
}

/** Returns false when the browser refused the write (quota exceeded, storage disabled). */
export function saveData(serialized: string): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Normalization. Everything read from storage or an imported backup file goes
// through here, so malformed or hand-edited data can't crash the app. Data saved
// by older versions (no lists, no failedAt, no language) is filled with defaults.
// ---------------------------------------------------------------------------

type Raw = Record<string, unknown>;

const isObject = (v: unknown): v is Raw =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, max = 2000): string =>
  typeof v === "string" ? v.slice(0, max) : "";
const bool = (v: unknown, fallback: boolean): boolean =>
  typeof v === "boolean" ? v : fallback;
const isoOrNull = (v: unknown): string | null =>
  typeof v === "string" && !Number.isNaN(Date.parse(v)) ? v : null;
const oneOf = <T extends string>(
  options: readonly T[],
  v: unknown,
  fallback: T,
): T => (options.includes(v as T) ? (v as T) : fallback);

function intInRange(
  v: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  return typeof v === "number" && Number.isInteger(v) && v >= min && v <= max
    ? v
    : fallback;
}

function deadline(v: unknown): Deadline | null {
  if (
    !isObject(v) ||
    typeof v.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(v.date)
  )
    return null;
  const time =
    typeof v.time === "string" && /^\d{2}:\d{2}$/.test(v.time)
      ? v.time
      : undefined;
  return time ? { date: v.date, time } : { date: v.date };
}

function normalizeTask(
  v: unknown,
  projectIds: Set<string>,
  now: string,
): Task | null {
  if (!isObject(v) || typeof v.id !== "string" || !str(v.title).trim())
    return null;
  const projectId =
    typeof v.projectId === "string" && projectIds.has(v.projectId)
      ? v.projectId
      : null;
  const completedAt = isoOrNull(v.completedAt);
  return {
    id: v.id,
    title: str(v.title, 200),
    description: str(v.description),
    deadline: deadline(v.deadline),
    priority: oneOf<Priority>(PRIORITIES, v.priority, "medium"),
    projectId,
    backlog: bool(v.backlog, false),
    completedAt,
    failedAt: completedAt ? null : isoOrNull(v.failedAt),
    createdAt: isoOrNull(v.createdAt) ?? now,
    updatedAt: isoOrNull(v.updatedAt) ?? now,
  };
}

function normalizeProject(v: unknown, now: string): Project | null {
  if (!isObject(v) || typeof v.id !== "string" || !str(v.name).trim())
    return null;
  return {
    id: v.id,
    name: str(v.name, 200),
    description: str(v.description),
    deadline: deadline(v.deadline),
    completedAt: isoOrNull(v.completedAt),
    createdAt: isoOrNull(v.createdAt) ?? now,
    updatedAt: isoOrNull(v.updatedAt) ?? now,
  };
}

function normalizeList(v: unknown, now: string): TodoList | null {
  if (!isObject(v) || typeof v.id !== "string" || !str(v.name).trim())
    return null;
  return {
    id: v.id,
    name: str(v.name, 200),
    description: str(v.description),
    color: oneOf<ListColor>(LIST_COLORS, v.color, "violet"),
    createdAt: isoOrNull(v.createdAt) ?? now,
    updatedAt: isoOrNull(v.updatedAt) ?? now,
  };
}

function normalizeListItem(
  v: unknown,
  listIds: Set<string>,
  now: string,
): ListItem | null {
  if (!isObject(v) || typeof v.id !== "string" || !str(v.title).trim())
    return null;
  if (typeof v.listId !== "string" || !listIds.has(v.listId)) return null;
  return {
    id: v.id,
    listId: v.listId,
    title: str(v.title, 200),
    doneAt: isoOrNull(v.doneAt),
    createdAt: isoOrNull(v.createdAt) ?? now,
    updatedAt: isoOrNull(v.updatedAt) ?? now,
  };
}

function normalizeSettings(v: unknown): Settings {
  const s = isObject(v) ? v : {};
  const d = defaultSettings();
  const w = isObject(s.warningDays) ? s.warningDays : {};
  return {
    userName: str(s.userName, 60),
    language: oneOf<Language>(LANGUAGES, s.language, d.language),
    theme: oneOf(["system", "light", "dark"] as const, s.theme, d.theme),
    notifications: bool(s.notifications, d.notifications),
    notifyDueSoon: bool(s.notifyDueSoon, d.notifyDueSoon),
    notifyOverdue: bool(s.notifyOverdue, d.notifyOverdue),
    appBadge: bool(s.appBadge, d.appBadge),
    warningDays: {
      high: intInRange(w.high, 1, 14, d.warningDays.high),
      medium: intInRange(w.medium, 1, 14, d.warningDays.medium),
      low: intInRange(w.low, 1, 14, d.warningDays.low),
    },
    defaultPriority: oneOf<Priority>(
      PRIORITIES,
      s.defaultPriority,
      d.defaultPriority,
    ),
    sortBy: oneOf(
      ["deadline", "priority", "created"] as const,
      s.sortBy,
      d.sortBy,
    ),
    collapseDone: bool(s.collapseDone, d.collapseDone),
    autoClearDoneDays: intInRange(
      s.autoClearDoneDays,
      0,
      365,
      d.autoClearDoneDays,
    ),
  };
}

function uniqueById<T extends { id: string }>(items: (T | null)[]): T[] {
  const seen = new Set<string>();
  return items.filter((item): item is T => {
    if (!item || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

export function normalizeData(input: unknown): AppData {
  if (!isObject(input)) throw new Error("Not a KeepUp data object");
  const now = new Date().toISOString();
  const projects = uniqueById(
    arr(input.projects).map((p) => normalizeProject(p, now)),
  );
  const projectIds = new Set(projects.map((p) => p.id));
  const tasks = uniqueById(
    arr(input.tasks).map((t) => normalizeTask(t, projectIds, now)),
  );
  const lists = uniqueById(arr(input.lists).map((l) => normalizeList(l, now)));
  const listIds = new Set(lists.map((l) => l.id));
  const listItems = uniqueById(
    arr(input.listItems).map((i) => normalizeListItem(i, listIds, now)),
  );
  const notified: Record<string, string> = {};
  if (isObject(input.notified)) {
    for (const [key, value] of Object.entries(input.notified)) {
      if (typeof value === "string") notified[key] = value;
    }
  }
  return {
    version: 1,
    tasks,
    projects,
    lists,
    listItems,
    settings: normalizeSettings(input.settings),
    notified,
  };
}

export class BackupError extends Error {
  readonly code: "invalidJson" | "notBackup";
  constructor(code: "invalidJson" | "notBackup") {
    super(code);
    this.code = code;
  }
}

/** Parses a backup file. Throws BackupError when the file isn't a KeepUp backup. */
export function parseBackup(text: string): AppData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new BackupError("invalidJson");
  }
  if (
    !isObject(parsed) ||
    !Array.isArray(parsed.tasks) ||
    !Array.isArray(parsed.projects)
  ) {
    throw new BackupError("notBackup");
  }
  return normalizeData(parsed);
}
