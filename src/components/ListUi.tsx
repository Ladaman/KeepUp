import { useState, type CSSProperties } from "react";
import { Ellipsis, FolderOpen, ListX, Pencil, Trash2 } from "lucide-react";
import type { ListItem, TodoList } from "../types";
import { useT } from "../lib/i18n";
import { navigate } from "../lib/router";
import { useActions, useData } from "../lib/store";
import { useLongPress } from "../lib/useLongPress";
import { LIST_COLOR_HEX } from "./fields";
import { ListForm } from "./ListForm";
import { LetterTile, ProgressBar } from "./ProjectUi";
import { ActionSheet, type SheetAction } from "./Sheet";
import { useToast } from "./Toast";

/** CSS custom property that tints a list's tile, checkboxes and progress bar. */
export function listStyle(list: TodoList): CSSProperties {
  return { "--list": LIST_COLOR_HEX[list.color] } as CSSProperties;
}

export function listCounts(listId: string, items: ListItem[]) {
  let total = 0;
  let done = 0;
  for (const item of items) {
    if (item.listId !== listId) continue;
    total++;
    if (item.doneAt) done++;
  }
  return { total, done, left: total - done };
}

export function ListTile({ list, size = 40 }: { list: TodoList; size?: number }) {
  return <LetterTile name={list.name} color={LIST_COLOR_HEX[list.color]} size={size} />;
}

export function ListCard({ list, onMenu }: { list: TodoList; onMenu: (list: TodoList) => void }) {
  const { listItems } = useData();
  const t = useT();
  const { total, done } = listCounts(list.id, listItems);
  const longPress = useLongPress(() => onMenu(list));
  const summary = total === 0 ? t.list.empty : done === total ? t.list.allDone : t.list.progress(done, total);

  return (
    <article
      className="list-card"
      style={listStyle(list)}
      onClick={() => {
        if (!longPress.consumeClick()) navigate(`/lists/${list.id}`);
      }}
      {...longPress.handlers}
    >
      <div className="project-row">
        <ListTile list={list} />
        <div className="project-titles">
          <h3 className="project-name">{list.name}</h3>
          {list.description && <p className="list-desc">{list.description}</p>}
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label={t.optionsFor(list.name)}
          onClick={(e) => {
            e.stopPropagation();
            onMenu(list);
          }}
        >
          <Ellipsis size={18} />
        </button>
      </div>
      <div className="list-foot">
        <ProgressBar done={done} total={total} />
        <span className="project-count">{summary}</span>
      </div>
    </article>
  );
}

/** List create/edit sheet, context menu and delete confirmations, shared by the overview and detail screens. */
export function useListUi({ onDeleted }: { onDeleted?: () => void } = {}) {
  const { lists, listItems } = useData();
  const actions = useActions();
  const toast = useToast();
  const t = useT();
  const [form, setForm] = useState<{ listId?: string } | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const find = (id: string | null | undefined) => (id ? lists.find((l) => l.id === id) : undefined);
  const menuList = find(menuId);
  const confirmList = find(confirmId);
  const editList = find(form?.listId);

  const remove = (list: TodoList) => {
    const items = listItems.filter((i) => i.listId === list.id);
    actions.deleteList(list.id);
    onDeleted?.();
    toast({
      message: t.list.deleted,
      action: { label: t.undo, onClick: () => actions.restore({ lists: [list], listItems: items }) },
    });
  };

  const removeDone = (list: TodoList) => {
    const doneItems = listItems.filter((i) => i.listId === list.id && i.doneAt);
    actions.deleteItems(doneItems.map((i) => i.id));
    toast({
      message: t.list.doneDeleted(doneItems.length),
      action: { label: t.undo, onClick: () => actions.restore({ listItems: doneItems }) },
    });
  };

  const menuActions = (list: TodoList, includeOpen: boolean): SheetAction[] => {
    const { done } = listCounts(list.id, listItems);
    return [
      ...(includeOpen ? [{ label: t.open, icon: <FolderOpen size={18} />, onSelect: () => navigate(`/lists/${list.id}`) }] : []),
      { label: t.edit, icon: <Pencil size={18} />, onSelect: () => setForm({ listId: list.id }) },
      ...(done > 0 ? [{ label: t.list.deleteDone, icon: <ListX size={18} />, onSelect: () => removeDone(list) }] : []),
      { label: t.delete, icon: <Trash2 size={18} />, danger: true, onSelect: () => setConfirmId(list.id) },
    ];
  };

  const itemCount = confirmList ? listCounts(confirmList.id, listItems).total : 0;

  const ui = (includeOpen: boolean) => (
    <>
      {form && (!form.listId || editList) && (
        <ListForm list={editList} openAfterCreate={!form.listId} onClose={() => setForm(null)} />
      )}
      {menuList && <ActionSheet title={menuList.name} actions={menuActions(menuList, includeOpen)} onClose={() => setMenuId(null)} />}
      {confirmList && (
        <ActionSheet
          title={t.list.deleteTitle(confirmList.name)}
          message={t.list.deleteMessage(itemCount)}
          actions={[{ label: t.list.deleteConfirm, icon: <Trash2 size={18} />, danger: true, onSelect: () => remove(confirmList) }]}
          onClose={() => setConfirmId(null)}
        />
      )}
    </>
  );

  return {
    ui,
    newList: () => setForm({}),
    openMenu: (list: TodoList) => setMenuId(list.id),
  };
}
