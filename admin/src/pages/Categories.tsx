import { CircleCheck, Download, EyeOff, FolderOpen, House, LayoutGrid, List, Plus, RefreshCw, Search, Tags, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { Card } from '@/components/common/Card';
import StatCard from '@/components/common/StatCard';
import { Spinner, btnPrimary, btnSecondary, inputClass } from '@/components/common/ui';
import CategoryCard from '@/components/categories/CategoryCard';
import type { CategoryActions, DragState } from '@/components/categories/CategoryCard';
import CategoryFormDrawer from '@/components/categories/CategoryFormDrawer';
import DeleteCategoryDialog from '@/components/categories/DeleteCategoryDialog';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { bulkCategoryStatus, deleteCategory, listCategories, reorderCategories, syncCategories, updateCategory } from '@/services/categories.service';
import type { AdminCategory, CategoryFilter, CategoryList } from '@/types/categories';

const VIEW_KEY = 'vedalearn_admin_category_view';
const readView = (): 'grid' | 'list' => {
  try {
    return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid';
  } catch {
    return 'grid';
  }
};

const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

export default function Categories() {
  const toast = useToast();
  const { can } = useAuth();
  const canEdit = can('categories', 'edit');
  const canDelete = can('categories', 'full');

  const [data, setData] = useState<CategoryList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [view, setView] = useState<'grid' | 'list'>(readView);
  const [selected, setSelected] = useState<string[]>([]);
  const [editing, setEditing] = useState<AdminCategory | 'new' | null>(null);
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);

  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);

  const requestId = useRef(0);
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    const id = ++requestId.current;
    setLoading(true);
    setError('');
    listCategories()
      .then((result) => {
        if (id === requestId.current) setData(result);
      })
      .catch((err: unknown) => {
        if (id === requestId.current) setError(err instanceof Error ? err.message : 'Could not load categories');
      })
      .finally(() => {
        if (id === requestId.current) setLoading(false);
      });
  }, [reloadKey]);

  const all = data?.categories ?? [];
  const stats = data?.stats;
  const filtering = Boolean(search.trim()) || filter !== 'all';

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all.filter((c) => {
      if (filter === 'active' && !c.isActive) return false;
      if (filter === 'hidden' && c.isActive) return false;
      if (filter === 'home' && !(c.isActive && c.onHome)) return false;
      if (filter === 'empty' && c.courseCount > 0) return false;
      return !q || `${c.name} ${c.slug} ${c.description}`.toLowerCase().includes(q);
    });
  }, [all, search, filter]);

  const pickFilter = (next: CategoryFilter) => setFilter((cur) => (cur === next ? 'all' : next));

  const changeView = (next: 'grid' | 'list') => {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      /* optional */
    }
  };

  // ---- saving helpers: change the list at once, tell the server, and re-load if the server says no ----
  const patchLocal = (slug: string, patch: Partial<AdminCategory>) =>
    setData((d) => (d ? { ...d, categories: d.categories.map((c) => (c.slug === slug ? { ...c, ...patch } : c)) } : d));

  const setFlag = async (c: AdminCategory, patch: { isActive?: boolean; onHome?: boolean }, message: string) => {
    patchLocal(c.slug, patch);
    try {
      await updateCategory(c.slug, patch);
      toast.success(message);
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update the category');
      reload();
    }
  };

  const commitOrder = async (next: AdminCategory[]) => {
    setData((d) => (d ? { ...d, categories: next.map((c, i) => ({ ...c, order: i + 1 })) } : d));
    try {
      await reorderCategories(next.map((c) => c.slug));
      toast.success('New order saved. The website uses it right away.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save the order');
      reload();
    }
  };

  const actions: CategoryActions = {
    onEdit: (c) => setEditing(c),
    onActive: (c, next) => setFlag(c, { isActive: next }, next ? `“${c.name}” is visible on the website` : `“${c.name}” is hidden from the website`),
    onHome: (c, next) => setFlag(c, { onHome: next }, next ? `“${c.name}” is shown on the homepage` : `“${c.name}” was removed from the homepage`),
    onDelete: (c) => setDeleting(c),
    onMove: (c, by) => {
      const from = all.findIndex((x) => x.slug === c.slug);
      const to = from + by;
      if (from < 0 || to < 0 || to >= all.length) return;
      void commitOrder(move(all, from, to));
    },
  };

  const drag: DragState = {
    enabled: canEdit && !filtering,
    dragging,
    over,
    start: (slug, e: DragEvent) => {
      setDragging(slug);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', slug);
    },
    enter: (slug) => setOver(slug),
    drop: (slug) => {
      const from = all.findIndex((c) => c.slug === dragging);
      const to = all.findIndex((c) => c.slug === slug);
      setDragging(null);
      setOver(null);
      if (from < 0 || to < 0 || from === to) return;
      void commitOrder(move(all, from, to));
    },
    end: () => {
      setDragging(null);
      setOver(null);
    },
  };

  const confirmDelete = async (c: AdminCategory, moveTo?: string) => {
    const result = await deleteCategory(c.slug, moveTo);
    const target = all.find((x) => x.slug === result.movedTo)?.name ?? result.movedTo;
    toast.success(result.moved ? `“${c.name}” was deleted. ${result.moved} course${result.moved === 1 ? '' : 's'} moved to “${target}”.` : `“${c.name}” was deleted`);
    setDeleting(null);
    setSelected((s) => s.filter((x) => x !== c.slug));
    reload();
  };

  const sync = async () => {
    setSyncing(true);
    try {
      const r = await syncCategories();
      toast.success(r.created ? `Added ${r.created} categor${r.created === 1 ? 'y' : 'ies'} used by courses: ${r.names.join(', ')}` : 'Every category used by a course already has a card');
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not import categories');
    } finally {
      setSyncing(false);
    }
  };

  const bulk = async (patch: { isActive?: boolean; onHome?: boolean }, message: string) => {
    setBulkBusy(true);
    try {
      await bulkCategoryStatus(selected, patch);
      toast.success(message);
      setSelected([]);
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update the categories');
    } finally {
      setBulkBusy(false);
    }
  };

  const toggleSelect = (slug: string) => setSelected((s) => (s.includes(slug) ? s.filter((x) => x !== slug) : [...s, slug]));
  const allShownSelected = visible.length > 0 && visible.every((c) => selected.includes(c.slug));

  const saved = (message: string) => {
    setEditing(null);
    toast.success(message);
    reload();
  };

  return (
    <div className="space-y-3.5 sm:space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[1.6rem] font-bold leading-tight text-veda-bark sm:text-[1.9rem]">Categories</h1>
          <p className="max-w-2xl text-[0.88rem] text-veda-muted">
            Organise your courses. Categories control the homepage cards, the filter on the Courses page and the list in the course form. Changes go live instantly.
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <button type="button" onClick={reload} disabled={loading} aria-label="Refresh" className={`${btnSecondary} !px-3`}>
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} aria-hidden />
          </button>
          {canEdit && (
            <button type="button" onClick={sync} disabled={syncing} title="Create cards for categories that courses already use" className={`${btnSecondary} hidden sm:inline-flex`}>
              {syncing ? <Spinner /> : <Download size={16} aria-hidden />} Import from courses
            </button>
          )}
          {canEdit && (
            <button type="button" onClick={() => setEditing('new')} className={`${btnPrimary} flex-1 sm:flex-none`}>
              <Plus size={17} aria-hidden /> Add Category
            </button>
          )}
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
        <StatCard icon={Tags} label="Total categories" hint={stats ? `${stats.courses} courses in all` : undefined} value={stats?.total} selected={filter === 'all'} onClick={() => pickFilter('all')} />
        <StatCard icon={CircleCheck} label="Visible" hint="Shown on the website" value={stats?.active} selected={filter === 'active'} onClick={() => pickFilter('active')} />
        <StatCard icon={EyeOff} label="Hidden" value={stats?.hidden} selected={filter === 'hidden'} onClick={() => pickFilter('hidden')} />
        <StatCard icon={House} label="On homepage" hint="Course Categories section" value={stats?.onHome} selected={filter === 'home'} onClick={() => pickFilter('home')} />
        <StatCard icon={FolderOpen} label="Empty" hint="No courses yet" value={stats?.empty} selected={filter === 'empty'} onClick={() => pickFilter('empty')} />
      </div>

      <Card className="p-3.5 sm:p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-veda-muted" aria-hidden />
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, address or description…" aria-label="Search categories" className={`${inputClass} pl-10 pr-9`} />
            {search && (
              <button type="button" onClick={() => setSearch('')} aria-label="Clear search" className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-veda-muted hover:bg-cream hover:text-veda-bark">
                <X size={14} />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            {canEdit && visible.length > 0 && (
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-white/70 px-3 py-2.5 text-[0.82rem] font-semibold text-veda-bark">
                <input
                  type="checkbox"
                  checked={allShownSelected}
                  onChange={() => setSelected(allShownSelected ? [] : visible.map((c) => c.slug))}
                  className="h-4 w-4 cursor-pointer rounded border-line accent-[#9A5521]"
                />
                Select all
              </label>
            )}
            <div role="group" aria-label="Layout" className="flex rounded-xl border border-line bg-white/70 p-1">
              {([['grid', LayoutGrid, 'Grid view'], ['list', List, 'List view']] as const).map(([key, Icon, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => changeView(key)}
                  aria-label={label}
                  aria-pressed={view === key}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${view === key ? 'bg-veda-brown text-ivory' : 'text-veda-muted hover:text-veda-bark'}`}
                >
                  <Icon size={17} aria-hidden />
                </button>
              ))}
            </div>
          </div>
        </div>
        <p className="mt-2.5 text-[0.76rem] text-veda-muted">
          {drag.enabled
            ? 'Tip: drag a card by its handle, or use “Move earlier / later” in its menu, to change the order on the website.'
            : canEdit && filtering
              ? 'Clear the search and filters to change the order.'
              : null}
        </p>
      </Card>

      {selected.length > 0 && canEdit && (
        <div role="region" aria-label="Selected categories" className="sticky top-2 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-gold/50 bg-ivory p-2.5 shadow-lg">
          <span className="px-2 text-[0.85rem] font-semibold text-veda-bark">{selected.length} selected</span>
          <button type="button" disabled={bulkBusy} onClick={() => bulk({ isActive: true }, 'Selected categories are visible on the website')} className={`${btnSecondary} !py-2`}>
            Show
          </button>
          <button type="button" disabled={bulkBusy} onClick={() => bulk({ isActive: false }, 'Selected categories are hidden from the website')} className={`${btnSecondary} !py-2`}>
            Hide
          </button>
          <button type="button" disabled={bulkBusy} onClick={() => bulk({ onHome: true }, 'Added to the homepage')} className={`${btnSecondary} !py-2`}>
            Add to homepage
          </button>
          <button type="button" disabled={bulkBusy} onClick={() => bulk({ onHome: false }, 'Removed from the homepage')} className={`${btnSecondary} !py-2`}>
            Remove from homepage
          </button>
          <button type="button" onClick={() => setSelected([])} className="ml-auto rounded-lg px-2 py-1 text-[0.8rem] font-semibold text-veda-muted hover:text-veda-bark">
            Clear
          </button>
        </div>
      )}

      {error && !data ? (
        <Card className="flex flex-col items-center px-4 py-14 text-center">
          <p className="font-display text-lg font-bold text-veda-bark">Could not load categories</p>
          <p className="mt-1 max-w-sm text-[0.85rem] text-veda-muted">{error}</p>
          <button type="button" onClick={reload} className={`${btnSecondary} mt-4`}>
            <RefreshCw size={15} aria-hidden /> Try again
          </button>
        </Card>
      ) : loading && !data ? (
        <div className="flex justify-center py-20" role="status" aria-label="Loading categories">
          <Spinner className="h-7 w-7 text-saffron" />
        </div>
      ) : visible.length === 0 ? (
        <Card className="flex flex-col items-center px-4 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-peach text-saffron">
            <Tags size={26} strokeWidth={1.5} aria-hidden />
          </span>
          <p className="mt-3 font-display text-lg font-bold text-veda-bark">{filtering ? 'No category matches' : 'No categories yet'}</p>
          <p className="mt-1 max-w-sm text-[0.85rem] text-veda-muted">{filtering ? 'Try another search or clear the filters.' : 'Add your first category, or import the ones your courses already use.'}</p>
          {filtering ? (
            <button type="button" onClick={() => { setSearch(''); setFilter('all'); }} className={`${btnSecondary} mt-4`}>
              Clear filters
            </button>
          ) : (
            canEdit && (
              <div className="mt-4 flex gap-2">
                <button type="button" onClick={sync} className={btnSecondary}>
                  <Download size={16} aria-hidden /> Import from courses
                </button>
                <button type="button" onClick={() => setEditing('new')} className={btnPrimary}>
                  <Plus size={16} aria-hidden /> Add Category
                </button>
              </div>
            )
          )}
        </Card>
      ) : (
        <ul className={view === 'grid' ? 'grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4' : 'space-y-2.5'} aria-label="Categories">
          {visible.map((c) => (
            <CategoryCard
              key={c.slug}
              category={c}
              index={all.findIndex((x) => x.slug === c.slug)}
              total={all.length}
              view={view}
              canEdit={canEdit}
              canDelete={canDelete}
              selected={selected.includes(c.slug)}
              onSelect={toggleSelect}
              actions={actions}
              drag={drag}
            />
          ))}
        </ul>
      )}

      <CategoryFormDrawer target={editing} onClose={() => setEditing(null)} onSaved={saved} />
      <DeleteCategoryDialog category={deleting} others={all} onClose={() => setDeleting(null)} onConfirm={confirmDelete} />
    </div>
  );
}