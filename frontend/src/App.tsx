import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  Star,
  StickyNote,
} from 'lucide-react';
import {
  getRoomThemeMeta,
  type BookshelfDto,
} from '@bookshelf/shared';
import { AuthProvider, useAuth } from './context/AuthContext';
import { BookshelfProvider, useBookshelf } from './context/BookshelfContext';
import { AuthScreen } from './components/auth/AuthScreen';
import { AdminPanelModal } from './components/admin/AdminPanelModal';
import { TopToolbar } from './components/layout/TopToolbar';
import { ToastRegion } from './components/layout/ToastRegion';
import { Bookshelf } from './components/bookshelf/Bookshelf';
import { matchesSpotlight, type ShelfSpotlightMode } from './components/bookshelf/Book';
import { ShareShelfDialog } from './components/bookshelf/ShareShelfDialog';
import { AllShelvesOverview } from './components/bookshelf/AllShelvesOverview';
import {
  ShelfCustomizerDrawer,
  type ShelfSortMode,
} from './components/customizer/ShelfCustomizerDrawer';
import { CreateShelfModal } from './components/customizer/CreateShelfModal';
import { BookRevealModal } from './components/book-detail/BookRevealModal';
import { BookSearchModal } from './components/search/BookSearchModal';
import { LibrarySearchPalette } from './components/search/LibrarySearchPalette';
import { usePhoneShelf } from './utils/usePhoneShelf';
import { useBackToClose } from './utils/useBackToClose';
import { PhoneBookList } from './components/bookshelf/PhoneBookList';
import { ApiError } from './api/client';
import { arrangeBookshelf } from './utils/shelfSorting';
import {
  useActiveSeasonalAccent,
  type SeasonalAccentId,
} from './utils/seasonalDecorations';

