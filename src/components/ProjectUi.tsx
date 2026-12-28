import { useState, type CSSProperties } from "react";
import {
  CircleCheck,
  Ellipsis,
  FolderOpen,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { Project, ProjectStatus, Task } from "../types";
import { formatDate, formatDeadline, formatDuration } from "../lib/dates";
import { useT, type Strings } from "../lib/i18n";
import { navigate } from "../lib/router";
import { dueDate, projectStatus, taskStatus } from "../lib/status";
import { useActions, useData } from "../lib/store";
import { useLongPress } from "../lib/useLongPress";
import { initialOf } from "./layout";
import { ProjectForm } from "./ProjectForm";
import { ActionSheet, type SheetAction } from "./Sheet";
import { StatusLozenge } from "./TaskList";
import { useToast } from "./Toast";

const TILE_COLORS = [
  "#6a57e8",
  "#2f7cf6",
  "#0f9f8f",
  "#22a35a",
  "#e0a100",
  "#ee6b2d",
  "#e2489a",
  "#4b5fd6",
];

/** Stable per-project color for its avatar tile, derived from the id. */
export function projectColor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  return TILE_COLORS[Math.abs(hash) % TILE_COLORS.length]!;
}

export function projectDeadlineLabel(
  project: Project,
  status: ProjectStatus,
  now: number,
  t: Strings,
): string {
  if (status === "done" && project.completedAt)
    return t.project.completedOn(formatDate(project.completedAt, now, t));
  if (!project.deadline) return t.project.noDeadline;
  const due = dueDate(project.deadline).getTime();
  if (status === "overdue")
    return t.project.overdueBy(formatDuration(now - due, t));
  if (status === "soon")
    return t.dueIn(
      formatDuration(due - now, t),
      formatDeadline(project.deadline, now, t),
    );
  return t.dueOn(formatDeadline(project.deadline, now, t));
}

export interface ProjectStats {
  total: number;
  done: number;
  failed: number;
  overdue: number;
  soon: number;
  backlog: number;
}

export function projectStats(
  projectId: string,
  tasks: Task[],
  now: number,
  warningDays: Record<Task["priority"], number>,
): ProjectStats {
  const stats: ProjectStats = {
    total: 0,
    done: 0,
    failed: 0,
    overdue: 0,
    soon: 0,
    backlog: 0,
  };
  for (const task of tasks) {
    if (task.projectId !== projectId) continue;
    if (task.backlog) {
      stats.backlog++;
      continue;
    }
    stats.total++;
    const status = taskStatus(task, now, warningDays);
    if (status === "done") stats.done++;
    else if (status === "failed") stats.failed++;
    else if (status === "overdue") stats.overdue++;
    else if (status === "soon") stats.soon++;
  }
  return stats;
}

