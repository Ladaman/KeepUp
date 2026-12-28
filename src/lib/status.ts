import type {
  Deadline,
  Priority,
  Project,
  ProjectStatus,
  Settings,
  SortBy,
  Task,
  TaskStatus,
} from "../types";

export const DAY_MS = 24 * 60 * 60 * 1000;

export function dueDate(deadline: Deadline): Date {
  const [y, m, d] = deadline.date.split("-").map(Number);
  if (deadline.time) {
    const [h, min] = deadline.time.split(":").map(Number);
    return new Date(y, m - 1, d, h, min, 0, 0);
  }
  return new Date(y, m - 1, d, 23, 59, 59, 999);
}

/**
 * done    → completed
 * failed  → explicitly marked as failed
 * overdue → deadline passed and still open
 * soon    → deadline within the priority's warning window (default: high 3d, medium 2d, low 1d)
 * ok      → everything else, including tasks without a deadline
 */
export function taskStatus(
  task: Task,
  now: number,
  warningDays: Settings["warningDays"],
): TaskStatus {
  if (task.completedAt) return "done";
  if (task.failedAt) return "failed";
  return deadlineStatus(task.deadline, now, warningDays[task.priority]);
}

/** Projects have no priority; they use the high-priority warning window. */
export function projectStatus(
  project: Project,
  now: number,
  warningDays: Settings["warningDays"],
): ProjectStatus {
  if (project.completedAt) return "done";
  return deadlineStatus(project.deadline, now, warningDays.high);
}

function deadlineStatus(
  deadline: Deadline | null,
  now: number,
  windowDays: number,
): "overdue" | "soon" | "ok" {
  if (!deadline) return "ok";
  const due = dueDate(deadline).getTime();
  if (now > due) return "overdue";
  if (due - now <= windowDays * DAY_MS) return "soon";
  return "ok";
}

const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

function dueTime(task: Task): number {
  return task.deadline
    ? dueDate(task.deadline).getTime()
    : Number.POSITIVE_INFINITY;
}

export function compareTasks(sortBy: SortBy) {
  return (a: Task, b: Task): number => {
    if (sortBy === "created") return b.createdAt.localeCompare(a.createdAt);
    const byDeadline = dueTime(a) - dueTime(b);
    const byPriority = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (sortBy === "priority")
      return byPriority || byDeadline || b.createdAt.localeCompare(a.createdAt);
    return byDeadline || byPriority || b.createdAt.localeCompare(a.createdAt);
  };
}

export function groupByStatus(
  tasks: Task[],
  now: number,
  settings: Settings,
): Record<TaskStatus, Task[]> {
  const groups: Record<TaskStatus, Task[]> = {
    overdue: [],
    soon: [],
    ok: [],
    done: [],
    failed: [],
  };
  for (const task of tasks)
    groups[taskStatus(task, now, settings.warningDays)].push(task);
  const cmp = compareTasks(settings.sortBy);
  groups.overdue.sort(cmp);
  groups.soon.sort(cmp);
  groups.ok.sort(cmp);
  // Finished groups: most recently finished first.
  groups.done.sort((a, b) =>
    (b.completedAt ?? "").localeCompare(a.completedAt ?? ""),
  );
  groups.failed.sort((a, b) =>
    (b.failedAt ?? "").localeCompare(a.failedAt ?? ""),
  );
  return groups;
}

/** Identifies one reminder: changing the deadline produces a new key, so the task can remind again. */
export function reminderKey(task: Task, status: TaskStatus): string {
  const d = task.deadline;
  return `${task.id}|${status}|${d ? `${d.date}T${d.time ?? ""}` : ""}`;
}
