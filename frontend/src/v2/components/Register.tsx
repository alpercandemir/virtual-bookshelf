import React, { memo, useMemo, useState } from 'react';
import {
  compartmentName,
  matchesLens,
  ratingOf,
  statusOf,
  surnameOf,
  titleSortKey,
  yearOf,
  type Lens,
  type Volume,
} from '../lib';
import { Leaves } from './Leaves';

type SortKey = 'shelf' | 'title' | 'author' | 'year' | 'pages';
type CSSVars = React.CSSProperties & Record<`--${string}`, string | number>;

interface RegisterProps {
  volumes: Volume[];
  lens: Lens;
  hoverId: string | null;
  onHover: (id: string | null) => void;
  onOpen: (v: Volume) => void;
}

function compare(a: Volume, b: Volume, key: SortKey): number {
  switch (key) {
    case 'shelf':
      return a.accession - b.accession;
    case 'title':
      return titleSortKey(a.sb.book.title).localeCompare(titleSortKey(b.sb.book.title), 'en');
    case 'author':
      return (
        surnameOf(a.sb.book.authors[0]).localeCompare(surnameOf(b.sb.book.authors[0]), 'en') ||
        titleSortKey(a.sb.book.title).localeCompare(titleSortKey(b.sb.book.title), 'en')
      );
    case 'year':
      return Number(yearOf(a.sb.book.publicationDate) ?? 9999) - Number(yearOf(b.sb.book.publicationDate) ?? 9999);
    case 'pages':
      return (a.sb.book.pageCount ?? 0) - (b.sb.book.pageCount ?? 0);
  }
}

/** The accession register: every volume on this shelf as a typeset ledger. */
export const Register = memo(function Register({ volumes, lens, hoverId, onHover, onOpen }: RegisterProps) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'shelf', dir: 1 });

  const rows = useMemo(
    () => [...volumes].sort((a, b) => compare(a, b, sort.key) * sort.dir),
    [volumes, sort]
  );

  const header = (key: SortKey, label: string, className?: string) => (
    <th className={className} scope="col">
      <button
        type="button"
        data-active={sort.key === key}
        data-dir={sort.dir === 1 ? '↓' : '↑'}
        onClick={() =>
          setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }))
        }
      >
        {label}
      </button>
    </th>
  );

  return (
    <table className="v2-register">
      <thead>
        <tr>
          {header('shelf', 'No.')}
          {header('title', 'Title')}
          {header('author', 'Author', 'v2-col-author')}
          {header('year', 'Year', 'v2-col-year')}
          {header('pages', 'Pages', 'v2-col-pages')}
          <th scope="col" className="v2-col-place">
            <span className="sc">Bay</span>
          </th>
          <th scope="col">
            <span className="sc">Reading</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((v) => {
          const status = statusOf(v.sb);
          const rating = ratingOf(v.sb);
          const faded = lens !== 'all' && !matchesLens(v.sb, lens);
          const swatch: CSSVars = { '--c': v.appearance.primaryColor };
          return (
            <tr
              key={v.sb.id}
              className={`v2-reg-row${hoverId === v.sb.id ? ' is-hover' : ''}${faded ? ' is-faded' : ''}`}
              onMouseEnter={() => onHover(v.sb.id)}
              onMouseLeave={() => onHover(null)}
              onClick={() => onOpen(v)}
            >
              <td className="v2-reg-no">{String(v.accession).padStart(2, '0')}</td>
              <td className="v2-reg-title">
                <span className="v2-reg-swatch" style={swatch} aria-hidden />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpen(v);
                  }}
                  style={{ padding: 0, border: 0, background: 'none', fontStyle: 'italic', textAlign: 'left' }}
                >
                  {v.sb.book.title}
                </button>
                <small>{v.sb.book.authors.join(', ')}</small>
              </td>
              <td className="v2-reg-author">{v.sb.book.authors.join(', ') || '—'}</td>
              <td className="v2-reg-year">{yearOf(v.sb.book.publicationDate) ?? '—'}</td>
              <td className="v2-reg-pages">{v.sb.book.pageCount ?? '—'}</td>
              <td className="v2-reg-place">{compartmentName(v.compartment, v.compartmentIndex)}</td>
              <td className="v2-reg-status" data-state={status}>
                {status === 'reading' && 'in progress'}
                {status === 'finished' && (rating ? <Leaves value={rating} /> : 'read')}
                {status === 'unread' && (rating ? <Leaves value={rating} /> : '—')}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
});
