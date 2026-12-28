import {
  ArrowUpFromLine,
  Check,
  Clock,
  Ellipsis,
  FolderKanban,
  X,
} from "lucide-react";
import type { Task, TaskStatus } from "../types";
import { deadlineLabel } from "../lib/dates";
import { useT } from "../lib/i18n";
import { useLongPress } from "../lib/useLongPress";
import { PriorityBadge } from "./fields";

interface TaskCardProps {
  task: Task;
  status: TaskStatus;
  now: number;
  variant?: "active" | "backlog";
  /** Name of the task's project, used for the "move to" label and (optionally) a chip. */
  projectName?: string;
  showProject?: boolean;
  onOpen: (task: Task) => void;
  onMenu: (task: Task) => void;
  /** Checkbox tap: open → done, done → open, failed → open. */
  onToggleDone?: (task: Task) => void;
  onActivate?: (task: Task) => void;
}

/** Tap: edit. Long-press or ⋯: context menu. Checkbox: done. Backlog cards get "move to list" instead. */
export function TaskCard({
  task,
  status,
  now,
  variant = "active",
  projectName,
  showProject = true,
  onOpen,
  onMenu,
  onToggleDone,
  onActivate,
}: TaskCardProps) {
  const t = useT();
  const longPress = useLongPress(() => onMenu(task));
  const done = status === "done";
  const failed = status === "failed";
  // Backlog items are parked, so they show their plain deadline without overdue / due-soon wording.
  const label = deadlineLabel(
    task,
    variant === "backlog" ? "ok" : status,
    now,
    t,
  );
  const destination = projectName ?? null;

  return (
    <article
      className={`task-card${done || failed ? " is-closed" : ""}${done ? " is-done" : ""}`}
      data-status={variant === "backlog" ? "backlog" : status}
      onClick={() => {
        if (!longPress.consumeClick()) onOpen(task);
      }}
      {...longPress.handlers}
    >
      {variant === "backlog" ? (
        <button
          type="button"
          className="task-activate"
          aria-label={t.task.moveToAria(task.title, destination)}
          title={t.task.moveTo(destination)}
          onClick={(e) => {
            e.stopPropagation();
            onActivate?.(task);
          }}
        >
          <ArrowUpFromLine size={16} />
        </button>
      ) : failed ? (
        <button
          type="button"
          aria-label={t.task.reopenAria(task.title)}
          className="task-check is-failed"
          onClick={(e) => {
            e.stopPropagation();
            onToggleDone?.(task);
          }}
        >
          <X size={14} strokeWidth={3} />
        </button>
      ) : (
        <button
          type="button"
          role="checkbox"
          aria-checked={done}
          aria-label={
            done
              ? t.task.markNotDoneAria(task.title)
              : t.task.markDoneAria(task.title)
          }
          className="task-check"
          onClick={(e) => {
            e.stopPropagation();
            onToggleDone?.(task);
          }}
        >
          <Check size={14} strokeWidth={3} />
        </button>
      )}

      <div className="task-main">
        <h3 className="task-title">{task.title}</h3>
        {task.description && <p className="task-desc">{task.description}</p>}
        <div className="task-meta">
          <PriorityBadge priority={task.priority} />
          {label && (
            <span className="due-chip">
              <Clock size={13} />
              {label}
            </span>
          )}
          {showProject && projectName && (
            <span className="meta-chip">
              <FolderKanban size={13} />
              {projectName}
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        className="icon-btn task-more"
        aria-label={t.optionsFor(task.title)}
        onClick={(e) => {
          e.stopPropagation();
          onMenu(task);
        }}
      >
        <Ellipsis size={18} />
      </button>
    </article>
  );
}
