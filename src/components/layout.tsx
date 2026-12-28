import {
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type ReactNode,
} from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import {
  Archive,
  ChevronLeft,
  FolderKanban,
  LayoutList,
  ListChecks,
  Plus,
  UserRound,
} from "lucide-react";
import { useT } from "../lib/i18n";
import { navigate, type TabName } from "../lib/router";
import { useSettings } from "../lib/store";

/**
 * Uppercases a Latin/Cyrillic initial. Georgian letters are left as they are: uppercasing
 * Mkhedruli produces Mtavruli, which reads as a different style rather than a capital.
 */
export function initialOf(word: string): string {
  const first = Array.from(word.trim())[0] ?? "";
  return /[\u10D0-\u10FF]/.test(first) ? first : first.toUpperCase();
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(initialOf)
    .join("");
}

export function Avatar({ size = 36 }: { size?: number }) {
  const { userName } = useSettings();
  const text = initials(userName);
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      aria-hidden="true"
    >
      {text || <UserRound size={size * 0.55} />}
    </span>
  );
}

interface ScreenHeaderProps {
  title: string;
  subtitle?: ReactNode;
  eyebrow?: ReactNode;
  onBack?: () => void;
  actions?: ReactNode;
  /** Shows the profile avatar, which opens settings. */
  avatar?: boolean;
}

/** Smallest size a shrunk title may reach before it falls back to an ellipsis. */
const MIN_TITLE_PX = 17;

/**
 * Shrinks the title just enough to fit when it's too long (long greetings, Georgian text).
 * The title's line height is fixed in CSS, so the header keeps the same height either way.
 */
function useFitTitle(title: string) {
  const ref = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = "";
      el.classList.remove("is-fit");
      if (el.scrollWidth <= el.clientWidth + 1) return;
      const base = parseFloat(getComputedStyle(el).fontSize);
      const size = Math.max(
        MIN_TITLE_PX,
        Math.floor(((base * el.clientWidth) / el.scrollWidth) * 2) / 2,
      );
      el.style.fontSize = `${size}px`;
      el.classList.add("is-fit");
    };
    fit();
    void document.fonts?.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [title]);
  return ref;
}

export function ScreenHeader({
  title,
  subtitle,
  eyebrow,
  onBack,
  actions,
  avatar = true,
}: ScreenHeaderProps) {
  const t = useT();
  const titleRef = useFitTitle(title);
  return (
    <header className="screen-header">
      {onBack && (
        <button
          type="button"
          className="icon-btn back-btn"
          aria-label={t.back}
          onClick={onBack}
        >
          <ChevronLeft size={24} />
        </button>
      )}
      <div className="screen-titles">
        {eyebrow && <p className="screen-eyebrow">{eyebrow}</p>}
        <h1 ref={titleRef} className="screen-title">
          {title}
        </h1>
        {subtitle && <p className="screen-subtitle">{subtitle}</p>}
      </div>
      <div className="screen-actions">
        {actions}
        {avatar && (
          <button
            type="button"
            className="avatar-btn"
            aria-label={t.settings}
            onClick={() => navigate("/settings")}
          >
            <Avatar />
          </button>
        )}
      </div>
    </header>
  );
}

const TABS: { name: TabName; path: string; icon: ReactNode }[] = [
  { name: "tasks", path: "/tasks", icon: <ListChecks size={22} /> },
  { name: "lists", path: "/lists", icon: <LayoutList size={22} /> },
  { name: "projects", path: "/projects", icon: <FolderKanban size={22} /> },
  { name: "backlog", path: "/backlog", icon: <Archive size={22} /> },
];

export function TabBar({
  active,
  badges,
}: {
  active: TabName | null;
  badges: Partial<
    Record<TabName, { count: number; tone: "danger" | "warning" | "neutral" }>
  >;
}) {
  const t = useT();
  return (
    <nav className="tabbar" aria-label={t.mainNav}>
      {TABS.map((tab) => {
        const badge = badges[tab.name];
        return (
          <a
            key={tab.name}
            href={`#${tab.path}`}
            className="tab"
            aria-current={active === tab.name ? "page" : undefined}
            onClick={(e: MouseEvent) => {
              e.preventDefault();
              navigate(tab.path, { replace: true });
              window.scrollTo({ top: 0 });
            }}
          >
            <span className="tab-icon">
              {tab.icon}
              {badge && badge.count > 0 && (
                <span
                  className={`tab-badge ${badge.tone}`}
                  aria-label={t.badgeItems(badge.count)}
                >
                  {badge.count > 99 ? "99+" : badge.count}
                </span>
              )}
            </span>
            <span className="tab-label">{t.tabs[tab.name]}</span>
          </a>
        );
      })}
    </nav>
  );
}

export function Fab({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className="fab" aria-label={label} onClick={onClick}>
      <Plus size={26} strokeWidth={2.5} />
    </button>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-icon">{icon}</div>
      <h2 className="empty-title">{title}</h2>
      <p className="empty-text">{text}</p>
      {action}
    </div>
  );
}

/** Banner shown when a new version of the app has been downloaded and is waiting. */
export function UpdatePrompt() {
  const t = useT();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();
  if (!needRefresh) return null;
  return (
    <div className="update-banner" role="alert">
      <span>{t.updateReady}</span>
      <div className="update-actions">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setNeedRefresh(false)}
        >
          {t.later}
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => void updateServiceWorker(true)}
        >
          {t.update}
        </button>
      </div>
    </div>
  );
}
