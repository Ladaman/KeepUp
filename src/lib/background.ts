import { useEffect } from "react";
import type { Task, TaskStatus } from "../types";
import { formatDeadline, formatDuration } from "./dates";
import { strings } from "./i18n";
import {
  notificationState,
  setAppBadge,
  showNotification,
} from "./notifications";
import { useNow } from "./now";
import { DAY_MS, dueDate, reminderKey, taskStatus } from "./status";
import { useActions, useData } from "./store";

/**
 * Runs while the app is open:
 * - keeps the app icon badge equal to the number of overdue + due-soon tasks,
 * - sends one reminder per task when it turns "due soon" and again when it turns "overdue",
 * - deletes completed tasks after the configured number of days.
 *
 * There is no server, so nothing can wake the app up: reminders are delivered while the app
 * is open or the next time it is opened. Done, failed and backlog tasks never remind.
 */
export function useBackgroundJobs() {
  const { tasks, projects, settings, notified } = useData();
  const actions = useActions();
  const now = useNow();

  useEffect(() => {
    const attention: { task: Task; status: TaskStatus }[] = [];
    for (const task of tasks) {
      if (task.backlog || task.completedAt || task.failedAt) continue;
      const status = taskStatus(task, now, settings.warningDays);
      if (status === "overdue" || status === "soon")
        attention.push({ task, status });
    }

    setAppBadge(settings.appBadge ? attention.length : 0);

    if (!settings.notifications || notificationState() !== "granted") return;

    const fresh = attention.filter(({ task, status }) => {
      if (status === "soon" ? !settings.notifyDueSoon : !settings.notifyOverdue)
        return false;
      return !notified[reminderKey(task, status)];
    });
    if (!fresh.length) return;

    // Mark first so a re-render can't send the same reminder twice.
    actions.markNotified(
      fresh.map(({ task, status }) => reminderKey(task, status)),
    );

    // Skip tasks that were already in this state when last saved: the user just saw it.
    const toSend = fresh.filter(
      ({ task, status }) =>
        taskStatus(task, Date.parse(task.updatedAt), settings.warningDays) !==
        status,
    );
    if (!toSend.length) return;

    const t = strings(settings.language);

    if (toSend.length > 3) {
      const overdue = toSend.filter((r) => r.status === "overdue").length;
      void showNotification("KeepUp", {
        body: t.notify.summary(overdue, toSend.length - overdue),
        tag: "keepup-summary",
        data: { url: "/#/tasks" },
      });
      return;
    }

    for (const { task, status } of toSend) {
      const project = task.projectId
        ? projects.find((p) => p.id === task.projectId)
        : undefined;
      const due = task.deadline ? dueDate(task.deadline).getTime() : now;
      const detail =
        status === "overdue"
          ? t.notify.wasDue(
              task.deadline ? formatDeadline(task.deadline, now, t) : "",
            )
          : t.notify.dueIn(
              formatDuration(due - now, t),
              t.priorityLevel[task.priority],
            );
      void showNotification(
        status === "overdue"
          ? t.notify.overdueTitle(task.title)
          : t.notify.soonTitle(task.title),
        {
          body: project ? `${project.name} · ${detail}` : detail,
          tag: `keepup-task-${task.id}`,
          data: { url: project ? `/#/projects/${project.id}` : "/#/tasks" },
        },
      );
    }
  }, [tasks, projects, settings, notified, now, actions]);

  useEffect(() => {
    if (!settings.autoClearDoneDays) return;
    const cutoff = now - settings.autoClearDoneDays * DAY_MS;
    const expired = tasks
      .filter((t) => t.completedAt && Date.parse(t.completedAt) < cutoff)
      .map((t) => t.id);
    if (expired.length) actions.deleteTasks(expired);
  }, [tasks, settings.autoClearDoneDays, now, actions]);
}
