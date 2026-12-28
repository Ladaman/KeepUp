import { useId, useRef, useState, type FormEvent } from "react";
import type { Deadline, Project } from "../types";
import { useT } from "../lib/i18n";
import { navigate } from "../lib/router";
import { useNow } from "../lib/now";
import { useActions } from "../lib/store";
import { DeadlineField } from "./fields";
import { Sheet } from "./Sheet";

interface ProjectFormProps {
  project?: Project;
  onClose: () => void;
  /** Open the project right after creating it. */
  openAfterCreate?: boolean;
}

export function ProjectForm({
  project,
  onClose,
  openAfterCreate = false,
}: ProjectFormProps) {
  const actions = useActions();
  const t = useT();
  const now = useNow();
  const titleId = useId();
  const nameId = useId();
  const descId = useId();
  const nameRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(project?.name ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [deadline, setDeadline] = useState<Deadline | null>(
    project?.deadline ?? null,
  );
  const [error, setError] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setError(true);
      nameRef.current?.focus();
      return;
    }
    const input = { name, description, deadline };
    if (project) {
      actions.updateProject(project.id, input);
      onClose();
    } else {
      const created = actions.addProject(input);
      onClose();
      if (openAfterCreate) navigate(`/projects/${created.id}`);
    }
  }

  return (
    <Sheet onClose={onClose} labelledBy={titleId}>
      <form className="sheet-form" onSubmit={onSubmit} noValidate>
        <header className="sheet-header">
          <h2 id={titleId} className="sheet-title">
            {project ? t.project.edit : t.project.new}
          </h2>
        </header>

        <div className="sheet-body">
          <div className="field">
            <label className="field-label" htmlFor={nameId}>
              {t.project.name}
            </label>
            <input
              id={nameId}
              ref={nameRef}
              className={`input input-lg${error ? " invalid" : ""}`}
              value={name}
              maxLength={200}
              autoFocus={!project}
              autoComplete="off"
              enterKeyHint="done"
              placeholder={t.project.namePlaceholder}
              aria-invalid={error}
              aria-describedby={error ? `${nameId}-error` : undefined}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(false);
              }}
            />
            {error && (
              <p id={`${nameId}-error`} className="hint error">
                {t.project.nameRequired}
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
              placeholder={t.project.descPlaceholder}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <DeadlineField value={deadline} onChange={setDeadline} now={now} />
        </div>

        <footer className="sheet-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t.cancel}
          </button>
          <button type="submit" className="btn btn-primary">
            {project ? t.save : t.project.create}
          </button>
        </footer>
      </form>
    </Sheet>
  );
}
