import {
  resolveSpineAppearance,
  type BookshelfDto,
  type ResolvedSpineAppearance,
  type ShelfBookDto,
  type ShelfCompartmentDto,
} from '@bookshelf/shared';
import { getProxiedCoverUrl } from '../api/client';
import { parseAuthorNameForLastNameSort } from '../utils/shelfSorting';

/** CSS pixels per real-world millimetre (CSS defines 1in = 96px). */
export const PX_PER_MM = 96 / 25.4;

/* ------------------------------------------------------------------ */
/* Numbers, the way a typesetter would write them                      */
/* ------------------------------------------------------------------ */

export function roman(n: number): string {
  if (n <= 0) return '';
  const table: Array<[number, string]> = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let out = '';
  let rest = n;
  for (const [value, glyph] of table) {
    while (rest >= value) {
      out += glyph;
      rest -= value;
    }
  }
  return out;
}

const ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
  'seventeen', 'eighteen', 'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** Spells out whole numbers below one thousand; larger ones keep their digits. */
export function words(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  const v = Math.round(n);
  if (v < 0 || v >= 1000) return v.toLocaleString('en-GB');
  if (v < 20) return ONES[v];
  if (v < 100) {
    const t = TENS[Math.floor(v / 10)];
    return v % 10 ? `${t}-${ONES[v % 10]}` : t;
  }
  const h = `${ONES[Math.floor(v / 100)]} hundred`;
  return v % 100 ? `${h} and ${words(v % 100)}` : h;
}

