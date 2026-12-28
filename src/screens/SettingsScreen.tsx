import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import {
  BellRing,
  CircleCheck,
  Download,
  HardDrive,
  Monitor,
  Moon,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";
import { version } from "../../package.json";
import {
  LANGUAGES,
  PRIORITIES,
  type AppData,
  type SortBy,
  type ThemePreference,
} from "../types";
import { Avatar, ScreenHeader } from "../components/layout";
import { PriorityIcon, Switch } from "../components/fields";
import { ActionSheet } from "../components/Sheet";
import { useToast } from "../components/Toast";
import { toDateInput } from "../lib/dates";
import { LANGUAGE_NAMES, useT } from "../lib/i18n";
import { isIOS, isStandalone, useInstallPrompt } from "../lib/install";
import {
  notificationState,
  requestNotificationPermission,
  setAppBadge,
  showNotification,
  type NotificationState,
} from "../lib/notifications";
import { goBack } from "../lib/router";
import { BackupError, parseBackup } from "../lib/storage";
import { useActions, useData } from "../lib/store";

function Group({
  title,
  children,
  footnote,
}: {
  title: string;
  children: ReactNode;
  footnote?: ReactNode;
}) {
  return (
    <section className="settings-group">
      <h2 className="settings-heading">{title}</h2>
      <div className="settings-card">{children}</div>
      {footnote && <p className="settings-footnote">{footnote}</p>}
    </section>
  );
}

function SelectRow<T extends string | number>({
  label,
  hint,
  value,
  options,
  onChange,
}: {
  label: string;
  hint?: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div className="row">
      <label className="row-text" htmlFor={id}>
        <span className="row-label">{label}</span>
        {hint && <span className="row-hint">{hint}</span>}
      </label>
      <select
        id={id}
        className="select"
        value={String(value)}
        onChange={(e) => {
          const picked = options.find(
            (o) => String(o.value) === e.target.value,
          );
          if (picked) onChange(picked.value);
        }}
      >
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; icon?: ReactNode }[];
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <div className="row stacked">
      <span className="row-label">{label}</span>
      <div className="segmented" role="radiogroup" aria-label={label}>
        {options.map((option) => (
          <label key={option.value} className="segment">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span>
              {option.icon}
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

function ButtonRow({
  icon,
  label,
  hint,
  onClick,
  danger,
  disabled,
}: {
  icon: ReactNode;
  label: string;
  hint?: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={`row row-button${danger ? " danger" : ""}`}
      onClick={onClick}
      disabled={disabled}
    >
      <span className="row-icon">{icon}</span>
      <span className="row-text">
        <span className="row-label">{label}</span>
        {hint && <span className="row-hint">{hint}</span>}
      </span>
    </button>
  );
}

const THEME_ICONS: Record<ThemePreference, ReactNode> = {
  system: <Monitor size={16} />,
  light: <Sun size={16} />,
  dark: <Moon size={16} />,
};
const DAY_VALUES = [1, 2, 3, 4, 5, 7, 10, 14];
const SORT_VALUES: SortBy[] = ["deadline", "priority", "created"];
const AUTO_CLEAR_VALUES = [0, 1, 7, 30];

type StorageManagerish = {
  persisted?: () => Promise<boolean>;
  persist?: () => Promise<boolean>;
};

export function SettingsScreen() {
  const data = useData();
  const { settings, tasks, projects, lists } = data;
  const actions = useActions();
  const toast = useToast();
  const t = useT();
  const { canInstall, install } = useInstallPrompt();
  const nameId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [permission, setPermission] =
    useState<NotificationState>(notificationState);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [pendingImport, setPendingImport] = useState<AppData | null>(null);
  const [confirm, setConfirm] = useState<"clearDone" | "erase" | null>(null);
  const set = actions.updateSettings;
  const storage = navigator.storage as StorageManagerish | undefined;

  useEffect(() => {
    storage?.persisted?.().then(setPersisted, () => setPersisted(null));
    // The user may change notification permission in system settings while we're in the background.
    const refresh = () =>
      document.visibilityState === "visible" &&
      setPermission(notificationState());
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [storage]);

  const notificationsOn = settings.notifications && permission === "granted";
  const doneTasks = tasks.filter((x) => x.completedAt);
  const standalone = isStandalone();
  const ios = isIOS();

  async function toggleNotifications(on: boolean) {
    if (!on) {
      set({ notifications: false });
      return;
    }
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === "granted") {
      set({ notifications: true });
      toast({ message: t.prefs.remindersOn });
    } else if (result === "denied") {
      toast({ message: t.prefs.remindersBlockedToast });
    }
  }

  async function sendTest() {
    const ok = await showNotification("KeepUp", {
      body: t.prefs.testBody,
      tag: "keepup-test",
    });
    if (!ok) toast({ message: t.prefs.testFailed });
  }

  async function exportBackup() {
    const payload = JSON.stringify(
      { ...data, exportedAt: new Date().toISOString() },
      null,
      2,
    );
    const fileName = `keepup-backup-${toDateInput(new Date())}.json`;
    const file = new File([payload], fileName, { type: "application/json" });
    // On phones the share sheet is the reliable way to save a file ("Save to Files", Drive, …).
    if (
      window.matchMedia("(pointer: coarse)").matches &&
      navigator.canShare?.({ files: [file] })
    ) {
      try {
        await navigator.share({
          files: [file],
          title: t.prefs.backupShareTitle,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast({ message: t.prefs.backupDownloaded });
  }

  async function onImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 5_000_000) {
      toast({ message: t.prefs.fileTooLarge });
      return;
    }
    try {
      setPendingImport(parseBackup(await file.text()));
    } catch (err) {
      if (err instanceof BackupError)
        toast({
          message:
            err.code === "invalidJson"
              ? t.prefs.invalidJson
              : t.prefs.notBackup,
        });
      else toast({ message: t.prefs.readFailed });
    }
  }

  async function protectStorage() {
    const granted = (await storage?.persist?.().catch(() => false)) ?? false;
    setPersisted(granted);
    toast({
      message: granted ? t.prefs.storageProtected : t.prefs.storageDeclined,
    });
  }

  const notificationHint =
    permission === "unsupported"
      ? ios && !standalone
        ? t.prefs.remindersIosHint
        : t.prefs.remindersUnsupported
      : permission === "denied"
        ? t.prefs.remindersBlocked
        : t.prefs.remindersHint;

  return (
    <>
      <ScreenHeader
        title={t.settings}
        onBack={() => goBack("/tasks")}
        avatar={false}
      />
      <main className="screen settings">
        <section className="profile-card">
          <Avatar size={56} />
          <div className="profile-fields">
            <label className="field-label" htmlFor={nameId}>
              {t.prefs.yourName}
            </label>
            <input
              id={nameId}
              className="input"
              value={settings.userName}
              maxLength={60}
              autoComplete="given-name"
              placeholder={t.prefs.namePlaceholder}
              onChange={(e) => set({ userName: e.target.value })}
            />
          </div>
        </section>

        <Group title={t.prefs.appearance}>
          <Segmented
            label={t.prefs.language}
            value={settings.language}
            options={LANGUAGES.map((language) => ({
              value: language,
              label: LANGUAGE_NAMES[language],
            }))}
            onChange={(language) => set({ language })}
          />
          <Segmented
            label={t.prefs.theme}
            value={settings.theme}
            options={(["system", "light", "dark"] as const).map((theme) => ({
              value: theme,
              label: t.prefs.themes[theme],
              icon: THEME_ICONS[theme],
            }))}
            onChange={(theme) => set({ theme })}
          />
        </Group>

        <Group
          title={t.prefs.notifications}
          footnote={t.prefs.notificationsFootnote}
        >
          <Switch
            label={t.prefs.reminders}
            hint={notificationHint}
            checked={notificationsOn}
            disabled={permission === "unsupported" || permission === "denied"}
            onChange={(on) => void toggleNotifications(on)}
          />
          <Switch
            label={t.prefs.notifyDueSoon}
            checked={settings.notifyDueSoon}
            disabled={!notificationsOn}
            onChange={(on) => set({ notifyDueSoon: on })}
          />
          <Switch
            label={t.prefs.notifyOverdue}
            checked={settings.notifyOverdue}
            disabled={!notificationsOn}
            onChange={(on) => set({ notifyOverdue: on })}
          />
          {"setAppBadge" in navigator && (
            <Switch
              label={t.prefs.appBadge}
              hint={t.prefs.appBadgeHint}
              checked={settings.appBadge}
              onChange={(on) => {
                set({ appBadge: on });
                if (!on) setAppBadge(0);
              }}
            />
          )}
          {notificationsOn && (
            <ButtonRow
              icon={<BellRing size={18} />}
              label={t.prefs.sendTest}
              onClick={() => void sendTest()}
            />
          )}
        </Group>

        <Group title={t.prefs.dueSoonWindow} footnote={t.prefs.dueSoonFootnote}>
          {PRIORITIES.map((p) => (
            <SelectRow
              key={p}
              label={t.priorityLevel[p]}
              value={settings.warningDays[p]}
              options={DAY_VALUES.map((d) => ({
                value: d,
                label: t.prefs.dayCount(d),
              }))}
              onChange={(days) =>
                set({ warningDays: { ...settings.warningDays, [p]: days } })
              }
            />
          ))}
        </Group>

        <Group title={t.prefs.tasks}>
          <Segmented
            label={t.prefs.defaultPriority}
            value={settings.defaultPriority}
            options={PRIORITIES.map((p) => ({
              value: p,
              label: t.priority[p],
              icon: <PriorityIcon priority={p} />,
            }))}
            onChange={(defaultPriority) => set({ defaultPriority })}
          />
          <SelectRow
            label={t.prefs.sortBy}
            value={settings.sortBy}
            options={SORT_VALUES.map((s) => ({
              value: s,
              label: t.prefs.sorts[s],
            }))}
            onChange={(sortBy) => set({ sortBy })}
          />
          <Switch
            label={t.prefs.collapseDone}
            hint={t.prefs.collapseDoneHint}
            checked={settings.collapseDone}
            onChange={(on) => set({ collapseDone: on })}
          />
          <SelectRow
            label={t.prefs.autoClear}
            hint={t.prefs.autoClearHint || undefined}
            value={settings.autoClearDoneDays}
            options={AUTO_CLEAR_VALUES.map((d) => ({
              value: d,
              label: t.prefs.autoClearOption(d),
            }))}
            onChange={(autoClearDoneDays) => set({ autoClearDoneDays })}
          />
        </Group>

        <Group title={t.prefs.data} footnote={t.prefs.dataFootnote}>
          <ButtonRow
            icon={<Download size={18} />}
            label={t.prefs.exportBackup}
            hint={t.prefs.exportHint(
              tasks.length,
              projects.length,
              lists.length,
            )}
            onClick={() => void exportBackup()}
          />
          <ButtonRow
            icon={<Upload size={18} />}
            label={t.prefs.importBackup}
            hint={t.prefs.importHint}
            onClick={() => fileRef.current?.click()}
          />
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => void onImportFile(e)}
          />
          {persisted !== null && (
            <div className="row">
              <span className="row-icon">
                <HardDrive size={18} />
              </span>
              <span className="row-text">
                <span className="row-label">{t.prefs.storage}</span>
                <span className="row-hint">
                  {persisted ? t.prefs.storageOn : t.prefs.storageOff}
                </span>
              </span>
              {!persisted && storage?.persist && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => void protectStorage()}
                >
                  {t.prefs.turnOn}
                </button>
              )}
            </div>
          )}
          <ButtonRow
            icon={<CircleCheck size={18} />}
            label={t.prefs.clearDone}
            hint={t.prefs.clearDoneHint(doneTasks.length)}
            disabled={!doneTasks.length}
            onClick={() => setConfirm("clearDone")}
          />
          <ButtonRow
            icon={<Trash2 size={18} />}
            label={t.prefs.eraseAll}
            danger
            onClick={() => setConfirm("erase")}
          />
        </Group>

        <Group title={t.prefs.app}>
          <div className="row">
            <span className="row-icon">
              <Smartphone size={18} />
            </span>
            <span className="row-text">
              <span className="row-label">
                {standalone ? t.prefs.installed : t.prefs.install}
              </span>
              <span className="row-hint">
                {standalone
                  ? t.prefs.installedHint
                  : canInstall
                    ? t.prefs.installHint
                    : ios
                      ? t.prefs.installIosHint
                      : t.prefs.installMenuHint}
              </span>
            </span>
            {!standalone && canInstall && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => void install()}
              >
                {t.prefs.installButton}
              </button>
            )}
          </div>
          <div className="row">
            <span className="row-text">
              <span className="row-label">{t.prefs.version}</span>
            </span>
            <span className="row-value">{version}</span>
          </div>
        </Group>
      </main>

      {pendingImport && (
        <ActionSheet
          title={t.prefs.importTitle}
          message={t.prefs.importMessage(
            pendingImport.tasks.length,
            pendingImport.projects.length,
            pendingImport.lists.length,
          )}
          actions={[
            {
              label: t.prefs.importConfirm,
              icon: <Upload size={18} />,
              danger: true,
              onSelect: () => {
                actions.replaceAll(pendingImport);
                toast({ message: t.prefs.restored });
              },
            },
          ]}
          onClose={() => setPendingImport(null)}
        />
      )}
      {confirm === "clearDone" && (
        <ActionSheet
          title={t.prefs.clearDoneTitle}
          message={t.prefs.clearDoneMessage(doneTasks.length)}
          actions={[
            {
              label: t.prefs.clearDoneConfirm,
              icon: <Trash2 size={18} />,
              danger: true,
              onSelect: () => {
                actions.deleteTasks(doneTasks.map((x) => x.id));
                toast({
                  message: t.prefs.clearedDone,
                  action: {
                    label: t.undo,
                    onClick: () => actions.restore({ tasks: doneTasks }),
                  },
                });
              },
            },
          ]}
          onClose={() => setConfirm(null)}
        />
      )}
      {confirm === "erase" && (
        <ActionSheet
          title={t.prefs.eraseTitle}
          message={t.prefs.eraseMessage}
          actions={[
            {
              label: t.prefs.eraseConfirm,
              icon: <Trash2 size={18} />,
              danger: true,
              onSelect: () => {
                actions.resetAll();
                setAppBadge(0);
                toast({ message: t.prefs.erased });
              },
            },
          ]}
          onClose={() => setConfirm(null)}
        />
      )}
    </>
  );
}
