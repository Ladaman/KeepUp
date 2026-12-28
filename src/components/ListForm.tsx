import { useId, useRef, useState, type FormEvent } from "react";
import type { ListColor, TodoList } from "../types";
import { useT } from "../lib/i18n";
import { navigate } from "../lib/router";
import { useActions } from "../lib/store";
import { ColorPicker } from "./fields";
import { Sheet } from "./Sheet";

interface ListFormProps {
  list?: TodoList;
  onClose: () => void;
  /** Open the list right after creating it. */
  openAfterCreate?: boolean;
}

export function ListForm({ list, onClose, openAfterCreate = false }: ListFormProps) {
  const actions = useActions();
  const t = useT();
  const titleId = useId();
  const nameId = useId();
  const descId = useId();
  const nameRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(list?.name ?? "");
  const [description, setDescription] = useState(list?.description ?? "");
  const [color, setColor] = useState<ListColor>(list?.color ?? "violet");
  const [error, setError] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setError(true);
      nameRef.current?.focus();
      return;
    }
    const input = { name, description, color };
    if (list) {
      actions.updateList(list.id, input);
      onClose();
    } else {
      const created = actions.addList(input);
      onClose();
      if (openAfterCreate) navigate(`/lists/${created.id}`);
    }
  }

  return (
    <Sheet onClose={onClose} labelledBy={titleId}>
      <form className="sheet-form" onSubmit={onSubmit} noValidate>
        <header className="sheet-header">
          <h2 id={titleId} className="sheet-title">
            {list ? t.list.edit : t.list.new}
          </h2>
        </header>

        <div className="sheet-body">
          <div className="field">
            <label className="field-label" htmlFor={nameId}>
              {t.list.name}
            </label>
            <input
              id={nameId}
              ref={nameRef}
              className={`input input-lg${error ? " invalid" : ""}`}
              value={name}
              maxLength={200}
              autoFocus={!list}
              autoComplete="off"
              enterKeyHint="done"
              placeholder={t.list.namePlaceholder}
              aria-invalid={error}
              aria-describedby={error ? `${nameId}-error` : undefined}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(false);
              }}
            />
            {error && (
              <p id={`${nameId}-error`} className="hint error">
                {t.list.nameRequired}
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
              rows={2}
              placeholder={t.list.descPlaceholder}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <ColorPicker value={color} onChange={setColor} />
        </div>

        <footer className="sheet-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t.cancel}
          </button>
          <button type="submit" className="btn btn-primary">
            {list ? t.save : t.list.create}
          </button>
        </footer>
      </form>
    </Sheet>
  );
}