export function capitalize(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

const ORDINAL_WORDS = [
  '', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth',
  'ninth', 'tenth', 'eleventh', 'twelfth',
];

export function ordinal(n: number): string {
  if (n > 0 && n < ORDINAL_WORDS.length) return ORDINAL_WORDS[n];
  const mod100 = n % 100;
  const suffix =
    mod100 >= 11 && mod100 <= 13
      ? 'th'
      : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th';
  return `${n}${suffix}`;
}

/** Joins a list as prose: "a, b and c". */
export function listProse(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/* ------------------------------------------------------------------ */
/* Volumes: shelf books with everything the v2 views need precomputed  */
/* ------------------------------------------------------------------ */

export interface Volume {
  sb: ShelfBookDto;
  shelf: BookshelfDto;
  shelfIndex: number;
  compartment: ShelfCompartmentDto;
  compartmentIndex: number;
  /** 0-based position from the left inside its compartment */
  position: number;
  /** 1-based running number within its shelf, in shelf order */
  accession: number;
  appearance: ResolvedSpineAppearance;
  cover: string | null;
}

export function orderedCompartments(shelf: BookshelfDto): ShelfCompartmentDto[] {
  return [...shelf.compartments].sort((a, b) => a.row - b.row || a.column - b.column);
}

export function compartmentRows(shelf: BookshelfDto): ShelfCompartmentDto[][] {
  const rows = new Map<number, ShelfCompartmentDto[]>();
  for (const c of orderedCompartments(shelf)) {
    const row = rows.get(c.row) ?? [];
    row.push(c);
    rows.set(c.row, row);
  }
  return [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([, cs]) => cs);
}

export function volumesOf(shelf: BookshelfDto, shelfIndex: number): Volume[] {
  const out: Volume[] = [];
  orderedCompartments(shelf).forEach((compartment, compartmentIndex) => {
    [...compartment.books]
      .sort((a, b) => a.position - b.position)
      .forEach((sb, position) => {
        const book = sb.book;
        out.push({
          sb,
          shelf,
          shelfIndex,
          compartment,
          compartmentIndex,
          position,
          accession: out.length + 1,
          appearance: resolveSpineAppearance({
            id: book.id,
            title: book.title,
            authors: book.authors,
            format: book.physicalDimensions.format,
            categories: book.metadata.categories,
            palette: book.metadata.palette ?? null,
            metadataBindingStyle: book.metadata.bindingStyle ?? null,
            overrides: sb.visualOverrides,
          }),
          cover: getProxiedCoverUrl(sb.visualOverrides.customCoverUrl || book.coverUrl),
        });
      });
  });
  return out;
}

export function compartmentName(c: ShelfCompartmentDto, index: number): string {
  const label = c.settings?.label?.trim();
  return label || `Section ${index + 1}`;
}

/** "Main Gallery, fourth from the left" */
export function placeProse(v: Volume): string {
  const name = compartmentName(v.compartment, v.compartmentIndex);
  const count = v.compartment.books.length;
  const where =
    count === 1
      ? 'standing alone'
      : v.position === 0
        ? 'first from the left'
        : v.position === count - 1
          ? 'last on the right'
          : `${ordinal(v.position + 1)} from the left`;
  return `${name}, ${where}`;
}

/** Compact index locator, like a page reference: "II·3" */
export function locator(v: Volume): string {
  return `${roman(v.shelfIndex + 1)}·${v.compartmentIndex + 1}`;
}

/* ------------------------------------------------------------------ */
/* Book facts                                                          */
/* ------------------------------------------------------------------ */

export function surnameOf(author: string | undefined): string {
  if (!author) return '';
  return parseAuthorNameForLastNameSort(author).lastName || author;
}

export function titleSortKey(title: string): string {
  return title
    .trim()
    .replace(/^(the|a|an)\s+/i, '')
    .toLocaleLowerCase('en');
}

export function yearOf(date: string | null): string | null {
  if (!date) return null;
  const m = date.match(/\d{4}/);
  return m ? m[0] : null;
}

export function formatLabel(format: string): string {
  const map: Record<string, string> = {
    hardcover: 'Hardcover',
    'trade-paperback': 'Trade paperback',
    'mass-market': 'Mass-market paperback',
    quarto: 'Quarto',
    pocket: 'Pocket edition',
  };
  return map[format] ?? capitalize(format.replace(/-/g, ' '));
}

export function formatIsbn(isbn: string | null): string | null {
  if (!isbn) return null;
  const d = isbn.replace(/[^0-9X]/gi, '');
  if (d.length === 13) return `${d.slice(0, 3)}-${d.slice(3, 4)}-${d.slice(4, 8)}-${d.slice(8, 12)}-${d.slice(12)}`;
  return d;
}

export type ReadingState = 'unread' | 'reading' | 'finished';

export function statusOf(sb: ShelfBookDto): ReadingState {
  return sb.visualOverrides.readingStatus ?? 'unread';
}

export function ratingOf(sb: ShelfBookDto): number {
  return sb.visualOverrides.rating ?? 0;
}

export function notesOf(sb: ShelfBookDto): string {
  return sb.visualOverrides.notes?.trim() ?? '';
}

/* ------------------------------------------------------------------ */
/* The lens: which volumes get marked in red                           */
/* ------------------------------------------------------------------ */

export type Lens = 'all' | 'reading' | 'finished' | 'loved' | 'annotated' | 'unopened';

export function matchesLens(sb: ShelfBookDto, lens: Lens): boolean {
  switch (lens) {
    case 'all':
      return true;
    case 'reading':
      return statusOf(sb) === 'reading';
    case 'finished':
      return statusOf(sb) === 'finished';
    case 'loved':
      return ratingOf(sb) >= 4;
    case 'annotated':
      return notesOf(sb).length > 0;
    case 'unopened':
      return statusOf(sb) === 'unread';
  }
}

export interface ShelfStats {
  count: number;
  pages: number;
  thicknessMm: number;
  reading: number;
  finished: number;
  loved: number;
  annotated: number;
  unopened: number;
  authors: number;
}

export function statsOf(volumes: Volume[]): ShelfStats {
  const authors = new Set<string>();
  const s: ShelfStats = {
    count: volumes.length,
    pages: 0,
    thicknessMm: 0,
    reading: 0,
    finished: 0,
    loved: 0,
    annotated: 0,
    unopened: 0,
    authors: 0,
  };
  for (const v of volumes) {
    s.pages += v.sb.book.pageCount ?? 0;
    s.thicknessMm += v.sb.book.physicalDimensions.thicknessMm;
    if (matchesLens(v.sb, 'reading')) s.reading += 1;
    if (matchesLens(v.sb, 'finished')) s.finished += 1;
    if (matchesLens(v.sb, 'loved')) s.loved += 1;
    if (matchesLens(v.sb, 'annotated')) s.annotated += 1;
    if (matchesLens(v.sb, 'unopened')) s.unopened += 1;
    v.sb.book.authors.forEach((a) => authors.add(a.trim().toLowerCase()));
  }
  s.authors = authors.size;
  return s;
}

export function metres(mm: number): string {
  const m = mm / 1000;
  if (m < 1) return `${Math.round(mm / 10)} centimetres`;
  return `${m.toFixed(2)} metres`;
}

/** "Fifty-two volumes" / "One volume" / "No volumes" */
export function volumesProse(n: number, capital = true): string {
  const text = n === 0 ? 'no volumes' : n === 1 ? 'one volume' : `${words(n)} volumes`;
  return capital ? capitalize(text) : text;
}
