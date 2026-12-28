export type Priority = "high" | "medium" | "low";
export const PRIORITIES: readonly Priority[] = ["high", "medium", "low"];

export type Language = "en" | "ka";
export const LANGUAGES: readonly Language[] = ["en", "ka"];

/** Local calendar date (YYYY-MM-DD) with an optional local time (HH:mm). Date-only deadlines end at 23:59. */
export interface Deadline {
  date: string;
  time?: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  deadline: Deadline | null;
  priority: Priority;
  /** null = main task list; otherwise the owning project. */
  projectId: string | null;
  backlog: boolean;
  /** ISO timestamp; non-null means the task is done. Never set together with failedAt. */
  completedAt: string | null;
  /** ISO timestamp; non-null means the task was marked as failed. */
  failedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  deadline: Deadline | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ListColor =
  | "violet"
  | "blue"
  | "teal"
  | "green"
  | "yellow"
  | "orange"
  | "red"
  | "pink";
export const LIST_COLORS: readonly ListColor[] = [
  "violet",
  "blue",
  "teal",
  "green",
  "yellow",
  "orange",
  "red",
  "pink",
];

/** A simple checklist (movies to watch, games to play…). */
export interface TodoList {
  id: string;
  name: string;
  description: string;
  color: ListColor;
  createdAt: string;
  updatedAt: string;
}

export interface ListItem {
  id: string;
  listId: string;
  title: string;
  doneAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ThemePreference = "system" | "light" | "dark";
export type SortBy = "deadline" | "priority" | "created";

export interface Settings {
  userName: string;
  language: Language;
  theme: ThemePreference;
  notifications: boolean;
  notifyDueSoon: boolean;
  notifyOverdue: boolean;
  appBadge: boolean;
  /** How many days before the deadline a task turns orange ("due soon"). */
  warningDays: Record<Priority, number>;
  defaultPriority: Priority;
  sortBy: SortBy;
  /** Start the Done and Failed groups collapsed. */
  collapseDone: boolean;
  /** Delete completed tasks this many days after completion. 0 = never. */
  autoClearDoneDays: number;
}

export interface AppData {
  version: 1;
  tasks: Task[];
  projects: Project[];
  lists: TodoList[];
  listItems: ListItem[];
  settings: Settings;
  /** Reminder keys that have already produced a notification, mapped to when. */
  notified: Record<string, string>;
}

export type TaskStatus = "overdue" | "soon" | "ok" | "done" | "failed";
/** Projects can be completed but not failed. */
export type ProjectStatus = Exclude<TaskStatus, "failed">;