function LibraryWorkspace() {
  const { user, logout } = useAuth();
  const {
    bookshelves,
    bookshelf,
    activeIndex,
    viewMode,
    setViewMode,
    selectBookshelf,
    goToPrevShelf,
    goToNextShelf,
    loading,
    error,
    recentlyAddedId,
    toasts,
    pushToast,
    dismissToast,
    refreshBookshelf,
    setActiveBookshelfOptimistic,
    createBookshelf,
    reorderBookshelves,
    deleteBookshelf,
    updateBookshelfMeta,
    updateLayout,
    resetLayout,
    seedSamples,
    addBookToShelf,
    updateShelfBook,
    removeShelfBook,
    persistReorder,
  } = useBookshelf();

  const { phone, current, selectCompartment, scanner } = usePhoneShelf(bookshelf);
  const [phoneFilter, setPhoneFilter] = useState<ShelfSpotlightMode | null>(null);
  const showList = phone && phoneFilter !== null;
  useBackToClose(showList, () => setPhoneFilter(null));
  const listHeading = React.useRef<HTMLHeadingElement>(null);
  const canScan = !phone || !!scanner?.enabled;

  const [selectedShelfBookId, setSelectedShelfBookId] = useState<string | null>(
    null
  );
  const [locateRequest, setLocateRequest] = useState<{ bookId: string } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInitialTab, setSearchInitialTab] = useState<'search' | 'scan' | 'manual'>('search');
  const [targetCompartmentId, setTargetCompartmentId] = useState<string | null>(
    null
  );
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [createShelfOpen, setCreateShelfOpen] = useState(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [sharingShelf, setSharingShelf] = useState<BookshelfDto | null>(null);
  const [libraryFindOpen, setLibraryFindOpen] = useState(false);
  const [spotlight, setSpotlight] = useState<ShelfSpotlightMode>('all');
  const [honeypotVisible, setHoneypotVisible] = useState(true);
  const activeSeasonalAccent = useActiveSeasonalAccent();
  const [dismissedSeasonalAccentId, setDismissedSeasonalAccentId] =
    useState<SeasonalAccentId | null>(null);
  const visibleSeasonalAccentId =
    activeSeasonalAccent && dismissedSeasonalAccentId !== activeSeasonalAccent.id
      ? activeSeasonalAccent.id
      : null;
  const seasonalAccentHiddenLabel =
    activeSeasonalAccent && dismissedSeasonalAccentId === activeSeasonalAccent.id
      ? activeSeasonalAccent.showMenuLabel
      : undefined;

  // Reset spotlight when switching shelves
  useEffect(() => {
    setSpotlight('all');
  }, [bookshelf?.id]);

  useEffect(() => {
    setPhoneFilter(null);
  }, [bookshelf?.id, phone, viewMode]);

  useEffect(() => {
    if (showList) listHeading.current?.focus();
  }, [showList]);

  // Global ⌘K / Ctrl+K shortcut for Find in My Library
  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if (!sharingShelf && !searchOpen && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setLibraryFindOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [sharingShelf, searchOpen]);

  // Keyboard Left/Right arrows switch bookshelves in Single Shelf Mode when no dialog/input is active
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        viewMode !== 'single' ||
        bookshelves.length <= 1 ||
        selectedShelfBookId ||
        searchOpen ||
        customizerOpen ||
        createShelfOpen ||
        adminPanelOpen ||
        libraryFindOpen ||
        sharingShelf
      ) {
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') {
        goToPrevShelf();
      } else if (e.key === 'ArrowRight') {
        goToNextShelf();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    viewMode,
    bookshelves.length,
    selectedShelfBookId,
    searchOpen,
    customizerOpen,
    createShelfOpen,
    adminPanelOpen,
    libraryFindOpen,
    sharingShelf,
    goToPrevShelf,
    goToNextShelf,
  ]);

  const orderedShelfBooks = useMemo(() => {
    if (!bookshelf) return [];
    return [...bookshelf.compartments]
      .sort((a, b) => a.row - b.row || a.column - b.column)
      .flatMap((c) => c.books);
  }, [bookshelf]);

  const selectedShelfBook = useMemo(() => {
    if (!selectedShelfBookId) return null;
    return orderedShelfBooks.find((b) => b.id === selectedShelfBookId) ?? null;
  }, [orderedShelfBooks, selectedShelfBookId]);

  const totalBooks = orderedShelfBooks.length;

  const spotlightCounts = useMemo(() => {
    const counts = {
      reading: 0,
      finished: 0,
      favorites: 0,
      notes: 0,
      unread: 0,
    };
    for (const sb of orderedShelfBooks) {
      if (matchesSpotlight(sb, 'reading')) counts.reading += 1;
      if (matchesSpotlight(sb, 'finished')) counts.finished += 1;
      if (matchesSpotlight(sb, 'favorites')) counts.favorites += 1;
      if (matchesSpotlight(sb, 'notes')) counts.notes += 1;
      if (matchesSpotlight(sb, 'unread')) counts.unread += 1;
    }
    return counts;
  }, [orderedShelfBooks]);

  const hasAnyReadingSignal =
    spotlightCounts.reading > 0 ||
    spotlightCounts.finished > 0 ||
    spotlightCounts.favorites > 0 ||
    spotlightCounts.notes > 0;

  if (!user) return null;

  if (loading && !bookshelf) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-[#cbb698]">
        <Loader2 className="w-6 h-6 animate-spin text-[#c88a2b]" strokeWidth={1.5} />
        <p className="font-display text-xl">Opening your library</p>
      </div>
    );
  }

  if (error && !bookshelf) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-[#fca5a5] text-sm">{error}</p>
        <button
          type="button"
          onClick={refreshBookshelf}
          className="rounded-lg bg-[#c88a2b] hover:bg-[#d49635] text-[#1a1107] font-medium text-sm h-9 px-4 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!bookshelf) return null;

  const roomMeta = getRoomThemeMeta(bookshelf.roomTheme);
  const isLightRoom = roomMeta.mode === 'light';
  const prevShelf =
    bookshelves.length > 1
      ? bookshelves[(activeIndex - 1 + bookshelves.length) % bookshelves.length]
      : null;
  const nextShelf =
    bookshelves.length > 1
      ? bookshelves[(activeIndex + 1) % bookshelves.length]
      : null;

  const openAddDialog = (
    tab: 'search' | 'scan' | 'manual' = 'search',
    compartmentId: string | null = null
  ) => {
    setTargetCompartmentId(compartmentId ?? (phone ? current?.id ?? null : null));
    setSearchInitialTab(tab);
    setSearchOpen(true);
  };

  function locateBook(bookId: string) {
    setPhoneFilter(null);
    setLocateRequest({ bookId });
  }

  async function moveOnPhone(bookId: string, shelfId: string, compartmentId: string) {
    try {
      await updateShelfBook(bookId, { compartmentId });
      selectBookshelf(shelfId, true);
      locateBook(bookId);
    } catch (err) {
      pushToast(err instanceof ApiError ? err.message : 'Could not move book.', 'error');
    }
  }

  function filterBooks(mode: ShelfSpotlightMode) {
    if (!phone) {
      setSpotlight((value) => (value === mode ? 'all' : mode));
      return;
    }
    const matches = orderedShelfBooks.filter((book) => matchesSpotlight(book, mode));
    if (mode !== 'all' && matches.length === 1) {
      locateBook(matches[0].id);
    } else {
      setPhoneFilter(mode);
    }
  }

  const handleReorderComplete = async (
    updatedBookshelf: BookshelfDto,
    payload: Array<{ compartmentId: string; shelfBookIds: string[] }>
  ): Promise<boolean> => {
    const previous = bookshelf;
    setActiveBookshelfOptimistic(updatedBookshelf);
    try {
      await persistReorder(payload, updatedBookshelf.id);
      return true;
    } catch (err) {
      setActiveBookshelfOptimistic(previous);
      pushToast(
        err instanceof ApiError
          ? err.message
          : 'Could not save the new book arrangement.',
        'error'
      );
      return false;
    }
  };

  const handleSortShelf = async (mode: ShelfSortMode) => {
    const { updatedBookshelf, payload, fits } = arrangeBookshelf(
      bookshelf,
      mode
    );
    if (!fits) {
      pushToast(
        'Not enough room across compartments to arrange the whole bookshelf. Try adding a shelf level in Customize.',
        'error'
      );
      return;
    }
    const saved = await handleReorderComplete(updatedBookshelf, payload);
    if (!saved) return;
    const labelMap: Record<ShelfSortMode, string> = {
      title: 'title',
      author: 'author',
      'author-last-name': 'author last name',
      height: 'height',
      color: 'color spectrum',
    };
    pushToast(`Arranged bookshelf by ${labelMap[mode]}.`, 'success');
  };

  const handleQuickUpdateBook: Parameters<typeof Bookshelf>[0]['onQuickUpdateBook'] =
    async (shelfBookId, payload) => {
      try {
        await updateShelfBook(shelfBookId, payload);
      } catch (err) {
        pushToast(
          err instanceof ApiError ? err.message : 'Could not update book.',
          'error'
        );
      }
    };

  return (
    <div
      className="library-room flex flex-col"
      data-room-theme={bookshelf.roomTheme}
      data-room-mode={roomMeta.mode}
    >
      <TopToolbar
        user={user}
        bookshelf={bookshelf}
        shelfCount={bookshelves.length}
        totalBooks={totalBooks}
        viewMode={viewMode}
        isLightRoom={isLightRoom}
        onToggleViewMode={() =>
          setViewMode(viewMode === 'overview' ? 'single' : 'overview')
        }
        onOpenCreateShelf={() => setCreateShelfOpen(true)}
        onOpenLibraryFind={() => setLibraryFindOpen(true)}
        onOpenSearch={openAddDialog}
        showScan={canScan}
        onOpenCustomizer={() => setCustomizerOpen(true)}
        onShareShelf={() => setSharingShelf(bookshelf)}
        onLibraryRestore={refreshBookshelf}
        onToast={pushToast}
        onSeedSamples={() => seedSamples(bookshelf.id)}
        honeypotHidden={!honeypotVisible}
        onShowHoneypot={() => setHoneypotVisible(true)}
        seasonalAccentHiddenLabel={seasonalAccentHiddenLabel}
        onShowSeasonalAccent={() => setDismissedSeasonalAccentId(null)}
        onOpenAdminPanel={user.isAdmin ? () => setAdminPanelOpen(true) : undefined}
        onLogout={logout}
      />

      {viewMode === 'overview' ? (
        <main className="flex-1">
          <AllShelvesOverview
            bookshelves={bookshelves}
            activeBookshelfId={bookshelf.id}
            isLightRoom={isLightRoom}
            onOpenShelf={(id) => selectBookshelf(id, true)}
            onCustomizeShelf={(id) => {
              selectBookshelf(id, false);
              setCustomizerOpen(true);
            }}
            onShareShelf={setSharingShelf}
            onCreateShelf={() => setCreateShelfOpen(true)}
            onReorderShelves={reorderBookshelves}
            onDeleteShelf={deleteBookshelf}
          />
        </main>
      ) : (
        <main className="flex-1 flex flex-col items-center justify-start">
          {/* Compact Multi-Shelf Switcher Bar (shown when user has > 1 shelf) */}
          {bookshelves.length > 1 && (
            <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-2 pb-1 flex items-center justify-start sm:justify-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap">
              {bookshelves.map((s) => {
                const active = s.id === bookshelf.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => selectBookshelf(s.id, true)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 h-11 sm:h-8 text-xs border transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c88a2b]/70 cursor-pointer shrink-0 ${
                      active
                        ? isLightRoom
                          ? 'bg-[#241d16] text-[#faf5ec] border-[#241d16] font-medium'
                          : 'bg-[#efe6d8] text-[#1a130e] border-[#efe6d8] font-medium'
                        : isLightRoom
                          ? 'bg-[#faf7f1]/80 hover:bg-white text-[#4b3e30] border-[#241d16]/12 hover:border-[#241d16]/22'
                          : 'bg-[#1c1611]/75 hover:bg-[#271f18] text-[#cbb698] border-[#efe6d8]/12 hover:border-[#efe6d8]/22'
                    }`}
                  >
                    <span className="max-w-[136px] truncate">{s.name}</span>
                    {s.tag && (
                      <span
                        className={`text-[11px] tabular-nums ${
                          active
                            ? isLightRoom
                              ? 'text-[#faf5ec]/70'
                              : 'text-[#1a130e]/65'
                            : isLightRoom
                              ? 'text-[#736452]'
                              : 'text-[#9c8870]'
                        }`}
                      >
                        {s.tag}
                      </span>
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setCreateShelfOpen(true)}
                data-testid="quick-new-shelf-btn"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 h-11 sm:h-8 text-xs font-medium border border-dashed transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c88a2b]/70 cursor-pointer shrink-0 ${
                  isLightRoom
                    ? 'border-[#241d16]/22 text-[#5c4f40] hover:border-[#241d16]/40 hover:bg-white/70'
                    : 'border-[#efe6d8]/22 text-[#cbb698] hover:border-[#efe6d8]/40 hover:bg-[#231b14]/75'
                }`}
              >
                <Plus className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                New shelf
              </button>
            </div>
          )}

          {/* Empty-Shelf Invitation */}
          {totalBooks === 0 && (
            <div className="max-w-2xl mx-auto mt-3 px-4 text-center">
              <div
                className={`inline-flex flex-wrap items-center justify-center gap-3 rounded-xl border px-4 py-3 text-xs ${
                  isLightRoom
                    ? 'border-[#241d16]/12 bg-[#faf7f1]/90 text-[#463a2c] shadow-[0_1px_3px_rgba(36,29,22,0.06)]'
                    : 'border-[#efe6d8]/12 bg-[#1c1611]/90 text-[#d6c3a6]'
                }`}
              >
                <span>
                  {!phone
                    ? 'Empty shelf — scan a bookcase photo or add classic editions'
                    : canScan ? 'Start with a photo of your bookshelf' : 'Add your first book or try the classics'}
                </span>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => openAddDialog(canScan ? 'scan' : 'search')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#c88a2b] hover:bg-[#d49635] h-11 sm:h-8 px-3 text-xs font-medium text-[#1a1107] shadow-[inset_0_1px_0_rgba(255,247,224,0.32)] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] cursor-pointer"
                  >
                    {canScan ? (
                      <><Camera className="w-4 h-4 shrink-0" strokeWidth={1.5} /> Scan shelf photo</>
                    ) : (
                      <><Plus className="w-4 h-4 shrink-0" strokeWidth={1.5} /> Add a book</>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => seedSamples(bookshelf.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border h-11 sm:h-8 px-3 text-xs font-medium cursor-pointer transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] ${
                      isLightRoom
                        ? 'border-[#241d16]/14 bg-white hover:bg-[#f3ece0] text-[#241d16]'
                        : 'border-[#efe6d8]/14 bg-[#261e17] hover:bg-[#32271e] text-[#f3e6d0]'
                    }`}
                  >
                    <BookOpen className="w-4 h-4 shrink-0 opacity-75" strokeWidth={1.5} />
                    Add classic editions
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Stage with Left & Right Shelf Arrow Navigation */}
          {showList ? (
            <div className="phone-list-heading">
              <h2 ref={listHeading} tabIndex={-1} className="font-display text-2xl">Book list</h2>
              <button type="button" onClick={() => setPhoneFilter(null)}>
                <BookOpen size={16} /> Shelf view
              </button>
            </div>
          ) : (
            <div className="relative w-full flex items-center justify-center">
              {prevShelf && (
                <button
                  type="button"
                  onClick={goToPrevShelf}
                  data-testid="prev-shelf-arrow"
                  title={`Previous shelf: ${prevShelf.name}${prevShelf.tag ? ` (${prevShelf.tag})` : ''}`}
                  aria-label={`Previous shelf: ${prevShelf.name}`}
                  className={`hidden xl:flex fixed left-4 2xl:left-6 top-1/2 -translate-y-1/2 z-20 flex-col items-center justify-center w-10 h-16 rounded-xl border transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c88a2b]/70 cursor-pointer ${
                    isLightRoom
                      ? 'bg-[#faf7f1]/85 hover:bg-white border-[#241d16]/12 hover:border-[#241d16]/24 text-[#352b20] shadow-[0_4px_12px_rgba(36,29,22,0.08)]'
                      : 'bg-[#1c1611]/85 hover:bg-[#271f18] border-[#efe6d8]/12 hover:border-[#efe6d8]/24 text-[#ebd6b1]'
                  }`}
                >
                  <ChevronLeft className="w-5 h-5" strokeWidth={1.5} />
                </button>
              )}

              <Bookshelf
                key={bookshelf.id}
                phone={phone ? {
                  currentId: current?.id,
                  bookshelves,
                  onChange: selectCompartment,
                  onList: totalBooks ? () => setPhoneFilter('all') : undefined,
                  onMove: moveOnPhone,
                } : undefined}
                locateRequest={searchOpen ? null : locateRequest}
                onLocated={() => setLocateRequest(null)}
                bookshelf={bookshelf}
                spotlight={phone ? 'all' : spotlight}
                showHoneypot={honeypotVisible}
                onDismissHoneypot={() => setHoneypotVisible(false)}
                seasonalAccent={visibleSeasonalAccentId}
                onDismissSeasonalAccent={() => {
                  if (activeSeasonalAccent) {
                    setDismissedSeasonalAccentId(activeSeasonalAccent.id);
                  }
                }}
                onSelectBook={(sb) => setSelectedShelfBookId(sb.id)}
                onQuickUpdateBook={handleQuickUpdateBook}
                onQuickAddToCompartment={(compId) => openAddDialog('search', compId)}
                onReorderComplete={handleReorderComplete}
                onInvalidDrop={(msg) => pushToast(msg, 'error')}
                recentlyAddedId={recentlyAddedId}
              />

              {nextShelf && (
                <button
                  type="button"
                  onClick={goToNextShelf}
                  data-testid="next-shelf-arrow"
                  title={`Next shelf: ${nextShelf.name}${nextShelf.tag ? ` (${nextShelf.tag})` : ''}`}
                  aria-label={`Next shelf: ${nextShelf.name}`}
                  className={`hidden xl:flex fixed right-4 2xl:right-6 top-1/2 -translate-y-1/2 z-20 flex-col items-center justify-center w-10 h-16 rounded-xl border transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c88a2b]/70 cursor-pointer ${
                    isLightRoom
                      ? 'bg-[#faf7f1]/85 hover:bg-white border-[#241d16]/12 hover:border-[#241d16]/24 text-[#352b20] shadow-[0_4px_12px_rgba(36,29,22,0.08)]'
                      : 'bg-[#1c1611]/85 hover:bg-[#271f18] border-[#efe6d8]/12 hover:border-[#efe6d8]/24 text-[#ebd6b1]'
                  }`}
                >
                  <ChevronRight className="w-5 h-5" strokeWidth={1.5} />
                </button>
              )}
            </div>
          )}

          {/* Live Shelf Spotlight Filter Bar */}
          {totalBooks > 0 && (!phone || hasAnyReadingSignal) && (
            <div
              role="toolbar"
              aria-label="Shelf spotlight filter"
              data-testid="shelf-spotlight-bar"
              className={`mb-4 mx-4 inline-flex items-center gap-1 rounded-xl border p-1 max-w-[calc(100%-2rem)] overflow-x-auto no-scrollbar ${
                isLightRoom
                  ? 'border-[#241d16]/12 bg-[#faf7f1]/85 text-[#43372a] shadow-[0_1px_3px_rgba(36,29,22,0.06)]'
                  : 'border-[#efe6d8]/12 bg-[#1c1611]/85 text-[#c8b396]'
              }`}
            >
              {(
                [
                  { id: 'all', label: 'All', count: totalBooks },
                  { id: 'reading', label: 'Reading', count: spotlightCounts.reading, Icon: Bookmark },
                  { id: 'finished', label: 'Finished', count: spotlightCounts.finished, Icon: CheckCircle2 },
                  { id: 'favorites', label: '4–5', count: spotlightCounts.favorites, Icon: Star },
                  { id: 'notes', label: 'Notes', count: spotlightCounts.notes, Icon: StickyNote },
                  ...(hasAnyReadingSignal
                    ? [{ id: 'unread' as const, label: 'Unread', count: spotlightCounts.unread }]
                    : []),
                ] as Array<{
                  id: ShelfSpotlightMode;
                  label: string;
                  count: number;
                  Icon?: typeof Bookmark;
                }>
              ).map(({ id, label, count, Icon }) => {
                const active = (phone ? phoneFilter : spotlight) === id;
                if (phone && !count) return null;
                const disabled = id !== 'all' && count === 0;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={disabled}
                    aria-pressed={active}
                    onClick={() => filterBooks(id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 h-9 sm:h-7 text-xs transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c88a2b]/70 whitespace-nowrap shrink-0 ${
                      active
                        ? isLightRoom
                          ? 'bg-[#241d16] text-[#faf5ec] font-medium cursor-pointer'
                          : 'bg-[#efe6d8] text-[#1a130e] font-medium cursor-pointer'
                        : disabled
                          ? 'opacity-35 cursor-default'
                          : isLightRoom
                            ? 'hover:bg-[#241d16]/[0.06] cursor-pointer'
                            : 'hover:bg-[#efe6d8]/[0.08] hover:text-[#f4e5cc] cursor-pointer'
                    }`}
                  >
                    {Icon && <Icon className="w-3.5 h-3.5 shrink-0 opacity-75" strokeWidth={1.5} />}
                    <span>{phone && id === 'all' ? 'All books' : label}</span>
                    {id !== 'all' && count > 0 && (
                      <span className="opacity-65 tabular-nums font-mono text-[11px]">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {showList && (
            <PhoneBookList shelf={bookshelf} filter={phoneFilter} onLocate={locateBook} />
          )}

          {/* Mobile Prev/Next Shelf Arrows */}
          {bookshelves.length > 1 && (
            <div className="flex md:hidden items-center justify-center gap-3 px-4 pb-3 w-full max-w-md">
              <button
                type="button"
                onClick={goToPrevShelf}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 h-11 sm:h-9 text-xs font-medium transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer min-w-0 ${
                  isLightRoom
                    ? 'bg-[#faf7f1]/90 border-[#241d16]/12 text-[#352b20]'
                    : 'bg-[#1c1611]/90 border-[#efe6d8]/12 text-[#e7d4b3]'
                }`}
              >
                <ChevronLeft className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span className="max-w-[112px] truncate">{prevShelf?.name}</span>
              </button>
              <span className="text-xs opacity-70 tabular-nums font-mono shrink-0">
                {activeIndex + 1} / {bookshelves.length}
              </span>
              <button
                type="button"
                onClick={goToNextShelf}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 h-11 sm:h-9 text-xs font-medium transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer min-w-0 ${
                  isLightRoom
                    ? 'bg-[#faf7f1]/90 border-[#241d16]/12 text-[#352b20]'
                    : 'bg-[#1c1611]/90 border-[#efe6d8]/12 text-[#e7d4b3]'
                }`}
              >
                <span className="max-w-[112px] truncate">{nextShelf?.name}</span>
                <ChevronRight className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              </button>
            </div>
          )}

          <p
            className={`text-xs pb-[max(1.5rem,env(safe-area-inset-bottom))] px-4 text-center sm:opacity-75 ${
              isLightRoom ? 'text-[#6c5d4c]' : 'text-[#96836c]'
            }`}
          >
            {phone && !showList && totalBooks > 0 && (
              <span className="ui-text-secondary">
                Tap a book for actions · Hold to reorder
                {bookshelf.compartments.length > 1 && (
                  <><br />Swipe the navigation bar to switch compartments</>
                )}
              </span>
            )}
            <span className="hidden sm:inline">
              Click any spine to inspect &middot; Right-click for quick pose &amp; status &middot; Drag to rearrange
            </span>
          </p>
        </main>
      )}

      {sharingShelf && (
        <ShareShelfDialog
          shelf={sharingShelf}
          showHoneypot={honeypotVisible}
          seasonalAccent={visibleSeasonalAccentId}
          onClose={() => setSharingShelf(null)}
        />
      )}

      {/* Modals & Drawers */}
      <BookRevealModal
        phone={phone}
        shelfBook={selectedShelfBook}
        bookshelf={bookshelf}
        allBookshelves={bookshelves}
        shelfBooks={orderedShelfBooks}
        onNavigateBook={(bookId) => setSelectedShelfBookId(bookId)}
        onClose={() => {
          setSelectedShelfBookId(null);
          if (phone && selectedShelfBook) locateBook(selectedShelfBook.id);
        }}
        onUpdateBook={updateShelfBook}
        onRemoveBook={removeShelfBook}
        onToast={pushToast}
      />

      <BookSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        bookshelf={bookshelf}
        allBookshelves={bookshelves}
        initialCompartmentId={targetCompartmentId}
        initialTab={searchInitialTab}
        phone={phone}
        scanner={scanner}
        onAddBook={async (payload, options) => {
          const added = await addBookToShelf(payload, options);
          if (phone) {
            setPhoneFilter(null);
            // Keep the first book of a multi-row scan in view when the review closes.
            setLocateRequest((pending) => pending ?? { bookId: added.id });
          }
          return added;
        }}
        onOpenCustomizer={() => {
          setSearchOpen(false);
          setCustomizerOpen(true);
        }}
        onToast={pushToast}
      />

      <LibrarySearchPalette
        open={libraryFindOpen}
        onClose={() => setLibraryFindOpen(false)}
        bookshelves={bookshelves}
        onShowOnShelf={(shelfId, sb) => {
          selectBookshelf(shelfId, true);
          setSelectedShelfBookId(null);
          locateBook(sb.id);
        }}
        onSelectResult={(shelfId, sb) => {
          selectBookshelf(shelfId, true);
          setSelectedShelfBookId(sb.id);
        }}
      />

      <ShelfCustomizerDrawer
        open={customizerOpen}
        onClose={() => setCustomizerOpen(false)}
        bookshelf={bookshelf}
        canDelete={bookshelves.length > 1}
        onUpdateMeta={(payload) => updateBookshelfMeta(payload, bookshelf.id)}
        onUpdateLayout={(levels) => updateLayout(levels, bookshelf.id)}
        onResetLayout={() => resetLayout(bookshelf.id)}
        onSortShelf={handleSortShelf}
        onDeleteShelf={() => deleteBookshelf(bookshelf.id)}
      />

      <CreateShelfModal
        open={createShelfOpen}
        onClose={() => setCreateShelfOpen(false)}
        onCreate={createBookshelf}
      />

      {user.isAdmin && (
        <AdminPanelModal
          open={adminPanelOpen}
          currentUser={user}
          onClose={() => setAdminPanelOpen(false)}
          onToast={pushToast}
        />
      )}

      <ToastRegion toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

function AppRouter() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#dfb86d]" />
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <BookshelfProvider>
      <LibraryWorkspace />
    </BookshelfProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}
