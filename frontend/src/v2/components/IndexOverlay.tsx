import React, { useEffect, useMemo, useRef, useState } from 'react';
import { locator, placeProse, titleSortKey, type Volume } from '../lib';

interface IndexOverlayProps {
  volumes: Volume[];
  onClose: () => void;
  onOpen: (v: Volume) => void;
  onLocate: (v: Volume) => void;
}

function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLocaleLowerCase('en');
}

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const i = normalize(text).indexOf(normalize(query));
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + query.length)}</mark>
      {text.slice(i + query.length)}
    </>
  );
}

/** Find, presented as the index at the back of a book. */
export function IndexOverlay({ volumes, onClose, onOpen, onLocate }: IndexOverlayProps) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const entries = useMemo(() => {
    const q = normalize(query.trim());
    const sorted = [...volumes].sort((a, b) =>
      titleSortKey(a.sb.book.title).localeCompare(titleSortKey(b.sb.book.title), 'en')
    );
    if (!q) return sorted;
    return sorted.filter((v) =>
      normalize(
        `${v.sb.book.title} ${v.sb.book.authors.join(' ')} ${v.sb.book.isbn ?? ''} ${v.shelf.name}`
      ).includes(q)
    );
  }, [volumes, query]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(entries.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter' && entries[active]) {
      e.preventDefault();
      if (e.shiftKey) onLocate(entries[active]);
      else onOpen(entries[active]);
    }
  };

  let lastLetter = '';

  return (
    <div className="v2-overlay" data-anim="true" role="dialog" aria-modal="true" aria-label="Index">
      <button type="button" className="v2-overlay-close" onClick={onClose}>
        Close the index <span aria-hidden>×</span>
      </button>
      <div className="v2-index">
        <div className="v2-index-head">
          <p className="v2-index-kicker sc">Index of volumes</p>
          <input
            ref={inputRef}
            className="v2-index-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Look up a title or an author…"
            aria-label="Look up a title or an author"
            spellCheck={false}
            autoComplete="off"
          />
          <p className="v2-index-hint">
            {entries.length === volumes.length
              ? `${volumes.length} entries.`
              : `${entries.length} of ${volumes.length} entries.`}{' '}
            <span className="v2-hide-sm">
              Return opens a volume; shift and return shows where it stands. References give shelf and bay.
            </span>
          </p>
        </div>

        <div ref={listRef} role="listbox" aria-label="Entries">
          {entries.length === 0 && (
            <p className="v2-index-none">Nothing under “{query}”. Try a surname, or fewer letters.</p>
          )}
          {entries.map((v, i) => {
            const key = titleSortKey(v.sb.book.title);
            const letter = /^[a-z]/i.test(key) ? key[0].toUpperCase() : '#';
            const heading = letter !== lastLetter ? letter : null;
            lastLetter = letter;
            return (
              <React.Fragment key={v.sb.id}>
                {heading && <h3 className="v2-index-letter">{heading}</h3>}
                <div
                  className="v2-index-entry"
                  data-index={i}
                  data-active={i === active}
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => onOpen(v)}
                  style={{ cursor: 'pointer' }}
                >
                  <span>
                    <span className="v2-index-title">
                      <Highlight text={v.sb.book.title} query={query.trim()} />
                    </span>
                    {v.sb.book.authors.length > 0 && (
                      <span className="v2-index-author">
                        , <Highlight text={v.sb.book.authors.join(', ')} query={query.trim()} />
                      </span>
                    )}
                  </span>
                  <span className="v2-leader" aria-hidden />
                  <button
                    type="button"
                    className="v2-index-loc num"
                    title={`Show on the shelf: ${v.shelf.name}, ${placeProse(v)}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onLocate(v);
                    }}
                  >
                    {locator(v)}
                  </button>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}
