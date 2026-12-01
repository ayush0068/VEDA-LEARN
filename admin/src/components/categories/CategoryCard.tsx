import { ArrowDown, ArrowUp, BookOpen, Eye, EyeOff, ExternalLink, GripVertical, House, Pencil, Trash2 } from 'lucide-react';
import type { DragEvent } from 'react';
import { env } from '@/config/env';
import CourseImage from '@/components/courses/CourseImage';
import Switch from '@/components/common/Switch';
import RowMenu from '@/components/students/RowMenu';
import type { MenuItem } from '@/components/students/RowMenu';
import { CategoryIcon } from '@/constants/categoryIcons';
import type { AdminCategory } from '@/types/categories';

export interface CategoryActions {
  onEdit: (c: AdminCategory) => void;
  onActive: (c: AdminCategory, next: boolean) => void;
  onHome: (c: AdminCategory, next: boolean) => void;
  onDelete: (c: AdminCategory) => void;
  onMove: (c: AdminCategory, by: -1 | 1) => void;
}

export interface DragState {
  /** reordering by drag is only possible when nothing is filtered */
  enabled: boolean;
  dragging: string | null;
  over: string | null;
  start: (slug: string, e: DragEvent) => void;
  enter: (slug: string) => void;
  drop: (slug: string) => void;
  end: () => void;
}

interface Props {
  category: AdminCategory;
  index: number;
  total: number;
  view: 'grid' | 'list';
  canEdit: boolean;
  canDelete: boolean;
  selected: boolean;
  onSelect: (slug: string) => void;
  actions: CategoryActions;
  drag: DragState;
}

