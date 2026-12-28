import type {
  Language,
  ListColor,
  Priority,
  ProjectStatus,
  SortBy,
  TaskStatus,
  ThemePreference,
} from "../types";
import { useSettings } from "./store";

/** Language names are always shown in their own language so they can be found from either UI. */
export const LANGUAGE_NAMES: Record<Language, string> = {
  en: "English",
  ka: "ქართული",
};

const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/**
 * Month and weekday names for languages that browsers' Intl data doesn't reliably cover
 * (Chrome ships without Georgian date data). Weekdays start on Sunday, like Date.getDay().
 */
export interface Calendar {
  weekdays: string[];
  weekdaysShort: string[];
  months: string[];
  monthsShort: string[];
}

const en = {
  locale: "en",
  /** null = format dates with the browser's Intl. */
  calendar: null as Calendar | null,

  // Common
  cancel: "Cancel",
  save: "Save",
  edit: "Edit",
  delete: "Delete",
  undo: "Undo",
  open: "Open",
  back: "Back",
  optional: "optional",
  description: "Description",
  settings: "Settings",
  optionsFor: (name: string) => `Options for “${name}”`,
  mainNav: "Main",
  badgeItems: (n: number) => count(n, "item", "items"),
  saveFailed: "Couldn't save. Your device storage may be full.",
  updateReady: "A new version of KeepUp is ready.",
  later: "Later",
  update: "Update",
  tabs: {
    tasks: "Tasks",
    lists: "Lists",
    projects: "Projects",
    backlog: "Backlog",
  },

  // Dates and durations
  today: "Today",
  tomorrow: "Tomorrow",
  yesterday: "Yesterday",
  inAWeek: "In a week",
  minutes: (n: number) => `${n}m`,
  hours: (n: number) => `${n}h`,
  days: (n: number) => `${n}d`,
  weeks: (n: number) => `${n}w`,
  greeting: {
    morning: "Good morning",
    afternoon: "Good afternoon",
    evening: "Good evening",
    night: "Hello",
  },
  greetingWithName: (greeting: string, name: string) => `${greeting}, ${name}`,
  dueIn: (duration: string, when: string) => `Due in ${duration} · ${when}`,
  overdueBy: (duration: string, when: string) =>
    `Overdue by ${duration} · ${when}`,
  dueOn: (when: string) => `Due ${when}`,
  doneOn: (when: string) => `Done ${when}`,
  failedOn: (when: string) => `Failed ${when}`,

  // Status and priority
  status: {
    overdue: "Overdue",
    soon: "Due soon",
    ok: "To do",
    done: "Done",
    failed: "Failed",
  } satisfies Record<TaskStatus, string>,
  priority: { high: "High", medium: "Medium", low: "Low" } satisfies Record<
    Priority,
    string
  >,
  priorityLevel: {
    high: "High priority",
    medium: "Medium priority",
    low: "Low priority",
  } satisfies Record<Priority, string>,
  priorityHeading: "Priority",

  // Deadline field
  deadline: "Deadline",
  date: "Date",
  time: "Time",
  clearDeadline: "Clear deadline",
  noTimeHint: "No time set: due at the end of the day.",
  deadlinePassed: "This deadline has already passed.",

  task: {
    new: "New task",
    edit: "Edit task",
    name: "Task name",
    namePlaceholder: "What needs to get done?",
    nameRequired: "Give the task a name.",
    descPlaceholder: "Add details, links, notes…",
    saveToBacklog: "Save to backlog",
    saveToActive: (project: string | null): string =>
      project ? "Save to project" : "Save to tasks",
    inBacklog: "Backlog",
    markDone: "Mark as done",
    markNotDone: "Mark as not done",
    markFailed: "Mark as failed",
    reopen: "Reopen",
    sendToBacklog: "Send to backlog",
    moveTo: (project: string | null) => `Move to ${project ?? "Tasks"}`,
    markDoneAria: (title: string) => `Mark “${title}” as done`,
    markNotDoneAria: (title: string) => `Mark “${title}” as not done`,
    reopenAria: (title: string) => `Reopen “${title}”`,
    moveToAria: (title: string, project: string | null) =>
      `Move “${title}” to ${project ?? "Tasks"}`,
    savedToBacklog: "Saved to backlog",
    addedTo: (project: string | null) => `Added to ${project ?? "Tasks"}`,
    movedToBacklog: "Moved to backlog",
    movedTo: (project: string | null) => `Moved to ${project ?? "Tasks"}`,
    markedFailed: "Marked as failed",
    deleted: "Task deleted",
  },

  tasksScreen: {
    emptyTitle: "Nothing on your plate",
    emptyText:
      "Add a task with a deadline and KeepUp will color it as the deadline gets closer.",
    addFirst: "Add your first task",
  },

  backlog: {
    subtitle: (n: number) => `${n} parked for later`,
    subtitleEmpty: "Tasks parked for later",
    emptyTitle: "Backlog is empty",
    emptyText:
      "Park tasks here for later: choose “Save to backlog” when creating one, or “Send to backlog” from a task’s menu.",
    generalGroup: "Tasks",
    inProject: (n: number) => `${count(n, "task", "tasks")} in the backlog`,
    addTask: "Add a task",
  },

  project: {
    eyebrow: "Project",
    new: "New project",
    edit: "Edit project",
    name: "Project name",
    namePlaceholder: "e.g. Move apartments",
    nameRequired: "Give the project a name.",
    descPlaceholder: "What is this project about?",
    create: "Create project",
    status: {
      ok: "On track",
      soon: "Due soon",
      overdue: "Overdue",
      done: "Complete",
    } satisfies Record<ProjectStatus, string>,
    completedOn: (date: string) => `Completed ${date}`,
    noDeadline: "No deadline",
    overdueBy: (duration: string) => `Overdue by ${duration}`,
    progress: (done: number, total: number, pct: number) =>
      `${done}/${total} done · ${pct}%`,
    progressLong: (done: number, total: number, pct: number) =>
      `${done} of ${total} tasks done · ${pct}%`,
    noTasks: "No tasks yet",
    countOverdue: (n: number) => `${n} overdue`,
    countSoon: (n: number) => `${n} due soon`,
    countFailed: (n: number) => `${n} failed`,
    progressAria: "Progress",
    reopen: "Reopen project",
    markComplete: "Mark as complete",
    deleteTitle: (name: string) => `Delete “${name}”?`,
    deleteMessage: (n: number) =>
      n
        ? `This also deletes its ${count(n, "task", "tasks")}, including any in the backlog.`
        : "This project has no tasks.",
    deleteConfirm: "Delete project",
    deleted: "Project deleted",
    options: "Project options",
    notFound: "Project not found",
    notFoundText: "It may have been deleted.",
    backToList: "Back to projects",
    emptyTitle: "No tasks in this project",
    emptyText:
      "Break the project into tasks. They stay inside this project and don't show up on your main list.",
    addTask: "Add a task",
    newTask: "New task in this project",
  },

  projects: {
    subtitle: (active: number, done: number) =>
      `${active} active · ${done} complete`,
    subtitleEmpty: "Groups of related tasks",
    emptyTitle: "No projects yet",
    emptyText:
      "Group related tasks into a project with its own deadline, like a trip, a move or a side project.",
    create: "Create a project",
    completedHeading: "Completed",
  },

  list: {
    new: "New list",
    edit: "Edit list",
    name: "List name",
    namePlaceholder: "e.g. Movies to watch",
    nameRequired: "Give the list a name.",
    descPlaceholder: "What goes on this list?",
    color: "Color",
    colors: {
      violet: "Violet",
      blue: "Blue",
      teal: "Teal",
      green: "Green",
      yellow: "Yellow",
      orange: "Orange",
      red: "Red",
      pink: "Pink",
    } satisfies Record<ListColor, string>,
    create: "Create list",
    progress: (done: number, total: number) => `${done}/${total} done`,
    allDone: "All done",
    empty: "Empty list",
    summary: (left: number, done: number) => `${left} left · ${done} done`,
    options: "List options",
    deleteDone: "Delete done items",
    deleteTitle: (name: string) => `Delete “${name}”?`,
    deleteMessage: (n: number) =>
      n
        ? `Its ${count(n, "item", "items")} will be deleted too.`
        : "This list is empty.",
    deleteConfirm: "Delete list",
    deleted: "List deleted",
    doneDeleted: (n: number) =>
      `${count(n, "done item", "done items")} deleted`,
    notFound: "List not found",
    notFoundText: "It may have been deleted.",
    backToLists: "Back to lists",
    addPlaceholder: "Add an item…",
    addAria: "Add item",
    emptyTitle: "This list is empty",
    emptyText: "Type above and press Enter to add items.",
    doneHeading: "Done",
    editItem: "Edit item",
    itemLabel: "Item",
    itemRequired: "The item can't be empty.",
    itemDeleted: "Item deleted",
  },

  lists: {
    subtitle: (n: number) => count(n, "list", "lists"),
    subtitleEmpty: "Simple lists for anything",
    emptyTitle: "No lists yet",
    emptyText:
      "Keep simple checklists for things like movies to watch, games to play or books to read.",
    create: "Create a list",
  },

  prefs: {
    yourName: "Your name",
    namePlaceholder: "What should KeepUp call you?",
    language: "Language",
    appearance: "Appearance",
    theme: "Theme",
    themes: { system: "System", light: "Light", dark: "Dark" } satisfies Record<
      ThemePreference,
      string
    >,
    notifications: "Notifications",
    notificationsFootnote:
      "KeepUp has no server, so reminders are checked while the app is open and each time you open it. It can't wake itself up in the background.",
    reminders: "Reminders",
    remindersHint:
      "Remind me when a task is due soon and when it becomes overdue.",
    remindersIosHint:
      "On iPhone and iPad, add KeepUp to your Home Screen first, then turn this on.",
    remindersUnsupported: "This browser doesn't support notifications.",
    remindersBlocked:
      "Blocked. Allow notifications for KeepUp in your browser or system settings.",
    remindersOn: "Reminders are on",
    remindersBlockedToast:
      "Notifications are blocked for KeepUp in your browser settings.",
    notifyDueSoon: "When a task is due soon",
    notifyOverdue: "When a task becomes overdue",
    appBadge: "App icon badge",
    appBadgeHint:
      "Show the number of overdue and due-soon tasks on the app icon.",
    sendTest: "Send a test notification",
    testBody: "Notifications are working.",
    testFailed: "Couldn't show a notification.",
    dueSoonWindow: "Due soon window",
    dueSoonFootnote:
      "How early a task turns orange before its deadline. Projects use the high-priority window.",
    dayCount: (n: number) => count(n, "day", "days"),
    tasks: "Tasks",
    defaultPriority: "Default priority for new tasks",
    sortBy: "Sort tasks by",
    sorts: {
      deadline: "Deadline",
      priority: "Priority",
      created: "Newest first",
    } satisfies Record<SortBy, string>,
    collapseDone: "Collapse Done and Failed groups",
    collapseDoneHint: "Keep finished tasks folded away when you open a list.",
    autoClear: "Delete completed tasks",
    /** Optional second line under the label; empty means none. */
    autoClearHint: "",
    autoClearOption: (days: number) =>
      days === 0 ? "Never" : `After ${count(days, "day", "days")}`,
    data: "Data",
    dataFootnote:
      "Everything is stored only on this device. Export a backup now and then, and before switching phones.",
    exportBackup: "Export backup",
    exportHint: (tasks: number, projects: number, lists: number) =>
      `${count(tasks, "task", "tasks")} · ${count(projects, "project", "projects")} · ${count(lists, "list", "lists")}`,
    importBackup: "Import backup",
    importHint: "Replaces current data",
    backupDownloaded: "Backup downloaded",
    backupShareTitle: "KeepUp backup",
    fileTooLarge: "That file is too large to be a KeepUp backup.",
    invalidJson: "This file is not valid JSON.",
    notBackup: "This file is not a KeepUp backup.",
    readFailed: "Couldn't read that file.",
    storage: "Storage protection",
    storageOn: "On. The browser won't clear KeepUp's data to free up space.",
    storageOff:
      "Off. The browser may clear data when the device is low on space.",
    turnOn: "Turn on",
    storageProtected: "Storage protected",
    storageDeclined:
      "The browser declined. Installing KeepUp to your home screen usually helps.",
    clearDone: "Clear completed tasks",
    clearDoneHint: (n: number) => (n ? `${n} completed` : "Nothing to clear"),
    eraseAll: "Erase all data",
    app: "App",
    installed: "Installed",
    install: "Install KeepUp",
    installedHint: "Running as an app. Works offline.",
    installHint: "Add it to your home screen. Works offline.",
    installIosHint: "In Safari, tap Share, then “Add to Home Screen”.",
    installMenuHint:
      "Use your browser menu: “Install app” or “Add to Home screen”.",
    installButton: "Install",
    version: "Version",
    importTitle: "Replace your data?",
    importMessage: (tasks: number, projects: number, lists: number) =>
      `The backup has ${count(tasks, "task", "tasks")}, ${count(projects, "project", "projects")} and ${count(lists, "list", "lists")}. Everything currently in KeepUp will be replaced.`,
    importConfirm: "Replace data",
    restored: "Backup restored",
    clearDoneTitle: "Clear completed tasks?",
    clearDoneMessage: (n: number) =>
      `${count(n, "completed task", "completed tasks")} will be deleted, including those inside projects.`,
    clearDoneConfirm: "Clear completed",
    clearedDone: "Completed tasks cleared",
    eraseTitle: "Erase all data?",
    eraseMessage:
      "All tasks, projects, lists and settings on this device will be deleted. This can't be undone unless you have a backup.",
    eraseConfirm: "Erase everything",
    erased: "All data erased",
  },

  notify: {
    overdueTitle: (title: string) => `Overdue: ${title}`,
    soonTitle: (title: string) => `Due soon: ${title}`,
    wasDue: (when: string) => `Was due ${when}`,
    dueIn: (duration: string, priority: string) =>
      `Due in ${duration} · ${priority}`,
    summary: (overdue: number, soon: number) =>
      `${[overdue && `${overdue} overdue`, soon && `${soon} due soon`].filter(Boolean).join(", ")}. Tap to review.`,
  },
};

