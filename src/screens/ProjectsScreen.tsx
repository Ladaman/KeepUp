import { FolderKanban } from "lucide-react";
import type { Project, ProjectStatus } from "../types";
import { EmptyState, Fab, ScreenHeader } from "../components/layout";
import { ProjectCard, useProjectUi } from "../components/ProjectUi";
import { useT } from "../lib/i18n";
import { useNow } from "../lib/now";
import { dueDate, projectStatus } from "../lib/status";
import { useData } from "../lib/store";

const STATUS_RANK: Record<ProjectStatus, number> = {
  overdue: 0,
  soon: 1,
  ok: 2,
  done: 3,
};

export function ProjectsScreen() {
  const { projects, settings } = useData();
  const t = useT();
  const now = useNow();
  const projectUi = useProjectUi();

  const deadlineOf = (p: Project) =>
    p.deadline ? dueDate(p.deadline).getTime() : Number.POSITIVE_INFINITY;
  const rank = (p: Project) =>
    STATUS_RANK[projectStatus(p, now, settings.warningDays)];
  const active = projects
    .filter((p) => !p.completedAt)
    .sort(
      (a, b) =>
        rank(a) - rank(b) ||
        deadlineOf(a) - deadlineOf(b) ||
        b.createdAt.localeCompare(a.createdAt),
    );
  const completed = projects
    .filter((p) => p.completedAt)
    .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));

  return (
    <>
      <ScreenHeader
        title={t.tabs.projects}
        subtitle={
          projects.length
            ? t.projects.subtitle(active.length, completed.length)
            : t.projects.subtitleEmpty
        }
      />
      <main className="screen">
        {projects.length === 0 ? (
          <EmptyState
            icon={<FolderKanban size={28} />}
            title={t.projects.emptyTitle}
            text={t.projects.emptyText}
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={projectUi.newProject}
              >
                {t.projects.create}
              </button>
            }
          />
        ) : (
          <>
            {active.length > 0 && (
              <div className="card-list">
                {active.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    now={now}
                    onMenu={projectUi.openMenu}
                  />
                ))}
              </div>
            )}
            {completed.length > 0 && (
              <>
                <h2 className="list-heading">{t.projects.completedHeading}</h2>
                <div className="card-list">
                  {completed.map((project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      now={now}
                      onMenu={projectUi.openMenu}
                    />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </main>
      <Fab label={t.project.new} onClick={projectUi.newProject} />
      {projectUi.ui(true)}
    </>
  );
}
