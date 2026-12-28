import { LayoutList } from "lucide-react";
import { EmptyState, Fab, ScreenHeader } from "../components/layout";
import { ListCard, useListUi } from "../components/ListUi";
import { useT } from "../lib/i18n";
import { useData } from "../lib/store";

export function ListsScreen() {
  const { lists } = useData();
  const t = useT();
  const listUi = useListUi();
  const ordered = [...lists].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return (
    <>
      <ScreenHeader title={t.tabs.lists} subtitle={lists.length ? t.lists.subtitle(lists.length) : t.lists.subtitleEmpty} />
      <main className="screen">
        {lists.length === 0 ? (
          <EmptyState
            icon={<LayoutList size={28} />}
            title={t.lists.emptyTitle}
            text={t.lists.emptyText}
            action={
              <button type="button" className="btn btn-primary" onClick={listUi.newList}>
                {t.lists.create}
              </button>
            }
          />
        ) : (
          <div className="card-list">
            {ordered.map((list) => (
              <ListCard key={list.id} list={list} onMenu={listUi.openMenu} />
            ))}
          </div>
        )}
      </main>
      <Fab label={t.list.new} onClick={listUi.newList} />
      {listUi.ui(true)}
    </>
  );
}
