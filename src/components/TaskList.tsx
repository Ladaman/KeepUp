import { useState, type ReactNode } from "react";
import {
  AlarmClock,
  Archive,
  ArrowUpFromLine,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CircleX,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { Task, TaskStatus } from "../types";
import { useT } from "../lib/i18n";
import { useNow } from "../lib/now";
import { groupByStatus } from "../lib/status";
import { useActions, useData } from "../lib/store";
import { ActionSheet, type SheetAction } from "./Sheet";
import { TaskCard } from "./TaskCard";
import { TaskForm } from "./TaskForm";
import { useToast } from "./Toast";

export const STATUS_ICONS: Record<TaskStatus, ReactNode> = {
  overdue: <CircleAlert size={13} strokeWidth={2.5} />,
  soon: <AlarmClock size={13} strokeWidth={2.5} />,
  ok: <CircleDashed size={13} strokeWidth={2.5} />,
  done: <CircleCheck size={13} strokeWidth={2.5} />,
  failed: <CircleX size={13} strokeWidth={2.5} />,
};

/** Urgent first, then the finished groups: overdue, due soon, to do, done, failed. */
export const SECTION_ORDER: TaskStatus[] = [
  "overdue",
  "soon",
  "ok",
  "done",
  "failed",
];

export function StatusLozenge({
  status,
  label,
}: {
  status: TaskStatus;
  label?: string;
}) {
  const t = useT();
  return (
    <span className="lozenge" data-status={status}>
      {STATUS_ICONS[status]}
      {label ?? t.status[status]}
    </span>
  );
}

interface TaskSectionsProps {
  tasks: Task[];
  onOpen: (task: Task) => void;
  onMenu: (task: Task) => void;
  onToggleDone: (task: Task) => void;
}

/** ClickUp-style collapsible groups, one per status, each with its own color. Empty groups are hidden. */
export function TaskSections({
  tasks,
  onOpen,
  onMenu,
  onToggleDone,
}: TaskSectionsProps) {
  const { settings } = useData();
  const now = useNow();
  const groups = groupByStatus(tasks, now, settings);
  const [collapsed, setCollapsed] = useState<
    Partial<Record<TaskStatus, boolean>>
  >({
    done: settings.collapseDone,
    failed: settings.collapseDone,
  });

  return (
    <div className="groups">
      {SECTION_ORDER.filter((status) => groups[status].length > 0).map(
        (status) => {
          const isCollapsed = !!collapsed[status];
          const listId = `group-${status}`;
          return (
            <section
              key={status}
              id={`section-${status}`}
              className="group"
              data-status={status}
            >
              <button
                type="button"
                className="group-header"
                aria-expanded={!isCollapsed}
                aria-controls={listId}
                onClick={() =>
                  setCollapsed((c) => ({ ...c, [status]: !isCollapsed }))
                }
              >
                <ChevronDown size={16} className="group-chevron" />
                <StatusLozenge status={status} />
                <span className="group-count">{groups[status].length}</span>
              </button>
              {!isCollapsed && (
                <div id={listId} className="group-list">
                  {groups[status].map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      status={status}
                      now={now}
                      onOpen={onOpen}
                      onMenu={onMenu}
                      onToggleDone={onToggleDone}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        },
      )}
    </div>
  );
}

/**
 * Shared task interactions for every screen that lists tasks: the create/edit sheet,
 * the context menu, and the quick actions with undo.
 */
export function useTaskUi(projectId: string | null) {
  const { tasks, projects } = useData();
  const actions = useActions();
  const toast = useToast();
  const t = useT();
  const [editor, setEditor] = useState<{ taskId?: string } | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);

  const menuTask = menuId ? tasks.find((x) => x.id === menuId) : undefined;
  const editTask = editor?.taskId
    ? tasks.find((x) => x.id === editor.taskId)
    : undefined;
  const projectName = (task: Task) =>
    projects.find((p) => p.id === task.projectId)?.name ?? null;

  /** Restores whatever finished state the task had before an action changed it. */
  const restoreState = (task: Task) => ({
    completedAt: task.completedAt,
    failedAt: task.failedAt,
    backlog: task.backlog,
  });

  const toggleDone = (task: Task) => {
    if (task.failedAt) actions.setFailed(task.id, false);
    else actions.setDone(task.id, !task.completedAt);
  };

  const markFailed = (task: Task) => {
    actions.setFailed(task.id, true);
    toast({
      message: t.task.markedFailed,
      action: {
        label: t.undo,
        onClick: () => actions.updateTask(task.id, restoreState(task)),
      },
    });
  };

  const activate = (task: Task) => {
    actions.setBacklog(task.id, false);
    toast({
      message: t.task.movedTo(projectName(task)),
      action: {
        label: t.undo,
        onClick: () => actions.setBacklog(task.id, true),
      },
    });
  };

  const sendToBacklog = (task: Task) => {
    actions.setBacklog(task.id, true);
    toast({
      message: t.task.movedToBacklog,
      action: {
        label: t.undo,
        onClick: () => actions.updateTask(task.id, restoreState(task)),
      },
    });
  };

  const remove = (task: Task) => {
    actions.deleteTasks([task.id]);
    toast({
      message: t.task.deleted,
      action: {
        label: t.undo,
        onClick: () => actions.restore({ tasks: [task] }),
      },
    });
  };

  const menuActions = (task: Task): SheetAction[] => {
    const edit: SheetAction = {
      label: t.edit,
      icon: <Pencil size={18} />,
      onSelect: () => setEditor({ taskId: task.id }),
    };
    const del: SheetAction = {
      label: t.delete,
      icon: <Trash2 size={18} />,
      danger: true,
      onSelect: () => remove(task),
    };
    const backlog: SheetAction = {
      label: t.task.sendToBacklog,
      icon: <Archive size={18} />,
      onSelect: () => sendToBacklog(task),
    };
    const done: SheetAction = {
      label: t.task.markDone,
      icon: <CircleCheck size={18} />,
      onSelect: () => actions.setDone(task.id, true),
    };
    const fail: SheetAction = {
      label: t.task.markFailed,
      icon: <CircleX size={18} />,
      onSelect: () => markFailed(task),
    };

    if (task.backlog) {
      return [
        {
          label: t.task.moveTo(projectName(task)),
          icon: <ArrowUpFromLine size={18} />,
          onSelect: () => activate(task),
        },
        edit,
        del,
      ];
    }
    if (task.completedAt) {
      return [
        {
          label: t.task.markNotDone,
          icon: <RotateCcw size={18} />,
          onSelect: () => actions.setDone(task.id, false),
        },
        edit,
        backlog,
        del,
      ];
    }
    if (task.failedAt) {
      return [
        {
          label: t.task.reopen,
          icon: <RotateCcw size={18} />,
          onSelect: () => actions.setFailed(task.id, false),
        },
        done,
        edit,
        backlog,
        del,
      ];
    }
    return [done, fail, edit, backlog, del];
  };

  const ui = (
    <>
      {editor && (!editor.taskId || editTask) && (
        <TaskForm
          task={editTask}
          projectId={projectId}
          onClose={() => setEditor(null)}
        />
      )}
      {menuTask && (
        <ActionSheet
          title={menuTask.title}
          actions={menuActions(menuTask)}
          onClose={() => setMenuId(null)}
        />
      )}
    </>
  );

  return {
    ui,
    newTask: () => setEditor({}),
    openTask: (task: Task) => setEditor({ taskId: task.id }),
    openMenu: (task: Task) => setMenuId(task.id),
    toggleDone,
    activate,
  };
}
