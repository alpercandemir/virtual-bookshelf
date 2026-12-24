import { ChevronRight, Star } from 'lucide-react';
import type { BookshelfDto } from '@bookshelf/shared';
import { matchesSpotlight, type ShelfSpotlightMode } from './Book';
import { formatCompartmentLabel } from '../../utils/compartmentCapacity';

export function PhoneBookList({ shelf, filter, onLocate }: {
  shelf: BookshelfDto;
  filter: ShelfSpotlightMode;
  onLocate: (id: string) => void;
}) {
  return (
    <section className="phone-book-list" aria-label="Book list">
      {shelf.compartments.map((comp) => {
        const books = comp.books.filter((b) => matchesSpotlight(b, filter));
        if (!books.length) return null;
        return (
          <div key={comp.id}>
            <h2 className="font-display text-xl">{formatCompartmentLabel(comp)}</h2>
            <ul>
              {books.map(({ id, book, visualOverrides }) => (
                <li key={id}>
                  <button type="button" onClick={() => onLocate(id)}>
                    <span className="flex-1 min-w-0">
                      <span className="block font-display text-xl leading-tight">{book.title}</span>
                      <span className="block text-xs ui-text-secondary">{book.authors.join(', ')}</span>
                    </span>
                    <span className="text-xs ui-text-secondary capitalize">{visualOverrides.readingStatus ?? 'unread'}</span>
                    {visualOverrides.rating && (
                      <span className="flex items-center gap-1">{visualOverrides.rating}<Star size={13} fill="currentColor" /></span>
                    )}
                    <ChevronRight size={16} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