export function ProgressBar({ done, total }: { done: number; total: number }) {
  const t = useT();
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div
      className="progress"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={t.project.progressAria}
    >
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Rounded square with the first letter of a name, used for projects and lists. */
export function LetterTile({
  name,
  color,
  size = 40,
}: {
  name: string;
  color: string;
  size?: number;
}) {
  return (
    <span
      className="project-tile"
      style={
        {
          "--tile": color,
          width: size,
          height: size,
          fontSize: size * 0.42,
        } as CSSProperties
      }
      aria-hidden="true"
    >
      {initialOf(name)}
    </span>
  );
}

export function ProjectTile({
  project,
  size = 40,
}: {
  project: Project;
  size?: number;
}) {
  return (
    <LetterTile
      name={project.name}
      color={projectColor(project.id)}
      size={size}
    />
  );
}

export function ProjectCard({
  project,
  now,
  onMenu,
}: {
  project: Project;
  now: number;
  onMenu: (project: Project) => void;
}) {
  const { tasks, settings } = useData();
  const t = useT();
  const status = projectStatus(project, now, settings.warningDays);
  const stats = projectStats(project.id, tasks, now, settings.warningDays);
  const pct = stats.total ? Math.round((stats.done / stats.total) * 100) : 0;
  const longPress = useLongPress(() => onMenu(project));

  return (
    <article
      className="project-card"
      data-status={status}
      onClick={() => {
        if (!longPress.consumeClick()) navigate(`/projects/${project.id}`);
      }}
      {...longPress.handlers}
    >
      <div className="project-row">
        <ProjectTile project={project} />
        <div className="project-titles">
          <h3 className="project-name">{project.name}</h3>
          <p className="project-due">
            {projectDeadlineLabel(project, status, now, t)}
          </p>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label={t.optionsFor(project.name)}
          onClick={(e) => {
            e.stopPropagation();
            onMenu(project);
          }}
        >
          <Ellipsis size={18} />
        </button>
      </div>
      {project.description && (
        <p className="project-desc">{project.description}</p>
      )}
      <ProgressBar done={stats.done} total={stats.total} />
      <div className="project-foot">
        <span className="project-count">
          {stats.total
            ? t.project.progress(stats.done, stats.total, pct)
            : t.project.noTasks}
        </span>
        <div className="project-pills">
          {stats.overdue > 0 && (
            <span className="count-pill danger">
              {t.project.countOverdue(stats.overdue)}
            </span>
          )}
          {stats.soon > 0 && (
            <span className="count-pill warning">
              {t.project.countSoon(stats.soon)}
            </span>
          )}
          {stats.failed > 0 && (
            <span className="count-pill danger">
              {t.project.countFailed(stats.failed)}
            </span>
          )}
          <StatusLozenge status={status} label={t.project.status[status]} />
        </div>
      </div>
    </article>
  );
}

/** Project create/edit sheet, context menu and delete confirmation, shared by the list and detail screens. */
export function useProjectUi({ onDeleted }: { onDeleted?: () => void } = {}) {
  const { projects, tasks } = useData();
  const actions = useActions();
  const toast = useToast();
  const t = useT();
  const [form, setForm] = useState<{ projectId?: string } | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const find = (id: string | null | undefined) =>
    id ? projects.find((p) => p.id === id) : undefined;
  const menuProject = find(menuId);
  const confirmProject = find(confirmId);
  const editProject = find(form?.projectId);

  const remove = (project: Project) => {
    const ownTasks = tasks.filter((x) => x.projectId === project.id);
    actions.deleteProject(project.id);
    onDeleted?.();
    toast({
      message: t.project.deleted,
      action: {
        label: t.undo,
        onClick: () =>
          actions.restore({ tasks: ownTasks, projects: [project] }),
      },
    });
  };

  const menuActions = (
    project: Project,
    includeOpen: boolean,
  ): SheetAction[] => [
    ...(includeOpen
      ? [
          {
            label: t.open,
            icon: <FolderOpen size={18} />,
            onSelect: () => navigate(`/projects/${project.id}`),
          },
        ]
      : []),
    {
      label: t.edit,
      icon: <Pencil size={18} />,
      onSelect: () => setForm({ projectId: project.id }),
    },
    project.completedAt
      ? {
          label: t.project.reopen,
          icon: <RotateCcw size={18} />,
          onSelect: () => actions.setProjectDone(project.id, false),
        }
      : {
          label: t.project.markComplete,
          icon: <CircleCheck size={18} />,
          onSelect: () => actions.setProjectDone(project.id, true),
        },
    {
      label: t.delete,
      icon: <Trash2 size={18} />,
      danger: true,
      onSelect: () => setConfirmId(project.id),
    },
  ];

  const taskCount = confirmProject
    ? tasks.filter((x) => x.projectId === confirmProject.id).length
    : 0;

  const ui = (includeOpen: boolean) => (
    <>
      {form && (!form.projectId || editProject) && (
        <ProjectForm
          project={editProject}
          openAfterCreate={!form.projectId}
          onClose={() => setForm(null)}
        />
      )}
      {menuProject && (
        <ActionSheet
          title={menuProject.name}
          actions={menuActions(menuProject, includeOpen)}
          onClose={() => setMenuId(null)}
        />
      )}
      {confirmProject && (
        <ActionSheet
          title={t.project.deleteTitle(confirmProject.name)}
          message={t.project.deleteMessage(taskCount)}
          actions={[
            {
              label: t.project.deleteConfirm,
              icon: <Trash2 size={18} />,
              danger: true,
              onSelect: () => remove(confirmProject),
            },
          ]}
          onClose={() => setConfirmId(null)}
        />
      )}
    </>
  );

  return {
    ui,
    newProject: () => setForm({}),
    openMenu: (project: Project) => setMenuId(project.id),
  };
}