export default function CategoryCard({ category: c, index, total, view, canEdit, canDelete, selected, onSelect, actions, drag }: Props) {
  const items: MenuItem[] = [];
  if (canEdit) {
    items.push({ label: 'Edit category', icon: Pencil, onClick: () => actions.onEdit(c) });
    items.push(c.isActive ? { label: 'Hide from website', icon: EyeOff, onClick: () => actions.onActive(c, false) } : { label: 'Show on website', icon: Eye, onClick: () => actions.onActive(c, true) });
    if (index > 0) items.push({ label: 'Move earlier', icon: ArrowUp, onClick: () => actions.onMove(c, -1) });
    if (index < total - 1) items.push({ label: 'Move later', icon: ArrowDown, onClick: () => actions.onMove(c, 1) });
  }
  items.push({ label: 'View courses on website', icon: ExternalLink, onClick: () => window.open(`${env.siteUrl}/courses?category=${encodeURIComponent(c.slug)}`, '_blank', 'noopener') });
  if (canDelete) items.push({ label: 'Delete', icon: Trash2, onClick: () => actions.onDelete(c), danger: true });

  const isDragging = drag.dragging === c.slug;
  const isOver = drag.over === c.slug && drag.dragging !== c.slug;
  const dragProps = drag.enabled
    ? {
        draggable: true,
        onDragStart: (e: DragEvent) => drag.start(c.slug, e),
        onDragEnter: () => drag.enter(c.slug),
        onDragOver: (e: DragEvent) => e.preventDefault(),
        onDrop: (e: DragEvent) => {
          e.preventDefault();
          drag.drop(c.slug);
        },
        onDragEnd: drag.end,
      }
    : {};

  const ring = `${isOver ? 'border-saffron ring-2 ring-saffron/30' : selected ? 'border-gold ring-2 ring-gold/30' : 'border-line hover:border-gold/50'} ${isDragging ? 'opacity-40' : ''}`;

  const handle = drag.enabled && (
    <span title="Drag to reorder" className="flex h-8 w-6 shrink-0 cursor-grab items-center justify-center text-veda-muted active:cursor-grabbing" aria-hidden>
      <GripVertical size={17} />
    </span>
  );

  const check = canEdit && (
    <input
      type="checkbox"
      checked={selected}
      onChange={() => onSelect(c.slug)}
      aria-label={`Select ${c.name}`}
      className="h-4 w-4 shrink-0 cursor-pointer rounded border-line accent-[#9A5521]"
    />
  );

  const thumb = (cls: string) => (
    <CourseImage
      value={c.image}
      className={`${cls} object-cover`}
      fallback={
        <span className={`${cls} flex items-center justify-center bg-gradient-to-br from-veda-bark to-saffron text-ivory/90`}>
          <CategoryIcon name={c.icon} size={view === 'list' ? 22 : 34} />
        </span>
      }
    />
  );

  const badges = (
    <>
      {!c.isActive && <span className="rounded-md bg-veda-bark/85 px-2 py-0.5 text-[0.68rem] font-semibold text-ivory">Hidden</span>}
      {c.isActive && c.onHome && (
        <span className="inline-flex items-center gap-1 rounded-md bg-ivory/95 px-2 py-0.5 text-[0.68rem] font-semibold text-saffron shadow-sm">
          <House size={11} aria-hidden /> Homepage
        </span>
      )}
    </>
  );

  const courses = (
    <span className={`inline-flex items-center gap-1.5 text-[0.78rem] ${c.courseCount ? 'text-veda-text' : 'text-veda-muted'}`}>
      <BookOpen size={14} className="text-veda-muted" aria-hidden />
      {c.courseCount === 0 ? 'No courses yet' : `${c.courseCount} course${c.courseCount === 1 ? '' : 's'}`}
      {c.courseCount > 0 && c.liveCourseCount < c.courseCount && <span className="text-veda-muted">· {c.liveCourseCount} live</span>}
    </span>
  );

  if (view === 'list') {
    return (
      <li {...dragProps} className={`flex items-center gap-3 rounded-2xl border bg-card/90 p-2.5 shadow-card transition ${ring} ${c.isActive ? '' : 'opacity-80'}`}>
        {handle}
        {check}
        <button type="button" onClick={() => canEdit && actions.onEdit(c)} aria-label={`Edit ${c.name}`} className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-cream sm:h-16 sm:w-20">
          {thumb('h-full w-full')}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="truncate font-display text-[1rem] font-bold text-veda-bark">{c.name}</h3>
            <span className="flex gap-1.5">{badges}</span>
          </div>
          <p className="truncate text-[0.76rem] text-veda-muted">{c.description}</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3">
            {courses}
            <code className="truncate text-[0.7rem] text-veda-muted">/{c.slug}</code>
          </div>
        </div>
        <div className="hidden items-center gap-4 md:flex">
          <label className="flex items-center gap-2 text-[0.74rem] text-veda-muted">
            Visible <Switch checked={c.isActive} onChange={(v) => actions.onActive(c, v)} label={`${c.name} visible on website`} disabled={!canEdit} />
          </label>
          <label className="flex items-center gap-2 text-[0.74rem] text-veda-muted">
            Homepage <Switch checked={c.onHome} onChange={(v) => actions.onHome(c, v)} label={`${c.name} on homepage`} disabled={!canEdit || !c.isActive} />
          </label>
        </div>
        <RowMenu label={c.name} items={items} />
      </li>
    );
  }

  return (
    <li {...dragProps} className={`flex flex-col overflow-hidden rounded-2xl border bg-card/90 shadow-card transition duration-200 ${ring} ${c.isActive ? '' : 'opacity-85'}`}>
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-cream">
        <button type="button" onClick={() => canEdit && actions.onEdit(c)} aria-label={`Edit ${c.name}`} className="block h-full w-full">
          {thumb('h-full w-full')}
        </button>
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-veda-bark/55 to-transparent" aria-hidden />
        <span className="absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-lg bg-ivory/95 py-1 pl-1 pr-2 shadow-sm">
          {handle}
          {check}
          <span className="text-[0.7rem] font-semibold text-veda-bark">#{index + 1}</span>
        </span>
        <span className="absolute right-2.5 top-2.5 flex gap-1.5">{badges}</span>
        <span className="absolute bottom-2.5 left-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-ivory/95 text-saffron shadow-sm">
          <CategoryIcon name={c.icon} size={18} />
        </span>
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-display text-[1.08rem] font-bold leading-snug text-veda-bark">{c.name}</h3>
            <code className="block truncate text-[0.72rem] text-veda-muted">/{c.slug}</code>
          </div>
          <RowMenu label={c.name} items={items} />
        </div>
        <p className="mt-1.5 line-clamp-2 min-h-[2.4rem] text-[0.8rem] leading-snug text-veda-text">{c.description}</p>
        <div className="mt-2.5">{courses}</div>

        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line/70 pt-3">
          <label className="flex items-center justify-between gap-2 text-[0.75rem] text-veda-text">
            Visible
            <Switch checked={c.isActive} onChange={(v) => actions.onActive(c, v)} label={`${c.name} visible on website`} disabled={!canEdit} />
          </label>
          <label className="flex items-center justify-between gap-2 text-[0.75rem] text-veda-text">
            Homepage
            <Switch checked={c.onHome} onChange={(v) => actions.onHome(c, v)} label={`${c.name} on homepage`} disabled={!canEdit || !c.isActive} />
          </label>
        </div>
      </div>
    </li>
  );
}