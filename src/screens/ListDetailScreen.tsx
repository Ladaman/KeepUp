import { useId, useRef, useState, type FormEvent } from "react";
import { Check, ChevronDown, Ellipsis, ListX, Pencil, Plus, Trash2 } from "lucide-react";
import type { ListItem } from "../types";
import { EmptyState, ScreenHeader } from "../components/layout";
import { listCounts, listStyle, useListUi } from "../components/ListUi";
import { ActionSheet } from "../components/Sheet";
import { Sheet } from "../components/Sheet";
import { useToast } from "../components/Toast";
import { useT } from "../lib/i18n";
import { goBack, navigate } from "../lib/router";
import { useActions, useData } from "../lib/store";
import { useLongPress } from "../lib/useLongPress";

function ItemRow({
  item,
  onEdit,
  onMenu,
}: {
  item: ListItem;
  onEdit: (item: ListItem) => void;
  onMenu: (item: ListItem) => void;
}) {
  const actions = useActions();
  const t = useT();
  const longPress = useLongPress(() => onMenu(item));
  const done = !!item.doneAt;

  return (
    <div
      className={`check-row${done ? " is-done" : ""}`}
      onClick={() => {
        if (!longPress.consumeClick()) onEdit(item);
      }}
      {...longPress.handlers}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={done ? t.task.markNotDoneAria(item.title) : t.task.markDoneAria(item.title)}
        className="item-check"
        onClick={(e) => {
          e.stopPropagation();
          actions.setItemDone(item.id, !done);
        }}
      >
        <Check size={13} strokeWidth={3.25} />
      </button>
      <span className="item-title">{item.title}</span>
      <button
        type="button"
        className="icon-btn item-more"
        aria-label={t.optionsFor(item.title)}
        onClick={(e) => {
          e.stopPropagation();
          onMenu(item);
        }}
      >
        <Ellipsis size={18} />
      </button>
    </div>
  );
}

function ItemForm({ item, onClose }: { item: ListItem; onClose: () => void }) {
  const actions = useActions();
  const t = useT();
  const titleId = useId();
  const inputId = useId();
  const [title, setTitle] = useState(item.title);
  const [error, setError] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) {
      setError(true);
      return;
    }
    actions.renameItem(item.id, title);
    onClose();
  }

  return (
    <Sheet onClose={onClose} labelledBy={titleId}>
      <form className="sheet-form" onSubmit={onSubmit} noValidate>
        <header className="sheet-header">
          <h2 id={titleId} className="sheet-title">
            {t.list.editItem}
          </h2>
        </header>
        <div className="sheet-body">
          <div className="field">
            <label className="field-label" htmlFor={inputId}>
              {t.list.itemLabel}
            </label>
            <input
              id={inputId}
              className={`input input-lg${error ? " invalid" : ""}`}
              value={title}
              maxLength={200}
              autoFocus
              autoComplete="off"
              enterKeyHint="done"
              aria-invalid={error}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(false);
              }}
            />
            {error && <p className="hint error">{t.list.itemRequired}</p>}
          </div>
        </div>
        <footer className="sheet-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t.cancel}
          </button>
          <button type="submit" className="btn btn-primary">
            {t.save}
          </button>
        </footer>
      </form>
    </Sheet>
  );
}

export function ListDetailScreen({ id }: { id: string }) {
  const { lists, listItems, settings } = useData();
  const actions = useActions();
  const toast = useToast();
  const t = useT();
  const list = lists.find((l) => l.id === id);
  const listUi = useListUi({ onDeleted: () => navigate("/lists", { replace: true }) });
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");
  const [doneCollapsed, setDoneCollapsed] = useState(settings.collapseDone);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const back = () => goBack("/lists");

  if (!list) {
    return (
      <>
        <ScreenHeader title={t.tabs.lists} onBack={back} avatar={false} />
        <main className="screen">
          <EmptyState
            icon={<ListX size={28} />}
            title={t.list.notFound}
            text={t.list.notFoundText}
            action={
              <button type="button" className="btn btn-secondary" onClick={() => navigate("/lists", { replace: true })}>
                {t.list.backToLists}
              </button>
            }
          />
        </main>
      </>
    );
  }

  const items = listItems.filter((i) => i.listId === list.id);
  // New items appear right under the add field, so open items are newest first.
  const open = items.filter((i) => !i.doneAt).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const done = items.filter((i) => i.doneAt).sort((a, b) => (b.doneAt ?? "").localeCompare(a.doneAt ?? ""));
  const { left } = listCounts(list.id, listItems);
  const editing = editingId ? items.find((i) => i.id === editingId) : undefined;
  const menuItem = menuId ? items.find((i) => i.id === menuId) : undefined;

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || !list) return;
    actions.addItem(list.id, draft);
    setDraft("");
    inputRef.current?.focus(); // keep the keyboard up for the next item
  }

  const removeItem = (item: ListItem) => {
    actions.deleteItems([item.id]);
    toast({ message: t.list.itemDeleted, action: { label: t.undo, onClick: () => actions.restore({ listItems: [item] }) } });
  };

  const renderRows = (rows: ListItem[]) =>
    rows.map((item) => (
      <ItemRow key={item.id} item={item} onEdit={(i) => setEditingId(i.id)} onMenu={(i) => setMenuId(i.id)} />
    ));

  return (
    <div style={listStyle(list)}>
      <ScreenHeader
        onBack={back}
        title={list.name}
        subtitle={items.length ? t.list.summary(left, done.length) : t.list.empty}
        avatar={false}
        actions={
          <button type="button" className="icon-btn" aria-label={t.list.options} onClick={() => listUi.openMenu(list)}>
            <Ellipsis size={20} />
          </button>
        }
      />
      <main className="screen">
        {list.description && <p className="list-intro">{list.description}</p>}

        <form className="composer" onSubmit={add}>
          <input
            ref={inputRef}
            className="input"
            value={draft}
            maxLength={200}
            autoComplete="off"
            enterKeyHint="enter"
            placeholder={t.list.addPlaceholder}
            aria-label={t.list.addPlaceholder}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit" className="composer-add" aria-label={t.list.addAria} disabled={!draft.trim()}>
            <Plus size={22} strokeWidth={2.5} />
          </button>
        </form>

        {items.length === 0 ? (
          <p className="list-empty">
            <strong>{t.list.emptyTitle}</strong>
            {t.list.emptyText}
          </p>
        ) : (
          <>
            {open.length > 0 && <div className="checklist">{renderRows(open)}</div>}
            {done.length > 0 && (
              <section className="done-section">
                <button
                  type="button"
                  className="group-header"
                  aria-expanded={!doneCollapsed}
                  onClick={() => setDoneCollapsed((c) => !c)}
                >
                  <ChevronDown size={16} className="group-chevron" />
                  <h2 className="group-title">{t.list.doneHeading}</h2>
                  <span className="group-count">{done.length}</span>
                </button>
                {!doneCollapsed && <div className="checklist">{renderRows(done)}</div>}
              </section>
            )}
          </>
        )}
      </main>

      {editing && <ItemForm key={editing.id} item={editing} onClose={() => setEditingId(null)} />}
      {menuItem && (
        <ActionSheet
          title={menuItem.title}
          actions={[
            { label: t.edit, icon: <Pencil size={18} />, onSelect: () => setEditingId(menuItem.id) },
            { label: t.delete, icon: <Trash2 size={18} />, danger: true, onSelect: () => removeItem(menuItem) },
          ]}
          onClose={() => setMenuId(null)}
        />
      )}
      {listUi.ui(false)}
    </div>
  );
}
