import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type Dispatch,
  type ReactNode,
} from "react";
import type {
  AppData,
  Deadline,
  ListColor,
  ListItem,
  Priority,
  Project,
  Settings,
  Task,
  TodoList,
} from "../types";
import { createId } from "./id";
import {
  STORAGE_KEY,
  emptyData,
  loadData,
  normalizeData,
  saveData,
} from "./storage";

export interface TaskInput {
  title: string;
  description: string;
  deadline: Deadline | null;
  priority: Priority;
}

export interface ProjectInput {
  name: string;
  description: string;
  deadline: Deadline | null;
}

export interface ListInput {
  name: string;
  description: string;
  color: ListColor;
}

type TaskPatch = Partial<Omit<Task, "id" | "createdAt" | "updatedAt">>;
type ProjectPatch = Partial<Omit<Project, "id" | "createdAt" | "updatedAt">>;
type ListPatch = Partial<Omit<TodoList, "id" | "createdAt" | "updatedAt">>;
type ItemPatch = Partial<Pick<ListItem, "title" | "doneAt">>;

/** Snapshot of deleted records, used by Undo. */
export interface Restorable {
  tasks?: Task[];
  projects?: Project[];
  lists?: TodoList[];
  listItems?: ListItem[];
}

type Action =
  | { type: "replace"; data: AppData }
  | { type: "addTask"; task: Task }
  | { type: "updateTask"; id: string; patch: TaskPatch; at: string }
  | { type: "deleteTasks"; ids: string[] }
  | { type: "restore"; records: Restorable }
  | { type: "addProject"; project: Project }
  | { type: "updateProject"; id: string; patch: ProjectPatch; at: string }
  | { type: "deleteProject"; id: string }
  | { type: "addList"; list: TodoList }
  | { type: "updateList"; id: string; patch: ListPatch; at: string }
  | { type: "deleteList"; id: string }
  | { type: "addItem"; item: ListItem }
  | { type: "updateItem"; id: string; patch: ItemPatch; at: string }
  | { type: "deleteItems"; ids: string[] }
  | { type: "updateSettings"; patch: Partial<Settings> }
  | { type: "markNotified"; keys: string[]; at: string };

function withoutNotified(
  notified: AppData["notified"],
  taskIds: Set<string>,
): AppData["notified"] {
  const next: AppData["notified"] = {};
  for (const [key, value] of Object.entries(notified)) {
    if (!taskIds.has(key.slice(0, key.indexOf("|")))) next[key] = value;
  }
  return next;
}

/** Adds records that aren't already present (by id). */
function mergeNew<T extends { id: string }>(
  current: T[],
  incoming: T[] | undefined,
): T[] {
  if (!incoming?.length) return current;
  const ids = new Set(current.map((x) => x.id));
  return [...current, ...incoming.filter((x) => !ids.has(x.id))];
}

function patchById<T extends { id: string; updatedAt: string }>(
  items: T[],
  id: string,
  patch: Partial<NoInfer<T>>,
  at: string,
): T[] {
  return items.map((x) =>
    x.id === id ? { ...x, ...patch, updatedAt: at } : x,
  );
}

function reducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case "replace":
      return action.data;
    case "addTask":
      return { ...state, tasks: [...state.tasks, action.task] };
    case "updateTask":
      return {
        ...state,
        tasks: patchById(state.tasks, action.id, action.patch, action.at),
      };
    case "deleteTasks": {
      const ids = new Set(action.ids);
      return {
        ...state,
        tasks: state.tasks.filter((t) => !ids.has(t.id)),
        notified: withoutNotified(state.notified, ids),
      };
    }
    case "restore": {
      const { records } = action;
      return {
        ...state,
        projects: mergeNew(state.projects, records.projects),
        tasks: mergeNew(state.tasks, records.tasks),
        lists: mergeNew(state.lists, records.lists),
        listItems: mergeNew(state.listItems, records.listItems),
      };
    }
    case "addProject":
      return { ...state, projects: [...state.projects, action.project] };
    case "updateProject":
      return {
        ...state,
        projects: patchById(state.projects, action.id, action.patch, action.at),
      };
    case "deleteProject": {
      const removed = new Set(
        state.tasks.filter((t) => t.projectId === action.id).map((t) => t.id),
      );
      return {
        ...state,
        projects: state.projects.filter((p) => p.id !== action.id),
        tasks: state.tasks.filter((t) => !removed.has(t.id)),
        notified: withoutNotified(state.notified, removed),
      };
    }
    case "addList":
      return { ...state, lists: [...state.lists, action.list] };
    case "updateList":
      return {
        ...state,
        lists: patchById(state.lists, action.id, action.patch, action.at),
      };
    case "deleteList":
      return {
        ...state,
        lists: state.lists.filter((l) => l.id !== action.id),
        listItems: state.listItems.filter((i) => i.listId !== action.id),
      };
    case "addItem":
      return { ...state, listItems: [...state.listItems, action.item] };
    case "updateItem":
      return {
        ...state,
        listItems: patchById(
          state.listItems,
          action.id,
          action.patch,
          action.at,
        ),
      };
    case "deleteItems": {
      const ids = new Set(action.ids);
      return {
        ...state,
        listItems: state.listItems.filter((i) => !ids.has(i.id)),
      };
    }
    case "updateSettings":
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case "markNotified": {
      const notified = { ...state.notified };
      for (const key of action.keys) notified[key] = action.at;
      return { ...state, notified };
    }
  }
}

function createActions(dispatch: Dispatch<Action>) {
  const nowIso = () => new Date().toISOString();
  const trimmed = <T extends Record<string, unknown>>(
    patch: T,
    keys: (keyof T)[],
  ): T => {
    const clean = { ...patch };
    for (const key of keys) {
      if (typeof clean[key] === "string")
        clean[key] = (clean[key] as string).trim() as T[keyof T];
    }
    return clean;
  };

  return {
    addTask(
      input: TaskInput,
      where: { projectId: string | null; backlog: boolean },
    ): Task {
      const at = nowIso();
      const task: Task = {
        id: createId(),
        title: input.title.trim(),
        description: input.description.trim(),
        deadline: input.deadline,
        priority: input.priority,
        projectId: where.projectId,
        backlog: where.backlog,
        completedAt: null,
        failedAt: null,
        createdAt: at,
        updatedAt: at,
      };
      dispatch({ type: "addTask", task });
      return task;
    },
    updateTask(id: string, patch: TaskPatch) {
      dispatch({
        type: "updateTask",
        id,
        patch: trimmed(patch, ["title", "description"]),
        at: nowIso(),
      });
    },
    /** Done and failed are mutually exclusive; setting one clears the other. */
    setDone(id: string, done: boolean) {
      dispatch({
        type: "updateTask",
        id,
        patch: { completedAt: done ? nowIso() : null, failedAt: null },
        at: nowIso(),
      });
    },
    setFailed(id: string, failed: boolean) {
      dispatch({
        type: "updateTask",
        id,
        patch: { failedAt: failed ? nowIso() : null, completedAt: null },
        at: nowIso(),
      });
    },
    /** Moving a task to the backlog also reopens it, since the backlog holds open work. */
    setBacklog(id: string, backlog: boolean) {
      const patch: TaskPatch = backlog
        ? { backlog, completedAt: null, failedAt: null }
        : { backlog };
      dispatch({ type: "updateTask", id, patch, at: nowIso() });
    },
    deleteTasks(ids: string[]) {
      dispatch({ type: "deleteTasks", ids });
    },
    restore(records: Restorable) {
      dispatch({ type: "restore", records });
    },
    addProject(input: ProjectInput): Project {
      const at = nowIso();
      const project: Project = {
        id: createId(),
        name: input.name.trim(),
        description: input.description.trim(),
        deadline: input.deadline,
        completedAt: null,
        createdAt: at,
        updatedAt: at,
      };
      dispatch({ type: "addProject", project });
      return project;
    },
    updateProject(id: string, patch: ProjectPatch) {
      dispatch({
        type: "updateProject",
        id,
        patch: trimmed(patch, ["name", "description"]),
        at: nowIso(),
      });
    },
    setProjectDone(id: string, done: boolean) {
      dispatch({
        type: "updateProject",
        id,
        patch: { completedAt: done ? nowIso() : null },
        at: nowIso(),
      });
    },
    deleteProject(id: string) {
      dispatch({ type: "deleteProject", id });
    },
    addList(input: ListInput): TodoList {
      const at = nowIso();
      const list: TodoList = {
        id: createId(),
        name: input.name.trim(),
        description: input.description.trim(),
        color: input.color,
        createdAt: at,
        updatedAt: at,
      };
      dispatch({ type: "addList", list });
      return list;
    },
    updateList(id: string, patch: ListPatch) {
      dispatch({
        type: "updateList",
        id,
        patch: trimmed(patch, ["name", "description"]),
        at: nowIso(),
      });
    },
    deleteList(id: string) {
      dispatch({ type: "deleteList", id });
    },
    addItem(listId: string, title: string): ListItem {
      const at = nowIso();
      const item: ListItem = {
        id: createId(),
        listId,
        title: title.trim(),
        doneAt: null,
        createdAt: at,
        updatedAt: at,
      };
      dispatch({ type: "addItem", item });
      return item;
    },
    renameItem(id: string, title: string) {
      dispatch({
        type: "updateItem",
        id,
        patch: { title: title.trim() },
        at: nowIso(),
      });
    },
    setItemDone(id: string, done: boolean) {
      dispatch({
        type: "updateItem",
        id,
        patch: { doneAt: done ? nowIso() : null },
        at: nowIso(),
      });
    },
    deleteItems(ids: string[]) {
      dispatch({ type: "deleteItems", ids });
    },
    updateSettings(patch: Partial<Settings>) {
      dispatch({ type: "updateSettings", patch });
    },
    markNotified(keys: string[]) {
      if (keys.length) dispatch({ type: "markNotified", keys, at: nowIso() });
    },
    replaceAll(data: AppData) {
      dispatch({ type: "replace", data });
    },
    resetAll() {
      dispatch({ type: "replace", data: emptyData() });
    },
  };
}

