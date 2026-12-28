import { useId, useRef, useState, type FormEvent } from "react";
import { FolderKanban } from "lucide-react";
import type { Deadline, Priority, Task } from "../types";
import { useT } from "../lib/i18n";
import { useNow } from "../lib/now";
import { useRoute } from "../lib/router";
import { useActions, useData } from "../lib/store";
import { DeadlineField, PriorityPicker } from "./fields";
import { Sheet } from "./Sheet";
import { useToast } from "./Toast";

interface TaskFormProps {
  /** The task being edited; omit to create a new one. */
  task?: Task;
  /** Where a new task goes: null for the main list, or a project id. Ignored when editing. */
  projectId: string | null;
  onClose: () => void;
}

/**
 * Create / edit a task. Buttons: Cancel on the left; on the right a secondary button that saves
 * to the "other" place (backlog ⇄ active list) and the primary Save.
 */
export function TaskForm({ task, projectId, onClose }: TaskFormProps) {
  const { projects, settings } = useData();
  const actions = useActions();
  const toast = useToast();
  const t = useT();
  const now = useNow();
  const route = useRoute();
  const titleId = useId();
  const nameId = useId();
  const descId = useId();
  const nameRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [deadline, setDeadline] = useState<Deadline | null>(
    task?.deadline ?? null,
  );
  const [priority, setPriority] = useState<Priority>(
    task?.priority ?? settings.defaultPriority,
  );
  const [error, setError] = useState(false);

  const targetProjectId = task ? task.projectId : projectId;
  const project = projects.find((p) => p.id === targetProjectId);
  const projectName = project?.name ?? null;
  const secondaryLabel = task?.backlog
    ? t.task.saveToActive(projectName)
    : t.task.saveToBacklog;

  function save(useSecondary: boolean) {
    if (!title.trim()) {
      setError(true);
      nameRef.current?.focus();
      return;
    }
    const input = { title, description, deadline, priority };

    if (!task) {
      actions.addTask(input, {
        projectId: targetProjectId,
        backlog: useSecondary,
      });
      if (useSecondary) toast({ message: t.task.savedToBacklog });
      else if (route.name === "backlog")
        toast({ message: t.task.addedTo(projectName) });
    } else {
      const backlog = useSecondary ? !task.backlog : task.backlog;
      const reopen =
        backlog && !task.backlog ? { completedAt: null, failedAt: null } : {};
      actions.updateTask(task.id, { ...input, backlog, ...reopen });
      if (backlog !== task.backlog) {
        toast({
          message: backlog
            ? t.task.movedToBacklog
            : t.task.movedTo(projectName),
        });
      }
    }
    onClose();
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent)
      .submitter as HTMLButtonElement | null;
    save(submitter?.value === "secondary");
  }

  return (
    <Sheet onClose={onClose} labelledBy={titleId}>
      <form
        className="sheet-form"
        onSubmit={onSubmit}
        noValidate
        onKeyDown={(e) => {
          // Enter in a single-line field means "Save". Without this, implicit submission would
          // use the first submit button in the DOM, which is "Save to backlog".
          if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
            e.preventDefault();
            save(false);
          }
        }}
      >
        <header className="sheet-header">
          <h2 id={titleId} className="sheet-title">
            {task ? t.task.edit : t.task.new}
          </h2>
          {project && (
            <span className="context-chip">
              <FolderKanban size={14} />
              {project.name}
            </span>
          )}
          {task?.backlog && (
            <span className="lozenge neutral">{t.task.inBacklog}</span>
          )}
        </header>

        <div className="sheet-body">
          <div className="field">
            <label className="field-label" htmlFor={nameId}>
              {t.task.name}
            </label>
            <input
              id={nameId}
              ref={nameRef}
              className={`input input-lg${error ? " invalid" : ""}`}
              value={title}
              maxLength={200}
              autoFocus={!task}
              autoComplete="off"
              enterKeyHint="done"
              placeholder={t.task.namePlaceholder}
              aria-invalid={error}
              aria-describedby={error ? `${nameId}-error` : undefined}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(false);
              }}
            />
            {error && (
              <p id={`${nameId}-error`} className="hint error">
                {t.task.nameRequired}
              </p>
            )}
          </div>

          <div className="field">
            <label className="field-label" htmlFor={descId}>
              {t.description} <span className="optional">{t.optional}</span>
            </label>
            <textarea
              id={descId}
              className="input textarea"
              value={description}
              maxLength={2000}
              rows={3}
              placeholder={t.task.descPlaceholder}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <DeadlineField value={deadline} onChange={setDeadline} now={now} />
          <PriorityPicker value={priority} onChange={setPriority} />
        </div>

        <footer className="sheet-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t.cancel}
          </button>
          <div className="btn-group">
            <button
              type="submit"
              name="target"
              value="secondary"
              className="btn btn-secondary"
            >
              {secondaryLabel}
            </button>
            <button
              type="submit"
              name="target"
              value="primary"
              className="btn btn-primary"
            >
              {t.save}
            </button>
          </div>
        </footer>
      </form>
    </Sheet>
  );
}