export type Strings = typeof en;

const ka: Strings = {
  locale: "ka",
  calendar: {
    weekdays: [
      "კვირა",
      "ორშაბათი",
      "სამშაბათი",
      "ოთხშაბათი",
      "ხუთშაბათი",
      "პარასკევი",
      "შაბათი",
    ],
    weekdaysShort: ["კვი", "ორშ", "სამ", "ოთხ", "ხუთ", "პარ", "შაბ"],
    months: [
      "იანვარი",
      "თებერვალი",
      "მარტი",
      "აპრილი",
      "მაისი",
      "ივნისი",
      "ივლისი",
      "აგვისტო",
      "სექტემბერი",
      "ოქტომბერი",
      "ნოემბერი",
      "დეკემბერი",
    ],
    monthsShort: [
      "იან",
      "თებ",
      "მარ",
      "აპრ",
      "მაი",
      "ივნ",
      "ივლ",
      "აგვ",
      "სექ",
      "ოქტ",
      "ნოე",
      "დეკ",
    ],
  },

  cancel: "გაუქმება",
  save: "შენახვა",
  edit: "რედაქტირება",
  delete: "წაშლა",
  undo: "დაბრუნება",
  open: "გახსნა",
  back: "უკან",
  optional: "არასავალდებულო",
  description: "აღწერა",
  settings: "პარამეტრები",
  optionsFor: (name) => `„${name}“ – მენიუ`,
  mainNav: "მთავარი მენიუ",
  badgeItems: (n) => `${n} ელემენტი`,
  saveFailed: "შენახვა ვერ მოხერხდა. შესაძლოა, მოწყობილობის მეხსიერება სავსეა.",
  updateReady: "KeepUp-ის ახალი ვერსია მზადაა.",
  later: "მოგვიანებით",
  update: "განახლება",
  tabs: {
    tasks: "დავალებები",
    lists: "სიები",
    projects: "პროექტები",
    backlog: "გადადებული",
  },

  today: "დღეს",
  tomorrow: "ხვალ",
  yesterday: "გუშინ",
  inAWeek: "ერთ კვირაში",
  minutes: (n) => `${n} წთ`,
  hours: (n) => `${n} სთ`,
  days: (n) => `${n} დღე`,
  weeks: (n) => `${n} კვირა`,
  greeting: {
    morning: "დილა მშვიდობისა",
    afternoon: "დღე მშვიდობისა",
    evening: "საღამო მშვიდობისა",
    night: "გამარჯობა",
  },
  greetingWithName: (greeting, name) => `${greeting}, ${name}`,
  dueIn: (duration, when) => `დარჩა ${duration} · ${when}`,
  overdueBy: (duration, when) => `დაგვიანება: ${duration} · ${when}`,
  dueOn: (when) => `ვადა: ${when}`,
  doneOn: (when) => `შესრულდა ${when}`,
  failedOn: (when) => `ჩავარდა ${when}`,

  status: {
    overdue: "ვადაგასული",
    soon: "ვადა ახლოვდება",
    ok: "გასაკეთებელი",
    done: "შესრულებული",
    failed: "ჩავარდნილი",
  },
  priority: { high: "მაღალი", medium: "საშუალო", low: "დაბალი" },
  priorityLevel: {
    high: "მაღალი პრიორიტეტი",
    medium: "საშუალო პრიორიტეტი",
    low: "დაბალი პრიორიტეტი",
  },
  priorityHeading: "პრიორიტეტი",

  deadline: "ვადა",
  date: "თარიღი",
  time: "დრო",
  clearDeadline: "ვადის წაშლა",
  noTimeHint: "დრო მითითებული არ არის: ვადა დღის ბოლოს იწურება.",
  deadlinePassed: "ეს ვადა უკვე გასულია.",

  task: {
    new: "ახალი დავალება",
    edit: "დავალების რედაქტირება",
    name: "დავალების დასახელება",
    namePlaceholder: "რა უნდა გაკეთდეს?",
    nameRequired: "მიუთითე დავალების დასახელება.",
    descPlaceholder: "დაამატე დეტალები, ბმულები, შენიშვნები…",
    saveToBacklog: "გადადება",
    saveToActive: (project) =>
      project ? "პროექტში შენახვა" : "დავალებებში შენახვა",
    inBacklog: "გადადებული",
    markDone: "შესრულებულად მონიშვნა",
    markNotDone: "შეუსრულებლად მონიშვნა",
    markFailed: "ჩავარდნილად მონიშვნა",
    reopen: "ხელახლა გახსნა",
    sendToBacklog: "გადადება",
    moveTo: (project) =>
      project ? `გადატანა პროექტში „${project}“` : "დავალებებში გადატანა",
    markDoneAria: (title) => `„${title}“ – შესრულებულად მონიშვნა`,
    markNotDoneAria: (title) => `„${title}“ – შეუსრულებლად მონიშვნა`,
    reopenAria: (title) => `„${title}“ – ხელახლა გახსნა`,
    moveToAria: (title, project) =>
      `„${title}“ – ${project ? `გადატანა პროექტში „${project}“` : "დავალებებში გადატანა"}`,
    savedToBacklog: "დავალება გადაიდო",
    addedTo: (project) =>
      project ? `დაემატა პროექტს „${project}“` : "დაემატა დავალებებს",
    movedToBacklog: "დავალება გადაიდო",
    movedTo: (project) =>
      project ? `გადავიდა პროექტში „${project}“` : "გადავიდა დავალებებში",
    markedFailed: "მოინიშნა ჩავარდნილად",
    deleted: "დავალება წაიშალა",
  },

  tasksScreen: {
    emptyTitle: "ჯერ არაფერია დაგეგმილი",
    emptyText:
      "დაამატე დავალება ვადით და KeepUp მას ფერს შეუცვლის, როცა ვადა მოახლოვდება.",
    addFirst: "დაამატე პირველი დავალება",
  },

  backlog: {
    subtitle: (n) => `${n} დავალება მოგვიანებისთვის`,
    subtitleEmpty: "მოგვიანებისთვის გადადებული დავალებები",
    emptyTitle: "გადადებული დავალებები არ არის",
    emptyText:
      "აქ ინახება დავალებები, რომლებსაც მოგვიანებით დაუბრუნდები. შექმნისას აირჩიე „გადადება“ ან გამოიყენე იგივე ბრძანება დავალების მენიუში.",
    generalGroup: "დავალებები",
    inProject: (n) => `${n} დავალება გადადებულია`,
    addTask: "დავალების დამატება",
  },

  project: {
    eyebrow: "პროექტი",
    new: "ახალი პროექტი",
    edit: "პროექტის რედაქტირება",
    name: "პროექტის დასახელება",
    namePlaceholder: "მაგ. ბინაში გადასვლა",
    nameRequired: "მიუთითე პროექტის დასახელება.",
    descPlaceholder: "რას ეხება ეს პროექტი?",
    create: "პროექტის შექმნა",
    status: {
      ok: "გეგმის მიხედვით",
      soon: "ვადა ახლოვდება",
      overdue: "ვადაგასული",
      done: "დასრულებული",
    },
    completedOn: (date) => `დასრულდა ${date}`,
    noDeadline: "ვადის გარეშე",
    overdueBy: (duration) => `დაგვიანება: ${duration}`,
    progress: (done, total, pct) => `${done}/${total} შესრულებული · ${pct}%`,
    progressLong: (done, total, pct) =>
      `შესრულებულია ${done} / ${total} დავალება · ${pct}%`,
    noTasks: "დავალებები ჯერ არ არის",
    countOverdue: (n) => `ვადაგასული: ${n}`,
    countSoon: (n) => `ვადა ახლოვდება: ${n}`,
    countFailed: (n) => `ჩავარდნილი: ${n}`,
    progressAria: "პროგრესი",
    reopen: "პროექტის ხელახლა გახსნა",
    markComplete: "დასრულებულად მონიშვნა",
    deleteTitle: (name) => `წავშალოთ „${name}“?`,
    deleteMessage: (n) =>
      n
        ? `ასევე წაიშლება პროექტის ${n} დავალება, გადადებულების ჩათვლით.`
        : "ამ პროექტში დავალებები არ არის.",
    deleteConfirm: "პროექტის წაშლა",
    deleted: "პროექტი წაიშალა",
    options: "პროექტის მენიუ",
    notFound: "პროექტი ვერ მოიძებნა",
    notFoundText: "შესაძლოა, წაშლილია.",
    backToList: "პროექტებზე დაბრუნება",
    emptyTitle: "ამ პროექტში დავალებები არ არის",
    emptyText:
      "დაყავი პროექტი დავალებებად. ისინი პროექტში დარჩება და მთავარ სიაში არ გამოჩნდება.",
    addTask: "დავალების დამატება",
    newTask: "ახალი დავალება ამ პროექტში",
  },

  projects: {
    subtitle: (active, done) => `${active} აქტიური · ${done} დასრულებული`,
    subtitleEmpty: "დაკავშირებული დავალებების ჯგუფები",
    emptyTitle: "პროექტები ჯერ არ არის",
    emptyText:
      "დააჯგუფე დაკავშირებული დავალებები პროექტში საკუთარი ვადით. მაგალითად: მოგზაურობა, ბინაში გადასვლა ან საკუთარი საქმე.",
    create: "შექმენი პროექტი",
    completedHeading: "დასრულებული",
  },

  list: {
    new: "ახალი სია",
    edit: "სიის რედაქტირება",
    name: "სიის დასახელება",
    namePlaceholder: "მაგ. სანახავი ფილმები",
    nameRequired: "მიუთითე სიის დასახელება.",
    descPlaceholder: "რა იქნება ამ სიაში?",
    color: "ფერი",
    colors: {
      violet: "იისფერი",
      blue: "ლურჯი",
      teal: "ზღვისფერი",
      green: "მწვანე",
      yellow: "ყვითელი",
      orange: "ნარინჯისფერი",
      red: "წითელი",
      pink: "ვარდისფერი",
    },
    create: "სიის შექმნა",
    progress: (done, total) => `${done}/${total} შესრულებული`,
    allDone: "ყველაფერი შესრულებულია",
    empty: "ცარიელი სია",
    summary: (left, done) => `დარჩა ${left} · შესრულებული ${done}`,
    options: "სიის მენიუ",
    deleteDone: "შესრულებულების წაშლა",
    deleteTitle: (name) => `წავშალოთ „${name}“?`,
    deleteMessage: (n) =>
      n ? `ასევე წაიშლება სიის ${n} ჩანაწერი.` : "სია ცარიელია.",
    deleteConfirm: "სიის წაშლა",
    deleted: "სია წაიშალა",
    doneDeleted: (n) => `წაიშალა ${n} შესრულებული ჩანაწერი`,
    notFound: "სია ვერ მოიძებნა",
    notFoundText: "შესაძლოა, წაშლილია.",
    backToLists: "სიებზე დაბრუნება",
    addPlaceholder: "ახალი ჩანაწერი…",
    addAria: "ჩანაწერის დამატება",
    emptyTitle: "სია ცარიელია",
    emptyText: "ჩაწერე ზემოთ და დააჭირე Enter-ს.",
    doneHeading: "შესრულებული",
    editItem: "ჩანაწერის რედაქტირება",
    itemLabel: "ჩანაწერი",
    itemRequired: "ჩანაწერი ცარიელი ვერ იქნება.",
    itemDeleted: "ჩანაწერი წაიშალა",
  },

  lists: {
    subtitle: (n) => `${n} სია`,
    subtitleEmpty: "მარტივი სიები ნებისმიერი რამისთვის",
    emptyTitle: "სიები ჯერ არ არის",
    emptyText:
      "შექმენი მარტივი სიები: სანახავი ფილმები, გასავლელი თამაშები, წასაკითხი წიგნები.",
    create: "შექმენი სია",
  },

  prefs: {
    yourName: "შენი სახელი",
    namePlaceholder: "როგორ მოგმართოს KeepUp-მა?",
    language: "ენა",
    appearance: "გარეგნობა",
    theme: "თემა",
    themes: { system: "სისტემური", light: "ღია", dark: "მუქი" },
    notifications: "შეტყობინებები",
    notificationsFootnote:
      "KeepUp-ს სერვერი არ აქვს, ამიტომ შეხსენებებს ამოწმებს, სანამ აპი გახსნილია, და ყოველ გახსნისას. დახურული აპი თავისით ვერ ჩაირთვება.",
    reminders: "შეხსენებები",
    remindersHint:
      "შემახსენე, როცა დავალების ვადა ახლოვდება და როცა ვადა გავა.",
    remindersIosHint:
      "iPhone-სა და iPad-ზე ჯერ დაამატე KeepUp მთავარ ეკრანზე, შემდეგ ჩართე ეს.",
    remindersUnsupported: "ეს ბრაუზერი შეტყობინებებს არ უჭერს მხარს.",
    remindersBlocked:
      "დაბლოკილია. დაუშვი KeepUp-ის შეტყობინებები ბრაუზერის ან სისტემის პარამეტრებში.",
    remindersOn: "შეხსენებები ჩართულია",
    remindersBlockedToast:
      "KeepUp-ის შეტყობინებები დაბლოკილია ბრაუზერის პარამეტრებში.",
    notifyDueSoon: "როცა ვადა ახლოვდება",
    notifyOverdue: "როცა ვადა გადის",
    appBadge: "ნიშნული აპის ხატულაზე",
    appBadgeHint:
      "აპის ხატულაზე გამოჩნდება ვადაგასული და ვადამოახლოებული დავალებების რაოდენობა.",
    sendTest: "სატესტო შეტყობინების გაგზავნა",
    testBody: "შეტყობინებები მუშაობს.",
    testFailed: "შეტყობინების ჩვენება ვერ მოხერხდა.",
    dueSoonWindow: "ვადის მოახლოება",
    dueSoonFootnote:
      "რამდენი დღით ადრე გახდეს დავალება ნარინჯისფერი. პროექტებზე მაღალი პრიორიტეტის მნიშვნელობა მოქმედებს.",
    dayCount: (n) => `${n} დღე`,
    tasks: "დავალებები",
    defaultPriority: "ახალი დავალების პრიორიტეტი",
    sortBy: "დალაგება",
    sorts: { deadline: "ვადით", priority: "პრიორიტეტით", created: "ჯერ ახალი" },
    collapseDone: "შესრულებულის და ჩავარდნილის აკეცვა",
    collapseDoneHint: "დასრულებული დავალებები სიის გახსნისას აკეცილი იქნება.",
    autoClear: "ავტომატური წაშლა",
    autoClearHint: "შესრულებული დავალებებისთვის",
    autoClearOption: (days) =>
      days === 0 ? "არასდროს" : `${days} დღის შემდეგ`,
    data: "მონაცემები",
    dataFootnote:
      "ყველაფერი ინახება მხოლოდ ამ მოწყობილობაზე. დროდადრო შეინახე სარეზერვო ასლი, განსაკუთრებით ტელეფონის გამოცვლამდე.",
    exportBackup: "სარეზერვო ასლის შენახვა",
    exportHint: (tasks, projects, lists) =>
      `${tasks} დავალება · ${projects} პროექტი · ${lists} სია`,
    importBackup: "სარეზერვო ასლის აღდგენა",
    importHint: "ჩაანაცვლებს არსებულ მონაცემებს",
    backupDownloaded: "სარეზერვო ასლი ჩამოიტვირთა",
    backupShareTitle: "KeepUp-ის სარეზერვო ასლი",
    fileTooLarge: "ფაილი ძალიან დიდია KeepUp-ის სარეზერვო ასლისთვის.",
    invalidJson: "ეს ფაილი არ არის სწორი JSON.",
    notBackup: "ეს ფაილი KeepUp-ის სარეზერვო ასლი არ არის.",
    readFailed: "ფაილის წაკითხვა ვერ მოხერხდა.",
    storage: "მონაცემების დაცვა",
    storageOn:
      "ჩართულია. ბრაუზერი ადგილის გასათავისუფლებლად KeepUp-ის მონაცემებს არ წაშლის.",
    storageOff:
      "გამორთულია. ბრაუზერმა შეიძლება მონაცემები წაშალოს, თუ მოწყობილობაზე ადგილი აღარ არის.",
    turnOn: "ჩართვა",
    storageProtected: "მონაცემები დაცულია",
    storageDeclined:
      "ბრაუზერმა უარი თქვა. ჩვეულებრივ, აპის მთავარ ეკრანზე დამატება შველის.",
    clearDone: "შესრულებული დავალებების გასუფთავება",
    clearDoneHint: (n) => (n ? `${n} შესრულებული` : "გასასუფთავებელი არაფერია"),
    eraseAll: "ყველა მონაცემის წაშლა",
    app: "აპი",
    installed: "დაყენებულია",
    install: "KeepUp-ის დაყენება",
    installedHint: "მუშაობს როგორც აპი, ინტერნეტის გარეშეც.",
    installHint: "დაამატე მთავარ ეკრანზე. მუშაობს ინტერნეტის გარეშეც.",
    installIosHint: "Safari-ში შეეხე Share-ს, შემდეგ „Add to Home Screen“-ს.",
    installMenuHint:
      "ბრაუზერის მენიუში აირჩიე „აპის დაინსტალირება“ ან „მთავარ ეკრანზე დამატება“.",
    installButton: "დაყენება",
    version: "ვერსია",
    importTitle: "ჩავანაცვლოთ მონაცემები?",
    importMessage: (tasks, projects, lists) =>
      `სარეზერვო ასლში არის ${tasks} დავალება, ${projects} პროექტი და ${lists} სია. KeepUp-ში არსებული ყველაფერი ჩანაცვლდება.`,
    importConfirm: "ჩანაცვლება",
    restored: "სარეზერვო ასლი აღდგა",
    clearDoneTitle: "გავასუფთაოთ შესრულებული დავალებები?",
    clearDoneMessage: (n) =>
      `წაიშლება ${n} შესრულებული დავალება, პროექტებში არსებულების ჩათვლით.`,
    clearDoneConfirm: "გასუფთავება",
    clearedDone: "შესრულებული დავალებები წაიშალა",
    eraseTitle: "წავშალოთ ყველა მონაცემი?",
    eraseMessage:
      "ამ მოწყობილობიდან წაიშლება ყველა დავალება, პროექტი, სია და პარამეტრი. ამის დაბრუნება შეუძლებელია, თუ სარეზერვო ასლი არ გაქვს.",
    eraseConfirm: "ყველაფრის წაშლა",
    erased: "ყველა მონაცემი წაიშალა",
  },

  notify: {
    overdueTitle: (title) => `ვადა გავიდა: ${title}`,
    soonTitle: (title) => `ვადა ახლოვდება: ${title}`,
    wasDue: (when) => `ვადა იყო ${when}`,
    dueIn: (duration, priority) => `დარჩა ${duration} · ${priority}`,
    summary: (overdue, soon) =>
      `${[overdue && `ვადაგასული: ${overdue}`, soon && `ვადა ახლოვდება: ${soon}`].filter(Boolean).join(", ")}. შეეხე სანახავად.`,
  },
};

const DICTIONARIES: Record<Language, Strings> = { en, ka };

export function strings(language: Language): Strings {
  return DICTIONARIES[language];
}

/** UI strings for the language chosen in Settings. */
export function useT(): Strings {
  return DICTIONARIES[useSettings().language];
}
