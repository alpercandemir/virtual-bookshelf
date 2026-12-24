import React, { useState } from 'react';
import {
  BookOpen,
  Camera,
  Command,
  LayoutGrid,
  BookMarked,
  LogOut,
  MoreHorizontal,
  Plus,
  Search,
  Share2,
  Shield,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import type { BookshelfDto, UserDto } from '@bookshelf/shared';
import { LibraryBackupActions } from './LibraryBackupActions';
import type { ShelfViewMode } from '../../context/BookshelfContext';
import { useBackToClose } from '../../utils/useBackToClose';

interface TopToolbarProps {
  user: UserDto;
  bookshelf: BookshelfDto;
  shelfCount: number;
  totalBooks: number;
  viewMode: ShelfViewMode;
  isLightRoom: boolean;
  onToggleViewMode: () => void;
  onOpenCreateShelf: () => void;
  onOpenLibraryFind: () => void;
  showScan: boolean;
  onOpenSearch: (tab?: 'search' | 'scan' | 'manual') => void;
  onOpenCustomizer: () => void;
  onLibraryRestore: () => Promise<void>;
  onToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
  onShareShelf: () => void;
  onSeedSamples: () => void;
  honeypotHidden?: boolean;
  onShowHoneypot?: () => void;
  seasonalAccentHiddenLabel?: string;
  onShowSeasonalAccent?: () => void;
  onOpenAdminPanel?: () => void;
  onLogout: () => void;
}

export function TopToolbar({
  user,
  bookshelf,
  shelfCount,
  totalBooks,
  viewMode,
  isLightRoom,
  onToggleViewMode,
  onOpenCreateShelf,
  onOpenLibraryFind,
  onOpenSearch,
  showScan,
  onOpenCustomizer,
  onLibraryRestore,
  onToast,
  onShareShelf,
  onSeedSamples,
  honeypotHidden = false,
  onShowHoneypot,
  seasonalAccentHiddenLabel,
  onShowSeasonalAccent,
  onOpenAdminPanel,
  onLogout,
}: TopToolbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  useBackToClose(menuOpen, () => setMenuOpen(false));

  const previewUrl = viewMode === 'single' ? `/v2?shelf=${encodeURIComponent(bookshelf.id)}` : '/v2';

  const motionClass =
    'transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c88a2b]/70';

  const chromeBtnClass = isLightRoom
    ? `border-[#241d16]/12 bg-[#faf7f1]/80 hover:bg-white hover:border-[#241d16]/22 text-[#241d16] shadow-[0_1px_2px_rgba(36,29,22,0.06)] ${motionClass}`
    : `border-[#efe6d8]/12 bg-[#1c1611]/80 hover:bg-[#271f18] hover:border-[#efe6d8]/22 text-[#efe6d8] ${motionClass}`;

  const primaryBtnClass = `bg-[#c88a2b] hover:bg-[#d49635] text-[#1a1107] font-medium shadow-[inset_0_1px_0_rgba(255,247,224,0.32)] ${motionClass}`;

  const iconToneClass = isLightRoom ? 'text-[#6c5d4c]' : 'text-[#a38e73]';

  const menuItemClass =
    'w-full flex items-center gap-2.5 px-3 py-2.5 sm:py-2 text-left text-sm sm:text-xs ui-text-secondary hover:bg-[#c88a2b]/12 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer';

  return (
    <header
      className={`relative z-30 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isLightRoom ? 'text-[#231d17]' : 'text-[#f6ead7]'
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-[max(1rem,env(safe-area-inset-top))] sm:pt-6 pb-2 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Quiet Gallery Wall Placard Typography */}
        <div className="@container min-w-0 flex-1">
          <div className="flex items-baseline gap-2 min-w-0">
            <h1 className="font-display text-xl sm:text-3xl font-medium max-sm:line-clamp-2 max-sm:break-words sm:truncate leading-tight">
              {viewMode === 'overview' ? 'All bookshelves' : bookshelf.name}
            </h1>
            {viewMode === 'single' && bookshelf.tag && (
              <span
                className={`hidden sm:inline-flex items-center rounded-md px-2 py-0.5 text-xs font-normal shrink-0 tabular-nums ${
                  isLightRoom
                    ? 'bg-[#241d16]/[0.06] text-[#5c4f40]'
                    : 'bg-[#efe6d8]/[0.08] text-[#cbb698]'
                }`}
              >
                {bookshelf.tag}
              </span>
            )}
          </div>
          <p
            className={`flex flex-wrap items-center gap-2 text-xs leading-5 mt-1 tabular-nums ${
              isLightRoom ? 'text-[#6c5d4c]' : 'text-[#a38e73]'
            }`}
          >
            <span className="hidden truncate @min-[12rem]:inline">
              {viewMode === 'overview'
                ? `${shelfCount} ${shelfCount === 1 ? 'bookshelf' : 'bookshelves'} in your gallery`
                : `${totalBooks} ${totalBooks === 1 ? 'volume' : 'volumes'} · ${bookshelf.visualTheme.replace('-', ' ')}`}
            </span>
            <span className="truncate @min-[12rem]:hidden">
              {viewMode === 'overview'
                ? `${shelfCount} ${shelfCount === 1 ? 'shelf' : 'shelves'}`
                : `${totalBooks} ${totalBooks === 1 ? 'book' : 'books'}`}
            </span>
            <a
              href={previewUrl}
              className={`hidden sm:inline shrink-0 -my-2 py-2 font-medium underline underline-offset-4 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isLightRoom
                  ? 'text-[#5b4628] hover:text-[#231d17]'
                  : 'text-[#dfb86d] hover:text-[#f6ead7]'
              }`}
            >
              V2 preview
            </a>
          </p>
        </div>

        {/* Right: Quiet Gallery Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Global Find in Library (⌘K) */}
          <button
            type="button"
            onClick={onOpenLibraryFind}
            data-testid="open-library-find-btn"
            title="Find a book in your library (⌘K)"
            aria-label="Find in my library"
            className={`inline-flex items-center justify-center gap-2 rounded-lg border text-xs font-medium w-11 h-11 sm:w-auto sm:h-9 sm:px-3 cursor-pointer whitespace-nowrap shrink-0 ${chromeBtnClass}`}
          >
            <Search className={`w-4 h-4 shrink-0 ${iconToneClass}`} strokeWidth={1.5} />
            <span className="hidden lg:inline">Find</span>
            <kbd className="hidden sm:md:inline-flex items-center gap-0.5 rounded border border-current/15 px-1.5 py-0.5 text-[11px] leading-none opacity-65 font-mono tabular-nums">
              <Command className="w-2.5 h-2.5" strokeWidth={1.5} />K
            </kbd>
          </button>

          {/* All Shelves Gallery Toggle */}
          <button
            type="button"
            onClick={onToggleViewMode}
            data-testid="toggle-all-shelves-btn"
            title={
              viewMode === 'overview'
                ? 'Return to single shelf view'
                : 'View all shelves together'
            }
            aria-label={
              viewMode === 'overview'
                ? 'Return to Single Shelf View'
                : `All Shelves (${shelfCount})`
            }
            className={`hidden sm:inline-flex items-center justify-center gap-2 rounded-lg border text-xs font-medium h-9 w-9 sm:w-auto sm:px-3 cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
              viewMode === 'overview'
                ? isLightRoom
                  ? `bg-[#241d16] border-[#241d16] text-[#faf5ec] ${motionClass}`
                  : `bg-[#efe6d8] border-[#efe6d8] text-[#1a130e] ${motionClass}`
                : chromeBtnClass
            }`}
          >
            <LayoutGrid
              className={`w-4 h-4 shrink-0 ${viewMode === 'overview' ? '' : iconToneClass}`}
              strokeWidth={1.5}
            />
            <span className="hidden sm:md:inline">
              {viewMode === 'overview' ? 'Single shelf' : `All shelves (${shelfCount})`}
            </span>
          </button>

          {viewMode === 'single' ? (
            <>
              <button
                type="button"
                onClick={() => onOpenSearch('search')}
                data-testid="open-search-btn"
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg text-xs h-11 sm:h-9 px-3 sm:px-4 cursor-pointer whitespace-nowrap shrink-0 ${primaryBtnClass}`}
              >
                <Plus className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span className="sm:hidden">Add</span>
                <span className="hidden sm:inline">Add book</span>
              </button>

              <button
                type="button"
                aria-label="Share shelf"
                title="Share shelf"
                onClick={onShareShelf}
                className={`hidden sm:inline-flex items-center justify-center rounded-lg border w-9 h-9 shrink-0 cursor-pointer ${chromeBtnClass}`}
              >
                <Share2 className={`w-4 h-4 shrink-0 ${iconToneClass}`} strokeWidth={1.5} />
              </button>

              <button
                type="button"
                onClick={onOpenCustomizer}
                data-testid="open-customizer-btn"
                aria-label="Customize bookshelf"
                className={`hidden sm:inline-flex items-center justify-center gap-2 rounded-lg border text-xs font-medium h-9 w-9 sm:w-auto sm:px-3 cursor-pointer whitespace-nowrap shrink-0 ${chromeBtnClass}`}
              >
                <SlidersHorizontal className={`w-4 h-4 shrink-0 ${iconToneClass}`} strokeWidth={1.5} />
                <span className="hidden sm:inline">Customize</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenCreateShelf}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg text-xs h-11 sm:h-9 px-3 sm:px-4 cursor-pointer whitespace-nowrap shrink-0 ${primaryBtnClass}`}
            >
              <Plus className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span className="sm:hidden">New</span>
              <span className="hidden sm:inline">New shelf</span>
            </button>
          )}

          {/* Account Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label={`Account menu for ${user.username}`}
              data-testid="account-menu-btn"
              className={`inline-flex items-center justify-center gap-2 rounded-lg border w-11 h-11 sm:w-auto sm:h-9 sm:px-3 text-xs font-medium cursor-pointer ${chromeBtnClass}`}
            >
              <User className={`hidden sm:block w-4 h-4 shrink-0 ${iconToneClass}`} strokeWidth={1.5} />
              <MoreHorizontal className="sm:hidden w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span className="hidden sm:md:inline max-w-[96px] truncate">
                {user.username}
              </span>
            </button>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setMenuOpen(false)}
                />
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 max-sm:max-h-[calc(100dvh-8rem)] max-sm:overflow-y-auto rounded-xl border ui-surface-panel shadow-[0_12px_28px_rgba(0,0,0,0.32)] py-1.5 z-50"
                >
                  <div className="px-3 py-2 border-b ui-surface-header">
                    <p className="text-xs ui-text-muted">
                      Signed in as
                    </p>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-sm font-medium ui-text-primary truncate">
                        {user.username}
                      </p>
                      {user.isAdmin && (
                        <span className="text-xs ui-text-muted shrink-0">
                          Admin
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="sm:hidden border-b ui-surface-header py-1">
                    {[
                      {
                        label: viewMode === 'single' ? 'All shelves' : 'Return to bookshelf',
                        action: onToggleViewMode,
                        Icon: LayoutGrid,
                      },
                      ...(viewMode === 'single'
                        ? [
                            ...(showScan ? [{
                              label: 'Scan shelf photo',
                              action: () => onOpenSearch('scan'),
                              Icon: Camera,
                            }] : []),
                            {
                              label: 'Customize bookshelf',
                              action: onOpenCustomizer,
                              Icon: SlidersHorizontal,
                            },
                            {
                              label: 'Share shelf',
                              action: onShareShelf,
                              Icon: Share2,
                            },
                          ]
                        : []),
                    ].map(({ label, action, Icon }) => (
                      <button
                        type="button"
                        key={label}
                        role="menuitem"
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left text-sm ui-text-primary hover:bg-[#c88a2b]/12 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer"
                        onClick={() => {
                          setMenuOpen(false);
                          action();
                        }}
                      >
                        <Icon className="w-4 h-4 shrink-0 ui-text-muted" strokeWidth={1.5} />
                        {label}
                      </button>
                    ))}
                    <a href={previewUrl} role="menuitem" className={menuItemClass}>
                      <BookMarked size={16} /> V2 preview
                    </a>
                  </div>
                  {totalBooks === 0 && viewMode === 'single' && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onSeedSamples();
                      }}
                      className={menuItemClass}
                    >
                      <BookOpen className="w-4 h-4 shrink-0 ui-text-muted" strokeWidth={1.5} />
                      Add classic editions
                    </button>
                  )}

                  {honeypotHidden && onShowHoneypot && viewMode === 'single' && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onShowHoneypot();
                      }}
                      className={menuItemClass}
                    >
                      <Plus className="w-4 h-4 shrink-0 ui-text-muted" strokeWidth={1.5} />
                      Show honeypot
                    </button>
                  )}

                  {seasonalAccentHiddenLabel && onShowSeasonalAccent && viewMode === 'single' && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onShowSeasonalAccent();
                      }}
                      className={menuItemClass}
                    >
                      <Plus className="w-4 h-4 shrink-0 ui-text-muted" strokeWidth={1.5} />
                      {seasonalAccentHiddenLabel}
                    </button>
                  )}

                  {user.isAdmin && onOpenAdminPanel && (
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="open-admin-panel-btn"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenAdminPanel();
                      }}
                      className={menuItemClass}
                    >
                      <Shield className="w-4 h-4 shrink-0 ui-text-muted" strokeWidth={1.5} />
                      Admin panel
                    </button>
                  )}

                  <LibraryBackupActions onRestore={onLibraryRestore} onToast={onToast} />
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="logout-btn"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 sm:py-2 text-left text-sm sm:text-xs transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                      isLightRoom
                        ? 'text-[#dc2626] hover:bg-[#dc2626]/10'
                        : 'text-[#e5484d] hover:bg-[#e5484d]/10'
                    }`}
                  >
                    <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                    Sign out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
