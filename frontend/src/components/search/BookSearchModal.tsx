import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  BookPlus,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  Loader2,
  Plus,
  Search,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import {
  resolveSpineAppearance,
  type BookFormat,
  type BookshelfDto,
  type SearchBookResult,
  type SearchEditionSummary,
  type SearchResponse,
  type ShelfScanStatusResponse,
} from '@bookshelf/shared';
import { api, ApiError, getProxiedCoverUrl } from '../../api/client';
import {
  formatCompartmentLabel,
  getCompartmentCapacityStatus,
} from '../../utils/compartmentCapacity';
import { extractCoverPaletteFromUrl } from '../../utils/extractCoverPalette';
import { ProceduralCover } from '../bookshelf/ProceduralCover';
import { getOwnership, indexOwnedBooks } from '../../utils/ownedBooks';
import { useBackToClose } from '../../utils/useBackToClose';
import { ShelfPhotoScanner } from './ShelfPhotoScanner';

interface BookSearchModalProps {
  open: boolean;
  onClose: () => void;
  bookshelf: BookshelfDto;
  allBookshelves?: BookshelfDto[];
  phone?: boolean;
  scanner?: ShelfScanStatusResponse | null;
  initialCompartmentId?: string | null;
  initialTab?: 'search' | 'scan' | 'manual';
  onAddBook: (
    payload: Parameters<typeof api.addBook>[0],
    options?: { silent?: boolean }
  ) => Promise<unknown>;
  onOpenCustomizer?: () => void;
  onToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
}

const SEARCH_MODES: Array<{ value: 'all' | 'title' | 'author' | 'isbn'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'title', label: 'Title' },
  { value: 'author', label: 'Author' },
  { value: 'isbn', label: 'ISBN' },
];

