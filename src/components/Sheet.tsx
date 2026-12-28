import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useT } from "../lib/i18n";

/** Height of the on-screen keyboard on browsers that overlay it (iOS) instead of resizing the page. */
function useKeyboardInset(): number {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () =>
      setInset(
        Math.max(
          0,
          Math.round(window.innerHeight - viewport.height - viewport.offsetTop),
        ),
      );
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, []);
  return inset;
}

interface SheetProps {
  onClose: () => void;
  labelledBy?: string;
  children: ReactNode;
}

/**
 * Bottom sheet built on a modal <dialog> (focus trapping, Escape, top layer for free).
 * It is open while mounted: render it conditionally to open and close it.
 */
export function Sheet({ onClose, labelledBy, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const keyboardInset = useKeyboardInset();

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={labelledBy}
      style={{ "--keyboard-inset": `${keyboardInset}px` } as CSSProperties}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // Clicks on the backdrop target the <dialog> itself; clicks inside hit .sheet-inner.
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="sheet-inner">
        <div className="sheet-handle" aria-hidden="true" />
        {children}
      </div>
    </dialog>
  );
}

export interface SheetAction {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  danger?: boolean;
}

interface ActionSheetProps {
  title?: string;
  message?: string;
  actions: SheetAction[];
  onClose: () => void;
}

/** A list of actions in a bottom sheet. Doubles as the confirmation dialog. */
export function ActionSheet({
  title,
  message,
  actions,
  onClose,
}: ActionSheetProps) {
  const titleId = useId();
  const t = useT();
  return (
    <Sheet onClose={onClose} labelledBy={title ? titleId : undefined}>
      {(title || message) && (
        <div className="action-head">
          {title && (
            <h2 id={titleId} className="action-title">
              {title}
            </h2>
          )}
          {message && <p className="action-message">{message}</p>}
        </div>
      )}
      <div className="action-list">
        {actions.map((action) => (
          <button
            key={action.label}
            type="button"
            className={`action-item${action.danger ? " danger" : ""}`}
            onClick={() => {
              onClose();
              action.onSelect();
            }}
          >
            {action.icon}
            <span>{action.label}</span>
          </button>
        ))}
      </div>
      <button type="button" className="action-cancel" onClick={onClose}>
        {t.cancel}
      </button>
    </Sheet>
  );
}
