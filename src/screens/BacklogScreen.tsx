import { Archive, ListChecks } from "lucide-react";
import type { Task } from "../types";
import { EmptyState, Fab, ScreenHeader } from "../components/layout";
import { ProjectTile } from "../components/ProjectUi";
import { TaskCard } from "../components/TaskCard";
import { useTaskUi } from "../components/TaskList";
import { useT } from "../lib/i18n";
import { useNow } from "../lib/now";
import { compareTasks } from "../lib/status";
import { useData } from "../lib/store";

export function BacklogScreen() {
  const { tasks, projects, settings } = useData();
  const t = useT();
  const now = useNow();
  const taskUi = useTaskUi(null);
  const cmp = compareTasks(settings.sortBy);
  const backlog = tasks.filter((x) => x.backlog);

  const general = backlog.filter((x) => x.projectId === null).sort(cmp);
  const byProject = projects
    .map((project) => ({
      project,
      items: backlog.filter((x) => x.projectId === project.id).sort(cmp),
    }))
    .filter((group) => group.items.length > 0);

  const renderCards = (items: Task[], projectName?: string) =>
    items.map((task) => (
      <TaskCard
        key={task.id}
        task={task}
        status="ok"
        now={now}
        variant="backlog"
        projectName={projectName}
        showProject={false}
        onOpen={taskUi.openTask}
        onMenu={taskUi.openMenu}
        onActivate={taskUi.activate}
      />
    ));

  return (
    <>
      <ScreenHeader
        title={t.tabs.backlog}
        subtitle={
          backlog.length
            ? t.backlog.subtitle(backlog.length)
            : t.backlog.subtitleEmpty
        }
      />
      <main className="screen">
        {backlog.length === 0 ? (
          <EmptyState
            icon={<Archive size={28} />}
            title={t.backlog.emptyTitle}
            text={t.backlog.emptyText}
            action={
              <button
                type="button"
                className="btn btn-secondary"
                onClick={taskUi.newTask}
              >
                {t.backlog.addTask}
              </button>
            }
          />
        ) : (
          <div className="groups">
            {general.length > 0 && (
              <section className="group" data-status="backlog">
                <div className="group-header static">
                  <span className="group-icon">
                    <ListChecks size={16} />
                  </span>
                  <h2 className="group-title">{t.backlog.generalGroup}</h2>
                  <span className="group-count">{general.length}</span>
                </div>
                <div className="group-list">{renderCards(general)}</div>
              </section>
            )}
            {byProject.map(({ project, items }) => (
              <section key={project.id} className="group" data-status="backlog">
                <div className="group-header static">
                  <ProjectTile project={project} size={22} />
                  <h2 className="group-title">{project.name}</h2>
                  <span className="group-count">{items.length}</span>
                </div>
                <div className="group-list">
                  {renderCards(items, project.name)}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
      <Fab label={t.task.new} onClick={taskUi.newTask} />
      {taskUi.ui}
    </>
  );
}
