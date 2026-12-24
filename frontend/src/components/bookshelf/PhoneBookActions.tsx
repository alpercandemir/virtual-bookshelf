import { useState } from 'react';
import { ArrowRightLeft, BookOpen, Star, X } from 'lucide-react';
import type { BookshelfDto, BookVisualOverrides, ShelfBookDto } from '@bookshelf/shared';
import { formatCompartmentLabel } from '../../utils/compartmentCapacity';

interface Props {
  book: ShelfBookDto;
  bookshelves: BookshelfDto[];
  location: string;
  onUpdate: (overrides: BookVisualOverrides) => Promise<unknown>;
  onMove: (shelfId: string, compartmentId: string) => Promise<void>;
  onInspect: () => void;
  onDismiss: () => void;
}

export function PhoneBookActions({ book, bookshelves, location, onUpdate, onMove, onInspect, onDismiss }: Props) {
  const [saving, setSaving] = useState(false);
  const rating = book.visualOverrides.rating ?? 0;
  const status = book.visualOverrides.readingStatus ?? 'unread';

  async function save(action: () => Promise<unknown>) {
    setSaving(true);
    try {
      await action();
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="phone-actions ui-surface-panel" aria-label="Selected book" aria-busy={saving}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1" role="status">
          <h2 className="font-display text-2xl leading-tight">{book.book.title}</h2>
          <p className="ui-text-secondary text-sm">{book.book.authors.join(', ')}</p>
          <p className="sr-only">{location}</p>
        </div>
        <button type="button" aria-label="Return book to shelf" onClick={onDismiss}><X size={18} /></button>
      </div>
      <div className="phone-status" role="group" aria-label="Reading status">
        {(['unread', 'reading', 'finished'] as const).map((value) => (
          <button
            type="button"
            key={value}
            disabled={saving}
            aria-pressed={status === value}
            onClick={() => { if (value !== status) void save(() => onUpdate({ readingStatus: value })); }}
          >
            {value[0].toUpperCase() + value.slice(1)}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between flex-wrap">
        <div role="group" aria-label="Personal rating" className="phone-stars">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              type="button"
              key={star}
              disabled={saving}
              aria-label={`Rate ${star} out of 5`}
              aria-pressed={rating === star}
              onClick={() => void save(() => onUpdate({ rating: rating === star ? null : star }))}
            >
              <Star size={23} fill={rating >= star ? 'currentColor' : 'none'} strokeWidth={1.5} />
            </button>
          ))}
        </div>
        <label className="phone-move">
          <ArrowRightLeft size={16} /> Move
          <select
            aria-label="Move book to compartment"
            value={book.compartmentId}
            disabled={saving}
            onChange={(event) => {
              const id = event.currentTarget.value;
              const shelf = bookshelves.find((s) => s.compartments.some((c) => c.id === id));
              if (shelf && id !== book.compartmentId) void save(() => onMove(shelf.id, id));
            }}
          >
            {bookshelves.map((shelf) => (
              <optgroup key={shelf.id} label={shelf.name}>
                {shelf.compartments.map((comp) => (
                  <option key={comp.id} value={comp.id}>{formatCompartmentLabel(comp)}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      </div>
      <button type="button" onClick={onInspect} disabled={saving} className="phone-inspect">
        <BookOpen size={17} /> Open details
      </button>
    </section>
  );
}
