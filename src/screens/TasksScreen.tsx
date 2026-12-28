import { ListChecks } from "lucide-react";
import type { Task, TaskStatus } from "../types";
import { EmptyState, Fab, ScreenHeader } from "../components/layout";
import { SECTION_ORDER, TaskSections, useTaskUi } from "../components/TaskList";
import { formatHeaderDate, greeting } from "../lib/dates";
import { useT } from "../lib/i18n";
import { useNow } from "../lib/now";
import { taskStatus } from "../lib/status";
import { useData } from "../lib/store";

/** One tile per status. Tapping a tile scrolls to its group. The strip scrolls sideways on narrow screens. */
export function StatTiles({ tasks }: { tasks: Task[] }) {
  const { settings } = useData();
  const t = useT();
  const now = useNow();
  const counts: Record<TaskStatus, number> = {
    overdue: 0,
    soon: 0,
    ok: 0,
    done: 0,
    failed: 0,
  };
  for (const task of tasks)
    counts[taskStatus(task, now, settings.warningDays)]++;

  return (
    <div className="stats">
      {SECTION_ORDER.map((status) => (
        <button
          key={status}
          type="button"
          className="stat"
          data-status={status}
          disabled={counts[status] === 0}
          onClick={() =>
            document
              .getElementById(`section-${status}`)
              ?.scrollIntoView({ behavior: "smooth", block: "start" })
          }
        >
          <span className="stat-value">{counts[status]}</span>
          <span className="stat-label">{t.status[status]}</span>
        </button>
      ))}
    </div>
  );
}

export function TasksScreen() {
  const { tasks, settings } = useData();
  const t = useT();
  const now = useNow();
  const taskUi = useTaskUi(null);
  const mainTasks = tasks.filter((x) => x.projectId === null && !x.backlog);
  const firstName = settings.userName.trim().split(/\s+/)[0];
  const hello = greeting(now, t);

  return (
    <>
      <ScreenHeader
        title={firstName ? t.greetingWithName(hello, firstName) : hello}
        subtitle={formatHeaderDate(now, t)}
      />
      <main className="screen">
        {mainTasks.length === 0 ? (
          <EmptyState
            icon={<ListChecks size={28} />}
            title={t.tasksScreen.emptyTitle}
            text={t.tasksScreen.emptyText}
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={taskUi.newTask}
              >
                {t.tasksScreen.addFirst}
              </button>
            }
          />
        ) : (
          <>
            <StatTiles tasks={mainTasks} />
            <TaskSections
              tasks={mainTasks}
              onOpen={taskUi.openTask}
              onMenu={taskUi.openMenu}
              onToggleDone={taskUi.toggleDone}
            />
          </>
        )}
      </main>
      <Fab label={t.task.new} onClick={taskUi.newTask} />
      {taskUi.ui}
    </>
  );
}
