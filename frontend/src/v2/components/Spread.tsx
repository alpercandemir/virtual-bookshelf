import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  PX_PER_MM,
  formatIsbn,
  formatLabel,
  listProse,
  notesOf,
  placeProse,
  ratingOf,
  roman,
  statusOf,
  yearOf,
  type Volume,
} from '../lib';
import { Leaves } from './Leaves';
import { TypeCover } from './TypeCover';

interface SpreadProps {
  volume: Volume;
  siblings: Volume[];
  shelfCount: number;
  vt: boolean;
  onClose: () => void;
  onTurn: (v: Volume) => void;
}

/** The tallest book we expect; everything is drawn at one scale so sizes compare. */
const REFERENCE_HEIGHT_MM = 310;
const REFERENCE_WIDTH_MM = 230;

function sizePhrase(ratio: number): string {
  if (ratio < 0.3) return 'under a third of its actual size';
  if (ratio < 0.42) return 'about a third of its actual size';
  if (ratio < 0.56) return 'about half its actual size';
  if (ratio < 0.71) return 'about two-thirds of its actual size';
  if (ratio < 0.86) return 'about three-quarters of its actual size';
  return 'close to its actual size';
}

function cleanDescription(text: string | null | undefined): string {
  if (!text) return '';
  const plain = text
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
  if (plain.length <= 760) return plain;
  const cut = plain.slice(0, 760);
  return `${cut.slice(0, cut.lastIndexOf(' '))} …`;
}

export function Spread({ volume, siblings, shelfCount, vt, onClose, onTurn }: SpreadProps) {
  const leftRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1.6);
  const [coverFailed, setCoverFailed] = useState(false);

  useLayoutEffect(() => {
    setCoverFailed(false);
  }, [volume.sb.id]);

  useLayoutEffect(() => {
    const el = leftRef.current;
    if (!el) return;
    const measure = () => {
      const narrow = window.innerWidth <= 900;
      const availH = narrow ? Math.min(window.innerHeight * 0.52, 460) : el.clientHeight - 210;
      const availW = el.clientWidth - (narrow ? 56 : 120);
      setScale(Math.max(0.6, Math.min(availH / REFERENCE_HEIGHT_MM, availW / REFERENCE_WIDTH_MM)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const book = volume.sb.book;
  const d = book.physicalDimensions;
  const idx = siblings.findIndex((v) => v.sb.id === volume.sb.id);
  const prev = idx > 0 ? siblings[idx - 1] : null;
  const next = idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : null;
  const coverW = Math.round(d.widthMm * scale);
  const coverH = Math.round(d.heightMm * scale);
  const year = yearOf(book.publicationDate);
  const status = statusOf(volume.sb);
  const rating = ratingOf(volume.sb);
  const notes = notesOf(volume.sb);
  const description = cleanDescription(book.metadata.description);
  const categories = (book.metadata.categories ?? []).filter(Boolean).slice(0, 4);
  const isbn = formatIsbn(book.isbn);
  const estimated = d.source === 'estimated';

  const facts: Array<[string, React.ReactNode]> = [];
  if (book.publisher) facts.push(['Publisher', book.publisher]);
  if (year) facts.push(['Published', <span className="num">{year}</span>]);
  if (book.pageCount) facts.push(['Pages', <span className="num">{book.pageCount}</span>]);
  if (isbn) facts.push(['ISBN', <span className="num">{isbn}</span>]);
  facts.push(['Format', formatLabel(d.format)]);
  facts.push([
    'Size',
    <>
      <span className="num">
        {d.heightMm} × {d.widthMm} × {d.thicknessMm}
      </span>{' '}
      mm{estimated && <small> est.</small>}
    </>,
  ]);
  facts.push(['Shelved', placeProse(volume)]);

  return (
    <div className="v2-desk" role="dialog" aria-modal="true" aria-label={book.title}>
      <button type="button" className="v2-overlay-close" onClick={onClose}>
        Return to the shelf <span aria-hidden>×</span>
      </button>

      <article className="v2-spread">
        <div className="v2-leaf-page is-left" ref={leftRef}>
          <span className="v2-page-rh sc">
            {volume.shelf.name} · Shelf {roman(volume.shelfIndex + 1)} of {roman(shelfCount)}
          </span>

          <figure className="v2-figure">
            <div
              className="v2-figure-cover"
              style={{
                width: coverW,
                height: coverH,
                viewTransitionName: vt ? 'v2-book' : undefined,
              }}
            >
              <TypeCover v={volume} size={coverW} />
              {volume.cover && !coverFailed && (
                <img
                  key={volume.cover}
                  src={volume.cover}
                  alt={`Cover of ${book.title}`}
                  className="v2-fade-img"
                  onLoad={(e) => e.currentTarget.classList.add('is-loaded')}
                  onError={() => setCoverFailed(true)}
                />
              )}
            </div>
            <figcaption className="v2-figcaption">
              <b>Fig. {volume.accession}.</b> <em>{book.title}</em>
              {book.publisher ? `, ${book.publisher}` : ''}
              {year ? `, ${year}` : ''}. Drawn at {sizePhrase(scale / PX_PER_MM)}
              {estimated ? ', from estimated measurements' : ''}.
            </figcaption>
          </figure>

          <div className="v2-folio">
            <span className="num">{volume.accession * 2}</span>
            {prev && (
              <button type="button" className="v2-turn" onClick={() => onTurn(prev)}>
                ‹ {prev.sb.book.title}
              </button>
            )}
          </div>
        </div>

        <div className="v2-leaf-page is-right">
          <p className="v2-accession sc">
            No. {volume.accession} of {siblings.length}
          </p>
          <h2 className="v2-book-title">{book.title}</h2>
          {book.metadata.subtitle && <p className="v2-book-sub">{book.metadata.subtitle}</p>}
          <p className="v2-book-by">
            <em>by</em> <span className="sc">{listProse(book.authors) || 'an unknown hand'}</span>
          </p>

          <div className="v2-spread-body" data-margin={notes ? 'true' : 'false'}>
            <div>
              <dl className="v2-facts">
                {facts.map(([k, val]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <span className="v2-leader" aria-hidden />
                    <dd>{val}</dd>
                  </div>
                ))}
              </dl>

              <p className="v2-reading">
                {status === 'finished' && (
                  <>
                    Read{rating ? ', and rated ' : '.'}
                    {rating > 0 && <Leaves value={rating} />}
                  </>
                )}
                {status === 'reading' && (
                  <span className="rubric">
                    <em style={{ color: 'inherit' }}>Currently being read.</em>
                  </span>
                )}
                {status === 'unread' && (
                  <>
                    <em>Not yet opened.</em>
                    {rating > 0 && (
                      <>
                        {' '}
                        Rated <Leaves value={rating} />
                      </>
                    )}
                  </>
                )}
              </p>

              {description && <p className="v2-lede">{description}</p>}

              {categories.length > 0 && <p className="v2-filed">Filed under {listProse(categories)}.</p>}

              <p className="v2-classic-note">
                This edition is for reading only. To move this volume, rebind it or write in its margins, open the{' '}
                <a href="/">classic edition</a>.
              </p>
            </div>

            {notes && (
              <aside className="v2-marginalia" aria-label="Your notes">
                <span className="v2-marginalia-mark sc">† Marginalia</span>
                {notes}
              </aside>
            )}
          </div>

          <div className="v2-folio">
            <span className="num">{volume.accession * 2 + 1}</span>
            {next && (
              <button type="button" className="v2-turn" onClick={() => onTurn(next)}>
                {next.sb.book.title} ›
              </button>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
