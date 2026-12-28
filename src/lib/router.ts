import { useSyncExternalStore } from "react";

export type Route =
  | { name: "tasks" }
  | { name: "lists" }
  | { name: "list"; id: string }
  | { name: "projects" }
  | { name: "project"; id: string }
  | { name: "backlog" }
  | { name: "settings" };

export type TabName = "tasks" | "lists" | "projects" | "backlog";

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  switch (parts[0]) {
    case "lists":
      return parts[1]
        ? { name: "list", id: decodeURIComponent(parts[1]) }
        : { name: "lists" };
    case "projects":
      return parts[1]
        ? { name: "project", id: decodeURIComponent(parts[1]) }
        : { name: "projects" };
    case "backlog":
      return { name: "backlog" };
    case "settings":
      return { name: "settings" };
    default:
      return { name: "tasks" };
  }
}

export function tabOf(route: Route): TabName | null {
  if (route.name === "project") return "projects";
  if (route.name === "list") return "lists";
  if (route.name === "settings") return null;
  return route.name;
}

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    window.addEventListener("popstate", notify);
    window.addEventListener("hashchange", notify);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener("popstate", notify);
      window.removeEventListener("hashchange", notify);
    }
  };
}

const getHash = () => window.location.hash;

export function useRoute(): Route {
  return parseRoute(useSyncExternalStore(subscribe, getHash));
}

interface HistoryState {
  depth?: number;
}

const currentDepth = () =>
  (window.history.state as HistoryState | null)?.depth ?? 0;

/**
 * Tabs replace the history entry (so Back doesn't walk through every tab you visited);
 * drilling into a project, list or settings pushes one, so Back / swipe-back returns.
 */
export function navigate(
  path: string,
  { replace = false }: { replace?: boolean } = {},
) {
  const url = `#${path}`;
  if (window.location.hash === url) return;
  if (replace)
    window.history.replaceState(
      { depth: currentDepth() } satisfies HistoryState,
      "",
      url,
    );
  else
    window.history.pushState(
      { depth: currentDepth() + 1 } satisfies HistoryState,
      "",
      url,
    );
  notify();
}

/** Back within the app if we pushed an entry, otherwise go to the given parent route. */
export function goBack(fallback: string) {
  if (currentDepth() > 0) window.history.back();
  else navigate(fallback, { replace: true });
}