export type Actions = ReturnType<typeof createActions>;

const DataContext = createContext<AppData | null>(null);
const ActionsContext = createContext<Actions | null>(null);

export function StoreProvider({
  children,
  onSaveError,
}: {
  children: ReactNode;
  onSaveError: () => void;
}) {
  const [state, dispatch] = useReducer(reducer, undefined, loadData);
  const actions = useMemo(() => createActions(dispatch), []);
  const lastSaved = useRef<string | null>(null);
  const onSaveErrorRef = useRef(onSaveError);
  onSaveErrorRef.current = onSaveError;

  // Persist every change. The comparison skips redundant writes (first render, cross-tab syncs).
  useEffect(() => {
    const serialized = JSON.stringify(state);
    if (serialized === lastSaved.current) return;
    if (saveData(serialized)) lastSaved.current = serialized;
    else onSaveErrorRef.current();
  }, [state]);

  // Keep several open tabs/windows in sync.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || event.newValue === lastSaved.current)
        return;
      lastSaved.current = event.newValue;
      try {
        dispatch({
          type: "replace",
          data: event.newValue
            ? normalizeData(JSON.parse(event.newValue))
            : emptyData(),
        });
      } catch {
        // Ignore unreadable writes from elsewhere; our next save overwrites them.
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return (
    <ActionsContext.Provider value={actions}>
      <DataContext.Provider value={state}>{children}</DataContext.Provider>
    </ActionsContext.Provider>
  );
}

export function useData(): AppData {
  const data = useContext(DataContext);
  if (!data) throw new Error("useData must be used inside <StoreProvider>");
  return data;
}

export function useActions(): Actions {
  const actions = useContext(ActionsContext);
  if (!actions)
    throw new Error("useActions must be used inside <StoreProvider>");
  return actions;
}

export function useSettings(): Settings {
  return useData().settings;
}
