import { useState } from 'react';
import ConfirmDialog from '@/components/students/ConfirmDialog';
import { inputClass } from '@/components/common/ui';
import type { AdminCategory } from '@/types/categories';

interface Props {
  category: AdminCategory | null;
  others: AdminCategory[];
  onClose: () => void;
  onConfirm: (category: AdminCategory, moveTo?: string) => Promise<void>;
}

export default function DeleteCategoryDialog({ category, others, onClose, onConfirm }: Props) {
  if (!category) return null;
  return <Body key={category.slug} category={category} others={others.filter((o) => o.slug !== category.slug)} onClose={onClose} onConfirm={onConfirm} />;
}

function Body({ category, others, onClose, onConfirm }: Omit<Props, 'category'> & { category: AdminCategory }) {
  const used = category.courseCount;
  const [moveTo, setMoveTo] = useState('');
  const blocked = used > 0 && others.length === 0;

  return (
    <ConfirmDialog
      open
      danger
      title="Delete category?"
      confirmLabel={used > 0 ? 'Move courses & delete' : 'Delete category'}
      onClose={onClose}
      onConfirm={async () => {
        if (blocked) throw new Error('Create another category first, so the courses have a place to go.');
        if (used > 0 && !moveTo) throw new Error('Choose where the courses should move.');
        await onConfirm(category, used > 0 ? moveTo : undefined);
      }}
    >
      <p>
        <strong className="text-veda-bark">{category.name}</strong> will be removed from the website. This cannot be undone.
      </p>
      {used > 0 ? (
        <div className="rounded-xl border border-gold/40 bg-gold-pale/40 p-3">
          <p className="text-[0.84rem]">
            <strong>{used}</strong> course{used === 1 ? ' is' : 's are'} in this category. Courses are never deleted: pick the category they should move to.
          </p>
          <label className="mt-2 block">
            <span className="sr-only">Move courses to</span>
            <select value={moveTo} onChange={(e) => setMoveTo(e.target.value)} className={`${inputClass} cursor-pointer`} aria-label="Move courses to">
              <option value="">Choose a category…</option>
              {others.map((o) => (
                <option key={o.slug} value={o.slug}>
                  {o.name}
                  {o.isActive ? '' : ' (hidden)'}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : (
        <p className="text-veda-muted">No courses use this category.</p>
      )}
    </ConfirmDialog>
  );
}