import { useEffect, type ReactNode } from "react";
import { TabBar, UpdatePrompt } from "./components/layout";
import { ToastProvider, useToast } from "./components/Toast";
import { useBackgroundJobs } from "./lib/background";
import { strings } from "./lib/i18n";
import { NowProvider, useNow } from "./lib/now";
import { tabOf, useRoute } from "./lib/router";
import { taskStatus } from "./lib/status";
import { StoreProvider, useData } from "./lib/store";
import { useApplyTheme } from "./lib/theme";
import { BacklogScreen } from "./screens/BacklogScreen";
import { ListDetailScreen } from "./screens/ListDetailScreen";
import { ListsScreen } from "./screens/ListsScreen";
import { ProjectDetailScreen } from "./screens/ProjectDetailScreen";
import { ProjectsScreen } from "./screens/ProjectsScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { TasksScreen } from "./screens/TasksScreen";

function Shell() {
  const route = useRoute();
  const { settings, tasks } = useData();
  const now = useNow();
  useApplyTheme(settings.theme);
  useBackgroundJobs();

  // Lets CSS, screen readers and the browser's font fallback know which language is shown.
  useEffect(() => {
    document.documentElement.lang = settings.language;
  }, [settings.language]);

  const routeKey =
    route.name === "project" || route.name === "list"
      ? `${route.name}:${route.id}`
      : route.name;
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [routeKey]);

  let overdue = 0;
  let soon = 0;
  for (const task of tasks) {
    if (task.projectId !== null || task.backlog) continue;
    const status = taskStatus(task, now, settings.warningDays);
    if (status === "overdue") overdue++;
    else if (status === "soon") soon++;
  }
  const backlogCount = tasks.filter((x) => x.backlog).length;

  let screen: ReactNode;
  switch (route.name) {
    case "tasks":
      screen = <TasksScreen />;
      break;
    case "lists":
      screen = <ListsScreen />;
      break;
    case "list":
      screen = <ListDetailScreen key={route.id} id={route.id} />;
      break;
    case "projects":
      screen = <ProjectsScreen />;
      break;
    case "project":
      screen = <ProjectDetailScreen key={route.id} id={route.id} />;
      break;
    case "backlog":
      screen = <BacklogScreen />;
      break;
    case "settings":
      screen = <SettingsScreen />;
      break;
  }

  return (
    <div className="app">
      {screen}
      <TabBar
        active={tabOf(route)}
        badges={{
          tasks: {
            count: overdue + soon,
            tone: overdue ? "danger" : "warning",
          },
          backlog: { count: backlogCount, tone: "neutral" },
        }}
      />
      <UpdatePrompt />
    </div>
  );
}

function PersistentStore({ children }: { children: ReactNode }) {
  const toast = useToast();
  return (
    <StoreProvider
      onSaveError={() => {
        // This callback sits outside the store's context, so it reads the language from <html lang>.
        const lang = document.documentElement.lang === "ka" ? "ka" : "en";
        toast({ message: strings(lang).saveFailed, duration: 6000 });
      }}
    >
      {children}
    </StoreProvider>
  );
}

export function App() {
  return (
    <ToastProvider>
      <PersistentStore>
        <NowProvider>
          <Shell />
        </NowProvider>
      </PersistentStore>
    </ToastProvider>
  );
}