function ResultCard({
  item,
  adding,
  ownedKeys,
  justShelved,
  compartmentFull,
  onSelectAdd,
}: {
  item: SearchBookResult;
  adding: boolean;
  ownedKeys: Set<string>;
  justShelved: boolean;
  compartmentFull: boolean;
  onSelectAdd: (item: SearchBookResult, edition?: SearchEditionSummary) => void;
}) {
  const [selectedEditionIdx, setSelectedEditionIdx] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const activeEdition = item.editions?.[selectedEditionIdx];
  const displayCoverUrl = activeEdition?.coverUrl ?? item.coverUrl;
  // Use fast medium-sized Open Library cover for small 68x102 search previews
  const previewCoverUrl = displayCoverUrl
    ? displayCoverUrl.replace(/-L\.jpg/i, '-M.jpg')
    : null;
  const proxiedCover = getProxiedCoverUrl(previewCoverUrl);
  const displayPublisher = activeEdition?.publisher ?? item.publisher;
  const displayDate = activeEdition?.publicationDate ?? item.publicationDate;
  const displayIsbn = activeEdition ? activeEdition.isbn : item.isbn;
  const ownership = getOwnership(
    ownedKeys, item.title, activeEdition ? { ...activeEdition, title: item.title } : item
  );
  const displayPages = activeEdition?.pageCount ?? item.pageCount;

  const fallbackAppearance = resolveSpineAppearance({
    id: item.id,
    title: item.title,
    authors: item.authors,
    format: item.physicalDimensions.format,
    categories: item.categories,
  });

  useEffect(() => {
    setImgLoaded(false);
    setImgFailed(false);
  }, [proxiedCover]);

  return (
    <div
      data-testid={`search-result-${item.providerBookId}`}
      className="flex gap-3.5 rounded-xl border ui-surface-card hover:border-[#cfa458]/55 p-3.5 transition"
    >
      {/* Book Cover Thumbnail */}
      <div className="relative w-[56px] h-[84px] sm:w-[68px] sm:h-[102px] shrink-0 rounded overflow-hidden shadow-[0_6px_14px_rgba(0,0,0,0.45)] bg-[#231912]">
        <div className="relative z-0 w-full h-full isolate">
          <ProceduralCover
            title={item.title}
            authors={item.authors}
            publisher={displayPublisher}
            publicationDate={displayDate}
            appearance={fallbackAppearance}
            compact
          />
        </div>
        {proxiedCover && !imgFailed && (
          <img
            src={proxiedCover}
            alt={`Cover of ${item.title}`}
            loading="lazy"
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgFailed(true)}
            className={`absolute inset-0 z-30 w-full h-full object-cover transition-opacity duration-300 ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
      </div>

      {/* Metadata & Edition Selection */}
      <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold ui-text-primary leading-snug line-clamp-2">
            {item.title}
          </h3>
          <p className="text-xs text-[#c89d54] mt-0.5 truncate font-medium">
            {item.authors.length > 0 ? item.authors.join(', ') : 'Unknown author'}
          </p>
          <p className="text-[11px] ui-text-muted mt-1 line-clamp-2">
            {[
              displayDate?.slice(0, 4),
              displayPublisher,
              displayPages ? `${displayPages} pp.` : null,
              displayIsbn ? `ISBN ${displayIsbn}` : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>

        <div className="space-y-2">
          {item.editions && item.editions.length > 1 && (
            <label className="flex items-center gap-1.5 text-[11px] ui-text-secondary min-w-0">
              <Layers className="w-3 h-3 text-[#c89d54] shrink-0" />
              <select
                aria-label={`Choose edition for ${item.title}`}
                value={selectedEditionIdx}
                onChange={(e) => setSelectedEditionIdx(Number(e.target.value))}
                className="flex-1 min-w-0 h-10 sm:h-7 rounded ui-surface-input border px-2 text-base sm:text-[11px] truncate"
              >
                {item.editions.map((ed, idx) => (
                  <option key={`${ed.providerBookId}-${idx}`} value={idx}>
                    {(ed.publisher || `Edition ${idx + 1}`).slice(0, 24)}
                    {ed.publicationDate ? ` (${ed.publicationDate.slice(0, 4)})` : ''}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[10px] uppercase tracking-wider ui-text-muted truncate">
                {item.provider === 'google_books' ? 'Google Books' : 'Open Library'}
              </span>
              {ownership && !justShelved && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 px-1.5 py-0.2 text-[9px] font-medium text-amber-500 shrink-0">
                  {ownership === 'owned' ? 'Owned edition' : 'Possible match'}
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={adding || (compartmentFull && !justShelved)}
              title={
                compartmentFull && !justShelved
                  ? 'Selected shelf compartment is full. Choose another compartment above.'
                  : undefined
              }
              onClick={() => onSelectAdd(item, activeEdition)}
              className={`inline-flex items-center gap-1.5 rounded-lg font-semibold text-xs px-3 py-1.5 shadow transition whitespace-nowrap shrink-0 disabled:opacity-60 ${
                justShelved
                  ? 'bg-emerald-700 hover:bg-emerald-600 text-emerald-50 border border-emerald-400/40 cursor-pointer'
                  : compartmentFull
                    ? 'ui-alert-danger border cursor-not-allowed'
                    : 'bg-gradient-to-b from-[#cfa458] to-[#a77a32] hover:from-[#dbb268] hover:to-[#b5873c] text-[#1b1208] cursor-pointer'
              }`}
            >
              {adding ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : justShelved ? (
                <Check className="w-3.5 h-3.5" />
              ) : compartmentFull ? (
                <AlertTriangle className="w-3.5 h-3.5 ui-alert-danger-icon" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              {justShelved ? 'Shelved' : compartmentFull ? 'Shelf Full' : 'Shelve Book'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BookSearchModal({
  open,
  onClose,
  bookshelf,
  allBookshelves,
  initialCompartmentId,
  phone = false,
  scanner,
  initialTab = 'search',
  onAddBook,
  onOpenCustomizer,
  onToast,
}: BookSearchModalProps) {
  const [activeTab, setActiveTab] = useState<'search' | 'scan' | 'manual'>(initialTab);

  const [extraFields, setExtraFields] = useState(false);
  const showScan = !phone || scanner?.enabled || activeTab === 'scan';

  // Search state
  const [query, setQuery] = useState('');
  const [searchType, setSearchType] = useState<'all' | 'title' | 'author' | 'isbn'>('all');
  const [targetCompartmentId, setTargetCompartmentId] = useState<string>('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [shelvedIds, setShelvedIds] = useState<Set<string>>(() => new Set());
  const [error, setError] = useState<string | null>(null);
  const [shelfFullError, setShelfFullError] = useState<string | null>(null);
  const [response, setResponse] = useState<SearchResponse | null>(null);

  // Manual entry state
  const [manualTitle, setManualTitle] = useState('');
  const [authorsText, setAuthorsText] = useState('');
  const [isbn, setIsbn] = useState('');
  const [publisher, setPublisher] = useState('');
  const [publicationDate, setPublicationDate] = useState('');
  const [pageCount, setPageCount] = useState('320');
  const [format, setFormat] = useState<BookFormat>('hardcover');
  const [description, setDescription] = useState('');
  const [spineColor, setSpineColor] = useState('#5A1F24');
  const [useCustomColor, setUseCustomColor] = useState(false);
  const [uploadedCoverUrl, setUploadedCoverUrl] = useState<string | null>(null);
  const [manualSubmitting, setManualSubmitting] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);

  const ownedKeys = useMemo(
    () => indexOwnedBooks(allBookshelves?.length ? allBookshelves : [bookshelf]),
    [allBookshelves, bookshelf]
  );

  const compartmentStatuses = useMemo(() => {
    const map = new Map(
      bookshelf.compartments.map((c) => [c.id, getCompartmentCapacityStatus(c)])
    );
    return map;
  }, [bookshelf.compartments]);

  const defaultCompartmentId = useMemo(() => {
    const withComfortableRoom = bookshelf.compartments.find((c) => {
      const st = compartmentStatuses.get(c.id);
      return st && !st.isFull && !st.isNearlyFull;
    });
    if (withComfortableRoom) return withComfortableRoom.id;
    const withAnyRoom = bookshelf.compartments.find((c) => {
      const st = compartmentStatuses.get(c.id);
      return st && !st.isFull;
    });
    return withAnyRoom?.id ?? bookshelf.compartments[0]?.id ?? '';
  }, [bookshelf.compartments, compartmentStatuses]);

  const selectedCompartment = useMemo(
    () =>
      bookshelf.compartments.find((c) => c.id === targetCompartmentId) ??
      bookshelf.compartments[0],
    [bookshelf.compartments, targetCompartmentId]
  );
  const selectedStatus = selectedCompartment
    ? compartmentStatuses.get(selectedCompartment.id)
    : undefined;

  const nextAvailableCompartment = useMemo(() => {
    return (
      bookshelf.compartments.find((c) => {
        if (c.id === selectedCompartment?.id) return false;
        const st = compartmentStatuses.get(c.id);
        return st && !st.isFull && !st.isNearlyFull;
      }) ??
      bookshelf.compartments.find((c) => {
        if (c.id === selectedCompartment?.id) return false;
        const st = compartmentStatuses.get(c.id);
        return st && !st.isFull;
      }) ??
      null
    );
  }, [bookshelf.compartments, compartmentStatuses, selectedCompartment?.id]);

  const allCompartmentsFull = useMemo(
    () =>
      bookshelf.compartments.length > 0 &&
      bookshelf.compartments.every((c) => compartmentStatuses.get(c.id)?.isFull),
    [bookshelf.compartments, compartmentStatuses]
  );

  const [scanSaving, setScanSaving] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const manualTitleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open || !window.matchMedia?.('(pointer: fine)')?.matches) return;
    if (activeTab === 'search') {
      searchInputRef.current?.focus();
    } else if (activeTab === 'manual') {
      manualTitleInputRef.current?.focus();
    }
  }, [open, activeTab]);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setExtraFields(false);
      setShelvedIds(new Set());
      setTargetCompartmentId(initialCompartmentId || defaultCompartmentId);
      setShelfFullError(null);
      setManualTitle('');
      setAuthorsText('');
      setIsbn('');
      setPublisher('');
      setPublicationDate('');
      setPageCount('320');
      setFormat('hardcover');
      setDescription('');
      setUseCustomColor(false);
      setUploadedCoverUrl(null);
      setManualError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTab, initialCompartmentId, bookshelf.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !scanSaving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, scanSaving]);

  useBackToClose(open, () => {
    if (!scanSaving) onClose();
  });

  if (!open) return null;

  const switchToManual = (prefill?: string) => {
    const candidate = (prefill ?? query).trim();
    if (candidate && !manualTitle.trim()) {
      if (/^[0-9-]{9,17}[0-9Xx]?$/.test(candidate)) {
        setIsbn(candidate);
        setExtraFields(true);
      } else {
        setManualTitle(candidate);
      }
    }
    setActiveTab('manual');
  };

  const runSearch = async (nextPage = 1) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    setPage(nextPage);
    try {
      const res = await api.searchBooks({
        q: trimmed,
        type: searchType,
        page: nextPage,
        limit: 10,
      });
      setResponse(res);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Search failed. Please try again or switch to Manual Entry.'
      );
      setResponse(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(1);
  };

  const handleAddResult = async (
    item: SearchBookResult,
    edition?: SearchEditionSummary
  ) => {
    setAddingId(item.id);
    try {
      const coverUrl = edition?.coverUrl ?? item.coverUrl;
      let visualOverrides = undefined;

      const proxied = getProxiedCoverUrl(coverUrl);
      if (proxied) {
        const extracted = await extractCoverPaletteFromUrl(proxied);
        if (extracted) {
          visualOverrides = {
            spineColor: extracted.primary,
            secondaryColor: extracted.secondary,
            accentColor: extracted.accent,
            textColor: extracted.textColor,
          };
        }
      }

      await onAddBook({
        compartmentId: targetCompartmentId || undefined,
        book: {
          provider: edition?.provider ?? item.provider,
          providerBookId: edition?.providerBookId ?? item.providerBookId,
          isbn: edition ? edition.isbn : item.isbn,
          title: item.title,
          subtitle: item.subtitle,
          authors: item.authors,
          publisher: edition?.publisher ?? item.publisher,
          publicationDate: edition?.publicationDate ?? item.publicationDate,
          pageCount: edition?.pageCount ?? item.pageCount,
          coverUrl,
          description: item.description,
          categories: item.categories,
          language: item.language,
          format: item.physicalDimensions.format,
          ...(item.physicalDimensions.source === 'verified'
            ? {
                heightMm: item.physicalDimensions.heightMm,
                widthMm: item.physicalDimensions.widthMm,
                thicknessMm: item.physicalDimensions.thicknessMm,
                dimensionSource: 'verified' as const,
              }
            : {}),
        },
        visualOverrides,
      });
      setShelvedIds((prev) => new Set(prev).add(item.id));
      if (phone) onClose();
      setShelfFullError(null);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'SHELF_FULL') {
        setShelfFullError(err.message);
      }
      onToast(
        err instanceof ApiError ? err.message : 'Unable to add book to shelf.',
        'error'
      );
    } finally {
      setAddingId(null);
    }
  };

  const handleUploadCover = async (file: File | undefined) => {
    if (!file) return;
    setManualError(null);
    try {
      const { url } = await api.uploadBookImage(file);
      setUploadedCoverUrl(url);
    } catch (err) {
      setManualError(err instanceof ApiError ? err.message : 'Cover upload failed.');
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualError(null);
    setManualSubmitting(true);
    try {
      const authors = authorsText
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean);
      const parsedPages = pageCount ? Number(pageCount) : null;

      await onAddBook({
        compartmentId: targetCompartmentId || undefined,
        book: {
          provider: 'manual',
          title: manualTitle.trim(),
          authors,
          isbn: isbn.trim() || null,
          publisher: publisher.trim() || null,
          publicationDate: publicationDate.trim() || null,
          pageCount: parsedPages && parsedPages > 0 ? parsedPages : null,
          format,
          description: description.trim() || null,
          coverUrl: uploadedCoverUrl,
        },
        visualOverrides: useCustomColor ? { spineColor } : undefined,
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'SHELF_FULL') {
        setShelfFullError(err.message);
        onToast(err.message, 'error');
      } else {
        setManualError(
          err instanceof ApiError ? err.message : 'Could not add book.'
        );
      }
    } finally {
      setManualSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Add Book to Bookshelf"
      onClick={(e) => {
        if (e.target === e.currentTarget && !scanSaving) onClose();
      }}
    >
      <div
        data-testid="book-search-modal"
        className="w-full max-w-3xl h-[95dvh] sm:h-auto sm:max-h-[90vh] rounded-t-2xl rounded-b-none sm:rounded-2xl border-t sm:border ui-surface-panel shadow-[0_32px_80px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden"
      >
        {/* Header with Integrated Search / Manual Entry Tabs */}
        <div className="px-4 sm:px-6 pt-3.5 sm:pt-4 pb-3 border-b ui-surface-header space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {activeTab === 'search' ? (
                <Search className="w-4 h-4 text-[#c89d54]" />
              ) : activeTab === 'scan' ? (
                <Camera className="w-4 h-4 text-[#c89d54]" />
              ) : (
                <BookPlus className="w-4 h-4 text-[#c89d54]" />
              )}
              <h2 className="font-display text-2xl font-semibold ui-text-primary">
                Add Book to Shelf
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={scanSaving}
              aria-label="Close add book dialog"
              className="p-3 sm:p-1.5 rounded-lg ui-text-muted hover:opacity-100 hover:bg-[#cfa458]/15 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Segmented Mode Tabs + Hover Hint on Manual Entry */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <div className={`grid ${showScan ? 'grid-cols-3' : 'grid-cols-2'} w-full sm:w-auto sm:inline-flex items-center gap-1 rounded-xl border ui-surface-input p-1`}>
              <button
                type="button"
                onClick={() => setActiveTab('search')}
                disabled={scanSaving}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3 py-2 sm:py-1.5 text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                  activeTab === 'search'
                    ? 'bg-[#cfa458] text-[#1a1107] font-semibold shadow-sm'
                    : 'ui-text-secondary hover:ui-text-primary'
                }`}
              >
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">Search</span>
                <span className="hidden sm:inline">Search Catalog</span>
              </button>

              {showScan && (
                <button
                  type="button"
                  data-testid="scan-photo-tab-btn"
                  onClick={() => setActiveTab('scan')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3 py-2 sm:py-1.5 text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                    activeTab === 'scan'
                      ? 'bg-[#cfa458] text-[#1a1107] font-semibold shadow-sm'
                      : 'ui-text-secondary hover:ui-text-primary'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden">Scan</span>
                  <span className="hidden sm:inline">Scan Photo</span>
                </button>
              )}

              <div className="relative group/manual-tab flex">
                <button
                  type="button"
                  onClick={() => switchToManual()}
                  disabled={scanSaving}
                  title="If you couldn't find the book in search, you can add it manually here"
                  className={`w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3 py-2 sm:py-1.5 text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                    activeTab === 'manual'
                      ? 'bg-[#cfa458] text-[#1a1107] font-semibold shadow-sm'
                      : 'ui-text-secondary hover:ui-text-primary'
                  }`}
                >
                  <BookPlus className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden">Manual</span>
                  <span className="hidden sm:inline">Manual Entry</span>
                </button>
                {activeTab === 'search' && (
                  <div
                    role="tooltip"
                    className="hidden sm:block pointer-events-none opacity-0 group-hover/manual-tab:opacity-100 transition-opacity duration-150 absolute left-1/2 -translate-x-1/2 top-full mt-2 z-40 w-60 rounded-lg border border-[#cfa458]/40 bg-[#16100b] px-3 py-2 text-[11px] leading-snug text-[#f4e6ce] shadow-xl text-center"
                  >
                    Couldn&apos;t find the book in search? Add a custom edition manually.
                  </div>
                )}
              </div>
            </div>

            {/* Destination Shelf Picker (shared across all tabs) */}
            <label className="flex items-center gap-2 text-xs ui-text-secondary w-full sm:w-auto">
              <span className="shrink-0">Place on:</span>
              <select
                aria-label="Destination shelf compartment"
                value={targetCompartmentId}
                disabled={scanSaving}
                onChange={(e) => {
                  setTargetCompartmentId(e.target.value);
                  setShelfFullError(null);
                }}
                className={`flex-1 max-sm:min-w-0 sm:flex-none rounded-md ui-surface-input border px-2.5 py-1.5 sm:py-1 text-base sm:text-xs transition ${
                  selectedStatus?.isFull || shelfFullError
                    ? '!border-red-500 ring-1 ring-red-500/40'
                    : selectedStatus?.isNearlyFull
                      ? '!border-amber-500/80 ring-1 ring-amber-500/30'
                      : ''
                }`}
              >
                {bookshelf.compartments.map((c) => {
                  const st = compartmentStatuses.get(c.id);
                  const suffix = st?.isFull
                    ? ' — FULL'
                    : st?.isNearlyFull
                      ? ` — Almost full (${st.fillPct}%)`
                      : '';
                  return (
                    <option key={c.id} value={c.id}>
                      {formatCompartmentLabel(c)}
                      {suffix}
                    </option>
                  );
                })}
              </select>
            </label>
          </div>
        </div>

        {/* High-Visibility Shelf Capacity Warning Banner (Pinned above tab body) */}
        {(shelfFullError || selectedStatus?.isFull) && (
          <div
            role="alert"
            data-testid="shelf-full-warning"
            className="px-4 sm:px-6 py-3.5 border-b-2 ui-alert-danger flex items-start gap-3"
          >
            <AlertTriangle className="w-5 h-5 ui-alert-danger-icon shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0 space-y-2">
              <div>
                <p className="text-sm font-bold leading-snug">
                  {shelfFullError
                    ? 'Cannot add book — this shelf compartment is full'
                    : allCompartmentsFull
                      ? 'This bookshelf is completely full'
                      : `${
                          selectedCompartment
                            ? formatCompartmentLabel(selectedCompartment)
                            : 'Selected shelf'
                        } is full`}
                </p>
                <p className="text-xs sm:text-sm ui-alert-danger-subtext mt-0.5 leading-snug">
                  {shelfFullError
                    ? shelfFullError
                    : allCompartmentsFull
                      ? 'No shelf compartments have space left. Add a new shelf level in Customize Shelf or create a new bookshelf.'
                      : 'There is no room left for more books in this compartment. Choose another shelf compartment with space or add a new level in Customize Shelf.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {nextAvailableCompartment && (
                  <button
                    type="button"
                    data-testid="switch-available-shelf-btn"
                    onClick={() => {
                      setTargetCompartmentId(nextAvailableCompartment.id);
                      setShelfFullError(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold text-xs px-3 py-1.5 shadow-sm transition cursor-pointer"
                  >
                    <span>
                      Switch to {formatCompartmentLabel(nextAvailableCompartment)}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                {onOpenCustomizer && (
                  <button
                    type="button"
                    data-testid="open-customizer-from-warning-btn"
                    onClick={onOpenCustomizer}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-current/35 bg-black/10 hover:bg-black/20 font-semibold text-xs px-3 py-1.5 transition cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Open Customize Shelf</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {!shelfFullError && !selectedStatus?.isFull && selectedStatus?.isNearlyFull && (
          <div
            role="status"
            data-testid="shelf-nearly-full-warning"
            className="px-4 sm:px-6 py-2.5 border-b ui-alert-warning flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertTriangle className="w-4 h-4 ui-alert-warning-icon shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm leading-snug">
                <strong className="font-semibold">
                  {selectedCompartment
                    ? formatCompartmentLabel(selectedCompartment)
                    : 'This shelf'}{' '}
                  is almost full ({selectedStatus.fillPct}%).
                </strong>{' '}
                <span className="ui-alert-warning-subtext">
                  Only slim books may fit here.
                </span>
              </p>
            </div>
            {nextAvailableCompartment && (
              <button
                type="button"
                onClick={() => setTargetCompartmentId(nextAvailableCompartment.id)}
                className="inline-flex items-center gap-1 rounded-md border border-current/35 px-2.5 py-1 text-xs font-semibold hover:bg-black/10 transition cursor-pointer shrink-0"
              >
                <span>Switch to {formatCompartmentLabel(nextAvailableCompartment)}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        )}

        {activeTab === 'search' ? (
          <>
            {/* Search Controls */}
            <form
              onSubmit={handleSearchSubmit}
              className="px-4 sm:px-6 py-3 sm:py-4 border-b ui-surface-header space-y-2.5 sm:space-y-3"
            >
              <div className="flex flex-row gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 ui-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    data-testid="book-search-input"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={
                      searchType === 'isbn'
                        ? 'Enter 10- or 13-digit ISBN (e.g. 9780441172719)'
                        : searchType === 'author'
                          ? 'Search by author (e.g. Ursula K. Le Guin)'
                          : searchType === 'title'
                            ? 'Search by title (e.g. The Name of the Rose)'
                            : 'Search title, author, or ISBN...'
                    }
                    className="w-full rounded-lg ui-surface-input border pl-10 pr-3 py-2.5 text-base sm:text-sm focus:outline-none focus:border-[#cfa458]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || !query.trim()}
                  data-testid="book-search-submit"
                  className="rounded-lg bg-gradient-to-b from-[#cfa458] to-[#a77a32] hover:from-[#dbb268] hover:to-[#b5873c] disabled:opacity-50 text-[#1b1208] font-semibold text-sm px-4 sm:px-5 py-2.5 shadow cursor-pointer shrink-0"
                >
                  {loading ? '...' : 'Search'}
                </button>
              </div>

              {/* Search Field Tabs */}
              <div className="flex items-center gap-1">
                {SEARCH_MODES.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setSearchType(m.value)}
                    className={`px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-md text-xs transition cursor-pointer ${
                      searchType === m.value
                        ? 'bg-[#cfa458]/20 ui-text-primary border border-[#cfa458]/50 font-medium'
                        : 'ui-text-muted hover:ui-text-primary'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </form>

            {/* Results Body */}
            <div className="flex-1 overflow-y-auto library-scroll p-4 sm:p-6 space-y-3">
              {error && (
                <div className="rounded-xl border border-red-400/35 bg-red-950/35 p-4 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  <div className="text-sm text-red-200">
                    <p>{error}</p>
                    <button
                      type="button"
                      onClick={() => switchToManual(query)}
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#f2cf84] hover:underline cursor-pointer"
                    >
                      <BookPlus className="w-3.5 h-3.5" />
                      Switch to Manual Entry instead
                    </button>
                  </div>
                </div>
              )}

              {response?.fallbackNotice && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-500">
                  {response.fallbackNotice}
                </div>
              )}

              {loading && (
                <div className="py-16 flex flex-col items-center justify-center ui-text-secondary gap-3">
                  <Loader2 className="w-7 h-7 animate-spin text-[#c89d54]" />
                  <p className="text-sm">Searching library catalogs...</p>
                </div>
              )}

              {!loading && !response && !error && (
                <div className="py-10 text-center space-y-3">
                  <BookOpen className="w-10 h-10 ui-text-muted opacity-60 mx-auto" />
                  <p className="text-sm ui-text-secondary">
                    Search by title, author, or ISBN to fetch real covers and bibliographic metadata.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    {['The Hobbit', 'Jorge Luis Borges', '9780141439518'].map((hint) => (
                      <button
                        key={hint}
                        type="button"
                        onClick={() => {
                          setQuery(hint);
                          setSearchType(/^\d+$/.test(hint) ? 'isbn' : 'all');
                        }}
                        className="rounded-full border ui-surface-card hover:border-[#cfa458] px-3 py-1 text-xs ui-text-secondary cursor-pointer"
                      >
                        Try &ldquo;{hint}&rdquo;
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!loading && response && response.items.length === 0 && (
                <div className="py-12 text-center space-y-3">
                  <p className="text-sm ui-text-secondary">
                    No catalog editions matched &ldquo;{response.query}&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => switchToManual(query)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#cfa458] to-[#a77a32] hover:from-[#dbb268] hover:to-[#b5873c] px-4 py-2 text-xs font-semibold text-[#1a1107] shadow cursor-pointer"
                  >
                    <BookPlus className="w-4 h-4" />
                    Add &ldquo;{response.query}&rdquo; via Manual Entry
                  </button>
                </div>
              )}

              {!loading && response && response.items.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {response.items.map((item) => (
                    <ResultCard
                      key={item.id}
                      item={item}
                      adding={addingId === item.id}
                      ownedKeys={ownedKeys}
                      justShelved={shelvedIds.has(item.id)}
                      compartmentFull={Boolean(selectedStatus?.isFull)}
                      onSelectAdd={handleAddResult}
                    />
                  ))}
                </div>
              )}
            </div>

            {response && (response.page > 1 || response.hasMore) && (
              <div className="px-4 sm:px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t ui-surface-header flex justify-end">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={loading || page <= 1}
                    onClick={() => runSearch(page - 1)}
                    className="inline-flex items-center gap-1 rounded border ui-surface-input px-3 py-2 sm:px-2.5 sm:py-1 text-xs ui-text-secondary disabled:opacity-40 hover:border-[#cfa458] cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <span className="text-xs ui-text-muted tabular-nums">
                    Page {response.page}
                  </span>
                  <button
                    type="button"
                    disabled={loading || !response.hasMore}
                    onClick={() => runSearch(page + 1)}
                    className="inline-flex items-center gap-1 rounded border ui-surface-input px-3 py-2 sm:px-2.5 sm:py-1 text-xs ui-text-secondary disabled:opacity-40 hover:border-[#cfa458] cursor-pointer"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        ) : activeTab === 'scan' ? (
          <ShelfPhotoScanner
            scanner={phone ? scanner : null}
            bookshelf={bookshelf}
            targetCompartmentId={targetCompartmentId}
            ownedKeys={ownedKeys}
            onAddBook={onAddBook}
            onToast={onToast}
            onComplete={onClose}
            onSavingChange={setScanSaving}
          />
        ) : (
          /* Integrated Manual Entry Tab */
          <form
            data-testid="manual-book-modal"
            onSubmit={handleManualSubmit}
            onInvalid={() => setExtraFields(true)}
            className="flex-1 overflow-y-auto library-scroll p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4"
          >
            {manualError && (
              <div
                role="alert"
                className="rounded-xl border-2 ui-alert-danger px-4 py-3 flex items-start gap-2.5 text-sm font-medium"
              >
                <AlertTriangle className="w-4 h-4 ui-alert-danger-icon shrink-0 mt-0.5" />
                <span>{manualError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="manual-title" className="block text-xs uppercase tracking-wider ui-text-muted mb-1.5">
                  Book Title *
                </label>
                <input
                  id="manual-title"
                  ref={manualTitleInputRef}
                  type="text"
                  required
                  data-testid="manual-title-input"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="e.g. The Architecture of Happiness"
                  className="w-full rounded-lg ui-surface-input border px-3 py-2 text-base sm:text-sm focus:outline-none focus:border-[#cfa458]"
                />
              </div>

              <div>
                <label htmlFor="manual-author" className="block text-xs uppercase tracking-wider ui-text-muted mb-1.5">
                  Author(s) (comma separated)
                </label>
                <input
                  id="manual-author"
                  type="text"
                  data-testid="manual-author-input"
                  value={authorsText}
                  onChange={(e) => setAuthorsText(e.target.value)}
                  placeholder="e.g. Alain de Botton"
                  className="w-full rounded-lg ui-surface-input border px-3 py-2 text-base sm:text-sm focus:outline-none focus:border-[#cfa458]"
                />
              </div>
            </div>

            {phone && (
              <button
                type="button"
                className="flex w-full items-center justify-between rounded-lg border px-3 ui-surface-card text-sm"
                aria-controls="edition-fields"
                aria-expanded={extraFields}
                onClick={() => setExtraFields(!extraFields)}
              >
                Optional edition details
                <ChevronRight size={16} className={extraFields ? 'rotate-90' : ''} />
              </button>
            )}
            <div id="edition-fields" hidden={phone && !extraFields} className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="col-span-2 sm:col-span-2">
                  <label htmlFor="manual-format" className="block text-xs uppercase tracking-wider ui-text-muted mb-1.5">
                    Format
                  </label>
                  <select
                    id="manual-format"
                    value={format}
                    onChange={(e) => setFormat(e.target.value as BookFormat)}
                    className="w-full rounded-lg ui-surface-input border px-3 py-2 text-base sm:text-sm"
                  >
                    <option value="hardcover">Hardcover</option>
                    <option value="trade-paperback">Trade Paperback</option>
                    <option value="mass-market">Mass-Market Paperback</option>
                    <option value="quarto">Tall Folio / Art Book</option>
                    <option value="pocket">Pocket Edition</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="manual-pages" className="block text-xs uppercase tracking-wider ui-text-muted mb-1.5">
                    Pages
                  </label>
                  <input
                    id="manual-pages"
                    type="number"
                    min={16}
                    max={3000}
                    value={pageCount}
                    onChange={(e) => setPageCount(e.target.value)}
                    className="w-full rounded-lg ui-surface-input border px-3 py-2 text-base sm:text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="manual-year" className="block text-xs uppercase tracking-wider ui-text-muted mb-1.5">
                    Year
                  </label>
                  <input
                    id="manual-year"
                    type="text"
                    value={publicationDate}
                    onChange={(e) => setPublicationDate(e.target.value)}
                    placeholder="2006"
                    className="w-full rounded-lg ui-surface-input border px-3 py-2 text-base sm:text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="manual-publisher" className="block text-xs uppercase tracking-wider ui-text-muted mb-1.5">
                    Publisher
                  </label>
                  <input
                    id="manual-publisher"
                    type="text"
                    value={publisher}
                    onChange={(e) => setPublisher(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-lg ui-surface-input border px-3 py-2 text-base sm:text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="manual-isbn" className="block text-xs uppercase tracking-wider ui-text-muted mb-1.5">
                    ISBN (optional)
                  </label>
                  <input
                    id="manual-isbn"
                    type="text"
                    value={isbn}
                    onChange={(e) => setIsbn(e.target.value)}
                    placeholder="10 or 13 digits"
                    className="w-full rounded-lg ui-surface-input border px-3 py-2 text-base sm:text-sm"
                  />
                </div>
              </div>

              {/* Optional Spine Color & Cover Upload */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border ui-surface-card p-3">
                <label className="inline-flex items-center gap-2 text-xs ui-text-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useCustomColor}
                    onChange={(e) => setUseCustomColor(e.target.checked)}
                    className="accent-[#c89d54]"
                  />
                  <span>Custom Spine Color</span>
                  {useCustomColor && (
                    <input
                      type="color"
                      value={spineColor}
                      onChange={(e) => setSpineColor(e.target.value)}
                      className="w-7 h-6 rounded border border-current/25 bg-transparent cursor-pointer"
                    />
                  )}
                </label>

                <label className="inline-flex items-center gap-1.5 rounded-md border ui-surface-input hover:border-[#cfa458] px-3 py-2 sm:px-2.5 sm:py-1.5 text-xs ui-text-secondary cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#c89d54]" />
                  {uploadedCoverUrl ? 'Cover Attached ✓' : 'Upload Cover Image'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUploadCover(e.target.files?.[0])}
                  />
                </label>
              </div>

              <div>
                <label htmlFor="manual-description" className="block text-xs uppercase tracking-wider ui-text-muted mb-1.5">
                  Description / Notes
                </label>
                <textarea
                  id="manual-description"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional summary or personal edition notes..."
                  className="w-full rounded-lg ui-surface-input border px-3 py-2 text-base sm:text-sm focus:outline-none focus:border-[#cfa458]"
                />
              </div>

            </div>
            <div className="pt-2 flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab('search')}
                className="hidden sm:block py-1 text-xs text-[#c89d54] hover:underline cursor-pointer"
              >
                ← Back to Search
              </button>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border ui-surface-input px-4 py-2.5 sm:py-2 text-xs ui-text-secondary hover:border-[#cfa458] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    manualSubmitting ||
                    !manualTitle.trim() ||
                    Boolean(selectedStatus?.isFull)
                  }
                  title={
                    selectedStatus?.isFull
                      ? 'Selected shelf compartment is full. Choose another compartment above.'
                      : undefined
                  }
                  data-testid="manual-submit-btn"
                  className={`rounded-lg font-semibold text-sm px-5 py-2.5 sm:py-2 shadow transition disabled:opacity-55 ${
                    selectedStatus?.isFull
                      ? 'ui-alert-danger border cursor-not-allowed'
                      : 'bg-gradient-to-b from-[#cfa458] to-[#a77a32] hover:from-[#dbb268] hover:to-[#b5873c] text-[#1b1208] cursor-pointer'
                  }`}
                >
                  {manualSubmitting
                    ? 'Shelving...'
                    : selectedStatus?.isFull
                      ? 'Shelf Full — Pick Another Shelf'
                      : 'Add to Bookshelf'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
