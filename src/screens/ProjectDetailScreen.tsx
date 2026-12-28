import {
  Archive,
  ChevronRight,
  Ellipsis,
  FolderX,
  ListPlus,
} from "lucide-react";
import { EmptyState, Fab, ScreenHeader } from "../components/layout";
import {
  ProgressBar,
  ProjectTile,
  projectDeadlineLabel,
  projectStats,
  useProjectUi,
} from "../components/ProjectUi";
import { StatTiles } from "./TasksScreen";
import { StatusLozenge, TaskSections, useTaskUi } from "../components/TaskList";
import { useT } from "../lib/i18n";
import { useNow } from "../lib/now";
import { goBack, navigate } from "../lib/router";
import { projectStatus } from "../lib/status";
import { useData } from "../lib/store";

export function ProjectDetailScreen({ id }: { id: string }) {
  const { projects, tasks, settings } = useData();
  const t = useT();
  const now = useNow();
  const project = projects.find((p) => p.id === id);
  const taskUi = useTaskUi(id);
  const projectUi = useProjectUi({
    onDeleted: () => navigate("/projects", { replace: true }),
  });
  const back = () => goBack("/projects");

  if (!project) {
    return (
      <>
        <ScreenHeader title={t.project.eyebrow} onBack={back} avatar={false} />
        <main className="screen">
          <EmptyState
            icon={<FolderX size={28} />}
            title={t.project.notFound}
            text={t.project.notFoundText}
            action={
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigate("/projects", { replace: true })}
              >
                {t.project.backToList}
              </button>
            }
          />
        </main>
      </>
    );
  }

  const status = projectStatus(project, now, settings.warningDays);
  const stats = projectStats(project.id, tasks, now, settings.warningDays);
  const projectTasks = tasks.filter(
    (x) => x.projectId === project.id && !x.backlog,
  );
  const pct = stats.total ? Math.round((stats.done / stats.total) * 100) : 0;

  return (
    <>
      <ScreenHeader
        onBack={back}
        eyebrow={t.project.eyebrow}
        title={project.name}
        avatar={false}
        actions={
          <button
            type="button"
            className="icon-btn"
            aria-label={t.project.options}
            onClick={() => projectUi.openMenu(project)}
          >
            <Ellipsis size={20} />
          </button>
        }
      />
      <main className="screen">
        <section className="overview" data-status={status}>
          <div className="overview-top">
            <ProjectTile project={project} size={44} />
            <div className="overview-titles">
              <StatusLozenge status={status} label={t.project.status[status]} />
              <p className="overview-due">
                {projectDeadlineLabel(project, status, now, t)}
              </p>
            </div>
          </div>
          {project.description && (
            <p className="overview-desc">{project.description}</p>
          )}
          <ProgressBar done={stats.done} total={stats.total} />
          <p className="overview-progress">
            {stats.total
              ? t.project.progressLong(stats.done, stats.total, pct)
              : t.project.noTasks}
          </p>
          {stats.backlog > 0 && (
            <button
              type="button"
              className="link-row"
              onClick={() => navigate("/backlog", { replace: true })}
            >
              <Archive size={16} />
              <span>{t.backlog.inProject(stats.backlog)}</span>
              <ChevronRight size={16} />
            </button>
          )}
        </section>

        {projectTasks.length === 0 ? (
          <EmptyState
            icon={<ListPlus size={28} />}
            title={t.project.emptyTitle}
            text={t.project.emptyText}
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={taskUi.newTask}
              >
                {t.project.addTask}
              </button>
            }
          />
        ) : (
          <>
            <StatTiles tasks={projectTasks} />
            <TaskSections
              tasks={projectTasks}
              onOpen={taskUi.openTask}
              onMenu={taskUi.openMenu}
              onToggleDone={taskUi.toggleDone}
            />
          </>
        )}
      </main>
      <Fab label={t.project.newTask} onClick={taskUi.newTask} />
      {taskUi.ui}
      {projectUi.ui(false)}
    </>
  );
}
