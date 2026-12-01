import { Save } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import Modal from '@/components/common/Modal';
import Switch from '@/components/common/Switch';
import { Spinner, btnPrimary, btnSecondary, inputClass } from '@/components/common/ui';
import CourseImage from '@/components/courses/CourseImage';
import Field from '@/components/courses/Field';
import MediaField from '@/components/courses/MediaField';
import { CategoryIcon, ICON_OPTIONS } from '@/constants/categoryIcons';
import { createCategory, updateCategory } from '@/services/categories.service';
import type { AdminCategory } from '@/types/categories';

interface Props {
  /** null = closed, 'new' = add, otherwise the category being edited */
  target: AdminCategory | 'new' | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export default function CategoryFormDrawer({ target, ...rest }: Props) {
  if (!target) return null;
  return <Form key={target === 'new' ? 'new' : target.slug} target={target} {...rest} />;
}

const slugify = (v: string) =>
  v
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

function Form({ target, onClose, onSaved }: Omit<Props, 'target'> & { target: AdminCategory | 'new' }) {
  const editing = target === 'new' ? null : target;
  const [name, setName] = useState(editing?.name ?? '');
  const [slug, setSlug] = useState(editing?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(editing));
  const [description, setDescription] = useState(editing?.description ?? '');
  const [image, setImage] = useState(editing?.image ?? '');
  const [icon, setIcon] = useState(editing?.icon ?? 'sparkles');
  const [isActive, setIsActive] = useState(editing?.isActive ?? true);
  const [onHome, setOnHome] = useState(editing?.onHome ?? true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const slugChanged = Boolean(editing) && slug !== editing?.slug;

  const changeName = (v: string) => {
    setName(v);
    if (!slugTouched) setSlug(slugify(v));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!name.trim()) return setError('Name is required');
    if (!description.trim()) return setError('Add a short description - it appears on the category card');
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return setError('Web address can only have small letters, numbers and dashes');

    setBusy(true);
    setError('');
    const payload = { name: name.trim(), slug, description: description.trim(), image, icon, isActive, onHome };
    try {
      const { category } = await (editing ? updateCategory(editing.slug, payload) : createCategory(payload));
      onSaved(editing ? `“${category.name}” was updated` : `“${category.name}” was added`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      variant="drawer"
      drawerWidth="max-w-[560px]"
      onClose={onClose}
      busy={busy}
      title={editing ? 'Edit category' : 'Add category'}
      subtitle={editing ? `/${editing.slug}` : 'Appears on the homepage and as a filter on the Courses page'}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
          {error && (
            <p role="alert" className="flex-1 text-[0.8rem] text-red-700">
              {error}
            </p>
          )}
          <button type="button" onClick={onClose} disabled={busy} className={btnSecondary}>
            Cancel
          </button>
          <button type="submit" form="category-form" disabled={busy} className={btnPrimary}>
            {busy ? <Spinner /> : <Save size={16} aria-hidden />}
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Add category'}
          </button>
        </div>
      }
    >
      <form id="category-form" onSubmit={submit} className="space-y-5" noValidate>
        {/* live preview: how the homepage card will look */}
        <div>
          <span className="mb-1.5 block text-[0.8rem] font-semibold text-veda-bark">Live preview</span>
          <div className="rounded-2xl border border-line bg-cream/60 p-3">
            <div className="mx-auto flex max-w-[210px] flex-col overflow-hidden rounded-2xl border border-gold/30 bg-ivory shadow-card">
              <div className="aspect-[4/3] w-full overflow-hidden bg-cream">
                <CourseImage
                  value={image}
                  className="h-full w-full object-cover"
                  fallback={
                    <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-veda-bark to-saffron text-ivory/90">
                      <CategoryIcon name={icon} size={40} />
                    </span>
                  }
                />
              </div>
              <div className="p-3 text-center">
                <span className="mx-auto -mt-8 mb-1.5 flex h-9 w-9 items-center justify-center rounded-full border border-gold/40 bg-ivory text-saffron shadow-sm">
                  <CategoryIcon name={icon} size={18} />
                </span>
                <p className="font-display text-[0.98rem] font-bold leading-tight text-veda-bark">{name.trim() || 'Category name'}</p>
                <p className="mt-1 line-clamp-2 text-[0.72rem] leading-snug text-veda-muted">{description.trim() || 'A short line about this category'}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <input value={name} onChange={(e) => changeName(e.target.value)} maxLength={60} placeholder="e.g. Vedic Astrology" className={inputClass} autoFocus />
          </Field>
          <Field label="Web address" hint={slugChanged ? 'Courses in this category are moved to the new address automatically.' : 'Used in links, e.g. /courses?category=' + (slug || 'name')}>
            <input
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
              }}
              maxLength={60}
              placeholder="vedic-astrology"
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Short description" hint={`${description.length}/160 · shown on the category card`}>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={160} rows={2} placeholder="Understand life through ancient wisdom" className={`${inputClass} resize-none`} />
        </Field>

        <MediaField label="Card picture" kind="image" value={image} onChange={setImage} hint="Wide pictures look best (about 4:3). Without a picture the icon below is shown." placeholder="Or paste a picture link" />

        <div>
          <span className="mb-1.5 block text-[0.8rem] font-semibold text-veda-bark">Icon</span>
          <div role="radiogroup" aria-label="Icon" className="grid grid-cols-6 gap-1.5 sm:grid-cols-8">
            {ICON_OPTIONS.map((o) => (
              <button
                key={o.key}
                type="button"
                role="radio"
                aria-checked={icon === o.key}
                aria-label={o.label}
                title={o.label}
                onClick={() => setIcon(o.key)}
                className={`flex aspect-square items-center justify-center rounded-xl border transition ${icon === o.key ? 'border-gold bg-gold-pale/60 text-veda-bark ring-2 ring-gold/30' : 'border-line bg-white/70 text-veda-muted hover:border-gold/60 hover:text-veda-bark'}`}
              >
                <CategoryIcon name={o.key} size={19} />
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-line/70 rounded-xl border border-line bg-white/60">
          <label className="flex items-center justify-between gap-4 p-3.5">
            <span>
              <span className="block text-[0.86rem] font-semibold text-veda-bark">Visible on website</span>
              <span className="block text-[0.75rem] text-veda-muted">Off = hidden from the homepage and the Courses filter. Courses keep working.</span>
            </span>
            <Switch checked={isActive} onChange={setIsActive} label="Visible on website" />
          </label>
          <label className="flex items-center justify-between gap-4 p-3.5">
            <span>
              <span className="block text-[0.86rem] font-semibold text-veda-bark">Show on homepage</span>
              <span className="block text-[0.75rem] text-veda-muted">Adds a card in “Explore Our Course Categories”.</span>
            </span>
            <Switch checked={onHome && isActive} onChange={setOnHome} label="Show on homepage" disabled={!isActive} />
          </label>
        </div>
      </form>
    </Modal>
  );
}