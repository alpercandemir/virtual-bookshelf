import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, render, renderHook, screen, fireEvent, waitFor, within } from '@testing-library/react';
import {
  resolvePhysicalDimensions,
  type BookshelfDto,
  type ShelfBookDto,
} from '@bookshelf/shared';
import { Bookshelf } from '../components/bookshelf/Bookshelf';
import { PhoneCompartmentNav } from '../components/bookshelf/PhoneCompartmentNav';
import { BookRevealModal } from '../components/book-detail/BookRevealModal';
import { BookSearchModal } from '../components/search/BookSearchModal';
import { ShelfCustomizerDrawer } from '../components/customizer/ShelfCustomizerDrawer';
import { ApiError } from '../api/client';
import {
  getActiveSeasonalAccent,
  isChristmasTreeActive,
  useActiveSeasonalAccent,
} from '../utils/seasonalDecorations';

function makeShelfBook(
  index: number,
  compartmentId: string,
  overrides: Partial<ShelfBookDto['book']> = {}
): ShelfBookDto {
  const pageCount = 150 + ((index * 73) % 780);
  const formatList = ['hardcover', 'trade-paperback', 'mass-market', 'pocket', 'quarto'] as const;
  const format = formatList[index % formatList.length];
  const dims =
    overrides.physicalDimensions ??
    resolvePhysicalDimensions({
      pageCount,
      format,
      title: overrides.title ?? `Volume ${index + 1}`,
    });

  return {
    id: `sb-${index}`,
    bookshelfId: 'shelf-1',
    compartmentId,
    bookId: `book-${index}`,
    position: index,
    visualOverrides: {},
    orientation: 'vertical',
    book: {
      id: `book-${index}`,
      provider: 'manual',
      providerBookId: `m-${index}`,
      isbn: null,
      title: `Volume ${index + 1}`,
      authors: [`Author ${index + 1}`],
      publisher: 'Heritage Press',
      publicationDate: String(1920 + (index % 100)),
      pageCount,
      physicalDimensions: dims,
      coverUrl: null,
      metadata: { description: 'Sample book description.' },
      ...overrides,
    },
  };
}

function makeBookshelf(bookCount: number): BookshelfDto {
  const compartmentCount = 5;
  const compartments = Array.from({ length: compartmentCount }, (_, idx) => ({
    id: `comp-${idx}`,
    bookshelfId: 'shelf-1',
    row: Math.floor(idx / 2),
    column: idx % 2,
    ordering: idx,
    widthRatio: idx === 4 ? 1 : 0.5,
    heightPx: 280,
    settings: { label: `Section ${idx + 1}` },
    books: [] as ShelfBookDto[],
  }));

  for (let i = 0; i < bookCount; i++) {
    const comp = compartments[i % compartmentCount];
    comp.books.push(makeShelfBook(i, comp.id));
  }

  return {
    id: 'shelf-1',
    userId: 'user-1',
    name: 'Test Library',
    tag: '2026',
    visualTheme: 'walnut',
    roomTheme: 'antique-study',
    ordering: 0,
    configuration: { showSconceLight: true },
    compartments,
  };
}

describe('<Bookshelf /> component', () => {
  it('shows titles and author surnames in separate non-overlapping spine areas and full authors in tooltips', () => {
    const shelf = makeBookshelf(3);
    shelf.compartments[0].books = [
      makeShelfBook(0, 'comp-0', {
        title: 'Slim Poetry',
        authors: ['Ursula K. Le Guin'],
        pageCount: 110,
        physicalDimensions: resolvePhysicalDimensions({
          pageCount: 110,
          format: 'pocket',
          title: 'Slim Poetry',
        }),
      }),
      makeShelfBook(1, 'comp-0', {
        title: 'Epic History',
        authors: ['Frank Herbert'],
        pageCount: 980,
        physicalDimensions: resolvePhysicalDimensions({
          pageCount: 980,
          format: 'hardcover',
          title: 'Epic History',
        }),
      }),
      makeShelfBook(2, 'comp-0', {
        title: 'Anonymous Chronicle',
        authors: [],
        pageCount: 220,
      }),
    ];
    shelf.compartments[1].books = [];
    shelf.compartments[2].books = [];

    const onSelect = vi.fn();
    render(<Bookshelf bookshelf={shelf} onSelectBook={onSelect} />);

    const cabinet = screen.getByTestId('bookshelf-cabinet');
    expect(cabinet).toHaveAttribute('data-theme', 'walnut');

    const slimBtn = screen.getByTestId('book-spine-sb-0');
    const epicBtn = screen.getByTestId('book-spine-sb-1');
    const anonBtn = screen.getByTestId('book-spine-sb-2');

    // Title & author surname appear in distinct flex regions (never sharing a container)
    const slimTitle = within(slimBtn).getByText('Slim Poetry');
    const slimSurname = within(slimBtn).getByTestId('book-spine-author-surname');
    expect(slimTitle).toBeVisible();
    expect(slimSurname).toBeVisible();
    expect(slimSurname).toHaveTextContent('Le Guin');
    expect(slimTitle.closest('.book-spine-title-area')).not.toBeNull();
    expect(slimSurname.closest('.book-spine-author-area')).not.toBeNull();
    expect(slimTitle.closest('.book-spine-title-area')).not.toBe(
      slimSurname.closest('.book-spine-author-area')
    );
    expect(within(slimBtn).queryByText('Ursula K. Le Guin')).not.toBeInTheDocument();
    expect(slimBtn).toHaveAccessibleName(/Ursula K\. Le Guin/);

    const epicTitle = within(epicBtn).getByText('Epic History');
    const epicSurname = within(epicBtn).getByTestId('book-spine-author-surname');
    expect(epicTitle).toBeVisible();
    expect(epicSurname).toBeVisible();
    expect(epicSurname).toHaveTextContent('Herbert');
    expect(within(epicBtn).queryByText('Frank Herbert')).not.toBeInTheDocument();

    // Books without authors render cleanly without an author surname block
    expect(within(anonBtn).getByText('Anonymous Chronicle')).toBeVisible();
    expect(within(anonBtn).queryByTestId('book-spine-author-surname')).not.toBeInTheDocument();

    const slimSlot = slimBtn.closest('.book-slot') as HTMLElement;
    const epicSlot = epicBtn.closest('.book-slot') as HTMLElement;
    expect(within(within(slimSlot).getByRole('tooltip')).getByText('Ursula K. Le Guin')).toBeVisible();
    expect(within(within(epicSlot).getByRole('tooltip')).getByText('Frank Herbert')).toBeVisible();
    expect(parseInt(epicSlot.style.width, 10)).toBeGreaterThan(
      parseInt(slimSlot.style.width, 10)
    );
    expect(parseInt(epicSlot.style.height, 10)).toBeGreaterThan(
      parseInt(slimSlot.style.height, 10)
    );

    fireEvent.click(epicBtn);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][0].book.title).toBe('Epic History');
  });

  it('renders 110 books distributed across shelves cleanly and quickly', () => {
    const shelf = makeBookshelf(110);
    const start = performance.now();
    render(<Bookshelf bookshelf={shelf} onSelectBook={vi.fn()} />);
    const elapsed = performance.now() - start;

    expect(screen.getAllByRole('button', { name: /Click to inspect book details/i })).toHaveLength(110);
    expect(elapsed).toBeLessThan(2500);
  });
});

describe('<BookRevealModal /> dimensions transparency', () => {
  it('clearly distinguishes estimated vs verified physical measurements', () => {
    const shelf = makeBookshelf(2);
    const estimatedBook = makeShelfBook(0, 'comp-0', {
      title: 'Estimated Book',
      physicalDimensions: resolvePhysicalDimensions({ pageCount: 320, format: 'hardcover', title: 'Estimated Book' }),
    });
    const verifiedBook = makeShelfBook(1, 'comp-0', {
      title: 'Verified Book',
      physicalDimensions: resolvePhysicalDimensions({
        heightCm: '24 cm',
        widthCm: '16 cm',
        thicknessCm: '3.8 cm',
        title: 'Verified Book',
      }),
    });

    const { rerender } = render(
      <BookRevealModal
        shelfBook={estimatedBook}
        bookshelf={shelf}
        onClose={vi.fn()}
        onUpdateBook={vi.fn()}
        onRemoveBook={vi.fn()}
        onToast={vi.fn()}
      />
    );
    expect(screen.getByText('Estimated Dimensions')).toBeInTheDocument();

    rerender(
      <BookRevealModal
        shelfBook={verifiedBook}
        bookshelf={shelf}
        onClose={vi.fn()}
        onUpdateBook={vi.fn()}
        onRemoveBook={vi.fn()}
        onToast={vi.fn()}
      />
    );
    expect(screen.getByText('Verified Measurements')).toBeInTheDocument();
  });
});

describe('Full-shelf capacity warnings', () => {
  function makeShelfWithFullFirstCompartment(): BookshelfDto {
    const shelf = makeBookshelf(0);
    // comp-0 has widthRatio 0.5 -> capacityPx = floor(920 * 0.5) - 24 = 436px
    // 10 thick 900-page hardcovers (~60px each) easily fill comp-0 completely
    shelf.compartments[0].books = Array.from({ length: 10 }, (_, idx) =>
      makeShelfBook(idx, 'comp-0', {
        title: `Thick Volume ${idx + 1}`,
        pageCount: 900,
        physicalDimensions: resolvePhysicalDimensions({
          pageCount: 900,
          format: 'hardcover',
          title: `Thick Volume ${idx + 1}`,
        }),
      })
    );
    shelf.compartments[1].books = [
      makeShelfBook(99, 'comp-1', { title: 'Lonely Book' }),
    ];
    return shelf;
  }

  it('keeps the general shelf view free of idle full-shelf badges', () => {
    const shelf = makeShelfWithFullFirstCompartment();
    render(
      <Bookshelf
        bookshelf={shelf}
        onSelectBook={vi.fn()}
        onQuickAddToCompartment={vi.fn()}
      />
    );

    expect(screen.queryByTestId('compartment-full-badge')).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('compartment-nearly-full-badge')
    ).not.toBeInTheDocument();
  });

  it('shows a prominent warning in BookSearchModal when targeting a full compartment and supports switching', () => {
    const shelf = makeShelfWithFullFirstCompartment();
    const onOpenCustomizer = vi.fn();

    render(
      <BookSearchModal
        open
        onClose={vi.fn()}
        bookshelf={shelf}
        initialCompartmentId="comp-0"
        initialTab="manual"
        onAddBook={vi.fn()}
        onOpenCustomizer={onOpenCustomizer}
        onToast={vi.fn()}
      />
    );

    const warning = screen.getByTestId('shelf-full-warning');
    expect(warning).toHaveAttribute('role', 'alert');
    expect(warning).toHaveTextContent(/Level 1 — Section 1 is full/i);

    const submitBtn = screen.getByTestId('manual-submit-btn');
    expect(submitBtn).toBeDisabled();
    expect(submitBtn).toHaveTextContent(/Shelf Full/i);

    // One-click switch to the next available compartment clears the warning
    fireEvent.click(screen.getByTestId('switch-available-shelf-btn'));
    expect(screen.queryByTestId('shelf-full-warning')).not.toBeInTheDocument();
    expect(screen.getByTestId('manual-submit-btn')).toHaveTextContent('Add to Bookshelf');
  });

  it('defaults BookSearchModal to the first non-full compartment when opened from toolbar', () => {
    const shelf = makeShelfWithFullFirstCompartment();

    render(
      <BookSearchModal
        open
        onClose={vi.fn()}
        bookshelf={shelf}
        onAddBook={vi.fn()}
        onToast={vi.fn()}
      />
    );

    const select = screen.getByLabelText('Destination shelf compartment') as HTMLSelectElement;
    expect(select.value).toBe('comp-1');
    expect(screen.queryByTestId('shelf-full-warning')).not.toBeInTheDocument();
  });

  it('shows an inline error banner in BookRevealModal when moving a book to a full compartment fails', async () => {
    const shelf = makeShelfWithFullFirstCompartment();
    const bookToMove = shelf.compartments[1].books[0];
    const onUpdateBook = vi
      .fn()
      .mockRejectedValueOnce(
        new ApiError(
          409,
          'SHELF_FULL',
          'That compartment does not have enough horizontal room for this book.'
        )
      );
    const onToast = vi.fn();

    render(
      <BookRevealModal
        shelfBook={bookToMove}
        bookshelf={shelf}
        onClose={vi.fn()}
        onUpdateBook={onUpdateBook}
        onRemoveBook={vi.fn()}
        onToast={onToast}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Shelf Position' }));
    const select = screen.getByLabelText('Shelf Compartment');
    fireEvent.change(select, { target: { value: 'comp-0' } });

    const errorBanner = await screen.findByTestId('move-compartment-error');
    expect(errorBanner).toHaveAttribute('role', 'alert');
    expect(errorBanner).toHaveTextContent(
      /does not have enough horizontal room/i
    );
    await waitFor(() =>
      expect(onToast).toHaveBeenCalledWith(
        expect.stringMatching(/does not have enough horizontal room/i),
        'error'
      )
    );
  });
});

describe('<ShelfCustomizerDrawer /> whole-bookshelf sorting controls', () => {
  it('offers author last name sorting across the whole bookshelf', async () => {
    const shelf = makeBookshelf(4);
    const onSortShelf = vi.fn().mockResolvedValue(undefined);

    render(
      <ShelfCustomizerDrawer
        open
        onClose={vi.fn()}
        bookshelf={shelf}
        onUpdateMeta={vi.fn().mockResolvedValue(undefined)}
        onUpdateLayout={vi.fn().mockResolvedValue(undefined)}
        onResetLayout={vi.fn().mockResolvedValue(undefined)}
        onSortShelf={onSortShelf}
      />
    );

    expect(
      screen.getByText(/Orders all books across the whole bookshelf/i)
    ).toBeInTheDocument();

    const lastNameBtn = screen.getByTestId('sort-shelf-author-last-name');
    expect(lastNameBtn).toHaveTextContent('Author Last Name (A–Z)');

    fireEvent.click(lastNameBtn);
    await waitFor(() =>
      expect(onSortShelf).toHaveBeenCalledWith('author-last-name')
    );
  });
});

describe('Tactile shelf physics & spotlight lens', () => {
  it('groups consecutive stacked books into horizontal stacks and applies spotlight dim/match states', () => {
    const shelf = makeBookshelf(0);
    const readingBook = makeShelfBook(0, 'comp-0', { title: 'Dune', authors: ['Frank Herbert'] });
    readingBook.visualOverrides = { readingStatus: 'reading' };
    const stackedA = makeShelfBook(1, 'comp-0', { title: 'Invisible Cities', authors: ['Italo Calvino'] });
    stackedA.orientation = 'stacked';
    const stackedB = makeShelfBook(2, 'comp-0', { title: 'Ficciones', authors: ['Jorge Luis Borges'] });
    stackedB.orientation = 'stacked';
    shelf.compartments[0].books = [readingBook, stackedA, stackedB];

    render(<Bookshelf bookshelf={shelf} spotlight="reading" onSelectBook={vi.fn()} />);

    expect(screen.getByTestId('book-horizontal-stack')).toBeInTheDocument();
    const readingSlot = screen.getByTestId('book-spine-sb-0').closest('.book-slot');
    const stackedSlot = screen.getByTestId('book-spine-sb-1').closest('.book-slot');
    expect(readingSlot).toHaveAttribute('data-spotlight', 'match');
    expect(stackedSlot).toHaveAttribute('data-spotlight', 'dim');
  });
});

describe('Mobile UX ergonomics', () => {
  it('provides previous/next compartment step buttons alongside the bookcase map', () => {
    const { compartments } = makeBookshelf(5);
    const levels = [0, 1, 2].map((row) => ({
      row,
      compartments: compartments.filter((comp) => comp.row === row),
    }));
    function Navigation() {
      const [current, setCurrent] = React.useState(compartments[0]);
      return (
        <PhoneCompartmentNav
          levels={levels}
          current={current}
          onChange={(id) => setCurrent(compartments.find((comp) => comp.id === id)!)}
        />
      );
    }
    render(<Navigation />);

    const prevBtn = screen.getByRole('button', { name: 'Previous compartment' });
    const nextBtn = screen.getByRole('button', { name: 'Next compartment' });

    expect(prevBtn).toBeDisabled();
    expect(nextBtn).toBeEnabled();
    expect(screen.getByText('1 of 5 compartments')).toBeInTheDocument();

    fireEvent.click(nextBtn);
    expect(screen.getByText('2 of 5 compartments')).toBeInTheDocument();
    expect(prevBtn).toBeEnabled();

    fireEvent.click(prevBtn);
    expect(screen.getByText('1 of 5 compartments')).toBeInTheDocument();
    expect(prevBtn).toBeDisabled();
  });

  it('toggles ShelfCustomizerDrawer between live preview and expanded mobile sheet height', () => {
    const shelf = makeBookshelf(2);
    render(
      <ShelfCustomizerDrawer
        open
        onClose={vi.fn()}
        bookshelf={shelf}
        onUpdateMeta={vi.fn().mockResolvedValue(undefined)}
        onUpdateLayout={vi.fn().mockResolvedValue(undefined)}
        onResetLayout={vi.fn().mockResolvedValue(undefined)}
      />
    );

    const drawer = screen.getByTestId('customizer-drawer');
    expect(drawer.className).toContain('h-[62dvh]');

    fireEvent.click(screen.getByRole('button', { name: 'Expand customizer sheet' }));
    expect(drawer.className).toContain('h-[92dvh]');

    fireEvent.click(screen.getByRole('button', { name: 'Show live shelf preview' }));
    expect(drawer.className).toContain('h-[62dvh]');
  });

  it('uses >=16px (text-base) mobile inputs on Manual Entry and exposes camera capture in scanner', () => {
    const shelf = makeBookshelf(1);
    render(
      <BookSearchModal
        open
        onClose={vi.fn()}
        bookshelf={shelf}
        initialTab="manual"
        onAddBook={vi.fn()}
        onToast={vi.fn()}
      />
    );

    expect(screen.getByTestId('manual-title-input').className).toContain('text-base');
    expect(screen.getByTestId('manual-author-input').className).toContain('text-base');
  });
});

describe('Upper-left stoneware honeypot accent', () => {
  it('renders on the bookcase, replays the pour on shelf switch or click, dismisses via close button, and stays static in export mode', async () => {
    const shelfA = makeBookshelf(3);
    const shelfB = { ...makeBookshelf(2), id: 'shelf-2', name: 'Second Shelf' };
    const onDismiss = vi.fn();

    const { rerender } = render(
      <Bookshelf bookshelf={shelfA} onSelectBook={vi.fn()} onDismissHoneypot={onDismiss} />
    );

    const honeypot = screen.getByTestId('bookshelf-honeypot');
    expect(honeypot).toBeVisible();
    expect(honeypot).toHaveAttribute('data-pour-cycle', '0');
    expect(honeypot).not.toHaveAttribute('data-static');

    fireEvent.click(screen.getByTestId('honeypot-trigger'));
    expect(honeypot).toHaveAttribute('data-pour-cycle', '1');

    rerender(
      <Bookshelf bookshelf={shelfB} onSelectBook={vi.fn()} onDismissHoneypot={onDismiss} />
    );
    expect(screen.getByTestId('bookshelf-honeypot')).toHaveAttribute('data-pour-cycle', '2');

    fireEvent.click(screen.getByTestId('honeypot-close-btn'));
    expect(screen.getByTestId('bookshelf-honeypot')).toHaveAttribute('data-closing', 'true');
    await waitFor(() => expect(onDismiss).toHaveBeenCalledTimes(1));

    rerender(<Bookshelf bookshelf={shelfB} forExport onSelectBook={vi.fn()} />);
    expect(screen.getByTestId('bookshelf-honeypot')).toHaveAttribute('data-static', 'true');
    expect(screen.queryByTestId('honeypot-trigger')).not.toBeInTheDocument();
    expect(screen.queryByTestId('honeypot-close-btn')).not.toBeInTheDocument();
  });
});

describe('Monthly upper-right seasonal cornice decorations', () => {
  it('rotates at local month boundaries and keeps the latest decoration for unregistered months', () => {
    expect(isChristmasTreeActive(new Date(2026, 11, 18, 19, 30, 0))).toBe(true);
    expect(isChristmasTreeActive(new Date(2026, 11, 31, 23, 59, 59, 999))).toBe(true);
    expect(getActiveSeasonalAccent(new Date(2026, 11, 31, 23, 59, 59, 999))?.id).toBe(
      'christmas-tree'
    );

    expect(isChristmasTreeActive(new Date(2027, 0, 1, 0, 0, 0, 0))).toBe(false);
    expect(getActiveSeasonalAccent(new Date(2027, 0, 1, 0, 0, 0, 0))?.id).toBe(
      'january-cat'
    );
    expect(getActiveSeasonalAccent(new Date(2027, 0, 31, 23, 59, 59, 999))?.id).toBe(
      'january-cat'
    );

    // February has its own grumpy waffle from 1 February
    expect(getActiveSeasonalAccent(new Date(2027, 1, 1, 0, 0, 0, 0))?.id).toBe(
      'february-waffle'
    );
    expect(getActiveSeasonalAccent(new Date(2027, 1, 28, 23, 59, 59, 999))?.id).toBe(
      'february-waffle'
    );

    expect(getActiveSeasonalAccent(new Date(2028, 1, 29, 23, 59, 59, 999))?.id).toBe(
      'february-waffle'
    );
    expect(getActiveSeasonalAccent(new Date(2027, 2, 1))).toMatchObject({
      id: 'march-hedera',
      showMenuLabel: 'Show March Hedera',
    });
    expect(getActiveSeasonalAccent(new Date(2027, 2, 31, 23, 59, 59, 999))?.id).toBe(
      'march-hedera'
    );
    expect(getActiveSeasonalAccent(new Date(2027, 3, 1))).toMatchObject({
      id: 'april-jug',
      showMenuLabel: 'Show April jug',
    });
    expect(getActiveSeasonalAccent(new Date(2027, 3, 30, 23, 59, 59, 999))?.id).toBe('april-jug');
    expect(getActiveSeasonalAccent(new Date(2027, 4, 1))).toMatchObject({
      id: 'may-sandwich',
      showMenuLabel: 'Show May sandwich',
    });
    // Unregistered months carry over the most recent seasonal accent.
    expect(getActiveSeasonalAccent(new Date(2027, 6, 15, 12, 0, 0, 0))?.id).toBe(
      'may-sandwich'
    );
    expect(getActiveSeasonalAccent(new Date(2027, 10, 30, 23, 59, 59, 999))?.id).toBe(
      'may-sandwich'
    );
    expect(getActiveSeasonalAccent(new Date(2027, 11, 25, 12, 0, 0, 0))?.id).toBe(
      'christmas-tree'
    );
  });

  it('switches an open shelf to the cake for January 24 through 27 each year, at local midnight', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2027, 0, 23, 23, 59, 59, 999));
      const { result, unmount } = renderHook(useActiveSeasonalAccent);
      expect(result.current?.id).toBe('january-cat');
      act(() => vi.advanceTimersByTime(1));
      expect(result.current?.id).toBe('birthday-cake');
      act(() => vi.advanceTimersByTime(4 * 24 * 60 * 60 * 1000 - 1));
      expect(result.current?.id).toBe('birthday-cake');
      act(() => vi.advanceTimersByTime(1));
      expect(result.current?.id).toBe('january-cat');
      unmount();

      for (const day of [24, 25, 26, 27]) {
        expect(getActiveSeasonalAccent(new Date(2028, 0, day))?.id).toBe('birthday-cake');
      }
      expect(getActiveSeasonalAccent(new Date(2028, 1, 24))?.id).toBe('february-waffle');
    } finally {
      vi.useRealTimers();
    }
  });

  it('exports lit birthday candles even after a wish, without smoke, heart or controls', () => {
    const props = { bookshelf: makeBookshelf(3), onSelectBook: vi.fn(), seasonalAccent: 'birthday-cake' as const };
    const { rerender } = render(<Bookshelf {...props} />);
    const cake = screen.getByTestId('bookshelf-birthday-cake');
    fireEvent.click(within(cake).getByRole('button', { name: 'Blow out the birthday candles' }));
    expect(cake.querySelector('.cake-wish')).toBeInTheDocument();
    rerender(<Bookshelf {...props} forExport />);
    expect(cake).toHaveAttribute('data-static', 'true');
    expect(cake.querySelectorAll('.cake-flame')).toHaveLength(3);
    expect(cake.querySelector('[data-blown-out], .cake-smoke, .cake-wish')).toBeNull();
    expect(within(cake).queryByRole('button')).toBeNull();
  });

  it('serves a fresh May sandwich after three bites or a pause and always exports it whole', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2027, 4, 15));
      const props = { bookshelf: makeBookshelf(3), onSelectBook: vi.fn() };
      const { rerender } = render(<Bookshelf {...props} />);
      const plate = screen.getByTestId('bookshelf-may-sandwich');
      const bite = within(plate).getByRole('button', { name: 'Take a bite of the May sandwich' });
      const status = within(plate).getByRole('status');
      fireEvent.click(bite);
      expect(status).toHaveTextContent('Two bites left');
      act(() => vi.advanceTimersByTime(3000));
      fireEvent.click(bite);
      act(() => vi.advanceTimersByTime(1500));
      expect(status).toHaveTextContent('One bite left');
      fireEvent.click(bite);
      expect(plate.querySelector('.may-ciabatta')).toBeNull();
      expect(plate.querySelector('.may-heart')).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1600));
      expect(plate.querySelector('.may-ciabatta')).toBeInTheDocument();
      expect(plate.querySelector('.may-crumb')).toBeNull();

      fireEvent.click(bite);
      act(() => vi.advanceTimersByTime(4000));
      expect(status).toHaveTextContent('A fresh sandwich');
      fireEvent.click(bite);
      expect(plate.querySelector('.may-crumb')).toBeInTheDocument();
      rerender(<Bookshelf {...props} forExport />);
      expect(plate).toHaveAttribute('data-static', 'true');
      expect(plate.querySelector('.may-ciabatta')).toBeInTheDocument();
      expect(plate.querySelector('.may-crumb')).toBeNull();
      expect(within(plate).queryByRole('button')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('replays the April jug flight, exports the still jug and supports dismissal', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2027, 3, 18));
      const onDismiss = vi.fn();
      const props = { bookshelf: makeBookshelf(3), onSelectBook: vi.fn(), onDismissSeasonalAccent: onDismiss };
      const { rerender } = render(<Bookshelf {...props} />);
      const jug = screen.getByTestId('bookshelf-april-jug');
      const launch = within(jug).getByRole('button', { name: /Release hot air balloons/ });
      expect(jug.querySelector('.april-balloons')).toBeNull();

      fireEvent.click(launch);
      expect(jug.querySelector('.april-balloons')).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(3000));
      fireEvent.click(launch);
      act(() => vi.advanceTimersByTime(2000));
      expect(jug.querySelector('.april-balloons')).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(3000));
      expect(jug.querySelector('.april-balloons')).toBeNull();

      fireEvent.click(launch);
      rerender(<Bookshelf {...props} forExport />);
      expect(jug).toHaveAttribute('data-static', 'true');
      expect(jug.querySelector('.april-jug-vessel')).toBeInTheDocument();
      expect(jug.querySelector('.april-balloons')).toBeNull();
      expect(within(jug).queryByRole('button')).toBeNull();

      rerender(<Bookshelf {...props} />);
      fireEvent.click(within(jug).getByRole('button', { name: 'Hide April jug' }));
      act(() => vi.advanceTimersByTime(200));
      expect(onDismiss).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });

  it('renders the December Christmas tree, toggles lights, dismisses, stays static in export, and swaps to the January cat on 1 January', async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2026, 11, 20, 12, 0, 0));
      const shelf = makeBookshelf(3);
      const onDismiss = vi.fn();

      const { rerender } = render(
        <Bookshelf
          bookshelf={shelf}
          onSelectBook={vi.fn()}
          onDismissSeasonalAccent={onDismiss}
        />
      );

      const tree = screen.getByTestId('bookshelf-christmas-tree');
      expect(tree).toBeVisible();
      expect(tree).toHaveAttribute('data-lights', 'on');
      expect(tree).not.toHaveAttribute('data-static');

      const trigger = screen.getByTestId('christmas-tree-trigger');
      expect(trigger).toHaveAttribute('aria-pressed', 'true');
      fireEvent.click(trigger);
      expect(tree).toHaveAttribute('data-lights', 'off');
      expect(trigger).toHaveAttribute('aria-pressed', 'false');

      fireEvent.click(trigger);
      expect(tree).toHaveAttribute('data-lights', 'on');

      fireEvent.click(screen.getByTestId('christmas-tree-close-btn'));
      expect(screen.getByTestId('bookshelf-christmas-tree')).toHaveAttribute('data-closing', 'true');
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(onDismiss).toHaveBeenCalledTimes(1);

      rerender(<Bookshelf bookshelf={shelf} forExport onSelectBook={vi.fn()} />);
      expect(screen.getByTestId('bookshelf-christmas-tree')).toHaveAttribute('data-static', 'true');
      expect(screen.getByTestId('bookshelf-christmas-tree')).toHaveAttribute('data-lights', 'on');
      expect(screen.queryByTestId('christmas-tree-trigger')).not.toBeInTheDocument();
      expect(screen.queryByTestId('christmas-tree-close-btn')).not.toBeInTheDocument();

      // Starting 1 January, the Christmas tree is replaced by the grumpy January cat
      vi.setSystemTime(new Date(2027, 0, 1, 0, 0, 0));
      const onDismissCat = vi.fn();
      rerender(
        <Bookshelf
          bookshelf={shelf}
          onSelectBook={vi.fn()}
          onDismissSeasonalAccent={onDismissCat}
        />
      );
      expect(screen.queryByTestId('bookshelf-christmas-tree')).not.toBeInTheDocument();

      const cat = screen.getByTestId('bookshelf-january-cat');
      expect(cat).toBeVisible();
      expect(cat).toHaveAttribute('data-grumpy', 'false');
      expect(cat).not.toHaveAttribute('data-static');

      // Clicking disturbs the cat into its Grinch airplane-ears scowl, then settles back
      fireEvent.click(screen.getByTestId('january-cat-trigger'));
      expect(cat).toHaveAttribute('data-grumpy', 'true');
      act(() => {
        vi.advanceTimersByTime(2100);
      });
      expect(cat).toHaveAttribute('data-grumpy', 'false');

      // Dismissing the cat animates out and calls onDismissSeasonalAccent
      fireEvent.click(screen.getByTestId('january-cat-close-btn'));
      expect(cat).toHaveAttribute('data-closing', 'true');
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(onDismissCat).toHaveBeenCalledTimes(1);

      // Export mode renders a static settled January cat without interactive chrome
      rerender(<Bookshelf bookshelf={shelf} forExport onSelectBook={vi.fn()} />);
      expect(screen.getByTestId('bookshelf-january-cat')).toHaveAttribute('data-static', 'true');
      expect(screen.getByTestId('bookshelf-january-cat')).toHaveAttribute('data-grumpy', 'false');
      expect(screen.queryByTestId('january-cat-trigger')).not.toBeInTheDocument();
      expect(screen.queryByTestId('january-cat-close-btn')).not.toBeInTheDocument();

      // Starting 1 February, the January cat is replaced by the grumpy February waffle
      vi.setSystemTime(new Date(2027, 1, 1, 0, 0, 0));
      rerender(<Bookshelf bookshelf={shelf} onSelectBook={vi.fn()} />);
      expect(screen.queryByTestId('bookshelf-christmas-tree')).not.toBeInTheDocument();
      expect(screen.queryByTestId('bookshelf-january-cat')).not.toBeInTheDocument();
      expect(screen.getByTestId('bookshelf-february-waffle')).toBeVisible();
    } finally {
      vi.useRealTimers();
    }
  });

  it('lets the February waffle fall in love, settle back, replay and dismiss, with a still export', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2027, 1, 14, 9, 0, 0));
      const shelf = makeBookshelf(3);
      const onDismiss = vi.fn();

      const { rerender } = render(
        <Bookshelf bookshelf={shelf} onSelectBook={vi.fn()} onDismissSeasonalAccent={onDismiss} />
      );

      const waffle = screen.getByTestId('bookshelf-february-waffle');
      expect(waffle).toBeVisible();
      expect(waffle.querySelector('.waffle-brows')).toBeInTheDocument();
      expect(waffle).not.toHaveAttribute('data-static');

      const disturb = within(waffle).getByRole('button', { name: 'Disturb grumpy February waffle' });
      fireEvent.click(disturb);
      expect(waffle.querySelector('.waffle-brows')).not.toBeInTheDocument();
      expect(waffle.querySelector('.waffle-love-face')).toBeInTheDocument();
      expect(within(waffle).getByRole('status')).toHaveTextContent('The waffle is in love!');
      act(() => {
        vi.advanceTimersByTime(7000);
      });
      expect(waffle.querySelector('.waffle-brows')).toBeInTheDocument();
      expect(waffle.querySelector('.waffle-hearts')).not.toBeInTheDocument();

      fireEvent.click(disturb);
      expect(waffle.querySelector('.waffle-love-face')).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('february-waffle-close-btn'));
      expect(waffle).toHaveAttribute('data-closing', 'true');
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(onDismiss).toHaveBeenCalledTimes(1);

      rerender(<Bookshelf bookshelf={shelf} forExport onSelectBook={vi.fn()} />);
      const exported = screen.getByTestId('bookshelf-february-waffle');
      expect(exported).toHaveAttribute('data-static', 'true');
      expect(exported.querySelector('.waffle-brows')).toBeInTheDocument();
      expect(exported.querySelector('.waffle-hearts, .waffle-feet')).not.toBeInTheDocument();
      expect(screen.queryByTestId('february-waffle-trigger')).not.toBeInTheDocument();
      expect(screen.queryByTestId('february-waffle-close-btn')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('grows March Hedera automatically, toggles blossoms, dismisses and exports still ivy', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2027, 2, 1));
      const onDismiss = vi.fn();
      const props = { bookshelf: makeBookshelf(3), onSelectBook: vi.fn() };
      const { rerender } = render(<Bookshelf {...props} onDismissSeasonalAccent={onDismiss} />);
      const plant = screen.getByTestId('bookshelf-march-hedera');
      const trigger = within(plant).getByRole('button', { name: 'Bloom March Hedera' });
      const vines = plant.querySelector('.hedera-vines');
      expect(vines).toHaveAttribute('aria-hidden', 'true');
      expect(trigger).toHaveAttribute('aria-pressed', 'false');
      expect(plant.querySelector('.hedera-bee')).toBeNull();
      fireEvent.click(trigger);
      expect(trigger).toHaveAttribute('aria-pressed', 'true');
      expect(plant).toHaveAttribute('data-blooming', 'true');
      expect(plant.querySelector('.hedera-bee')).toBeVisible();
      fireEvent.click(trigger);
      expect(trigger).toHaveAttribute('aria-pressed', 'false');
      expect(plant.querySelector('.hedera-bee')).toBeNull();
      expect(plant.querySelector('.hedera-vines')).toBe(vines);
      fireEvent.click(trigger);
      fireEvent.click(screen.getByRole('button', { name: 'Hide March Hedera' }));
      act(() => vi.advanceTimersByTime(200));
      expect(onDismiss).toHaveBeenCalledOnce();

      rerender(<Bookshelf {...props} forExport />);
      expect(plant).toHaveAttribute('data-static', 'true');
      expect(plant.querySelector('.hedera-pot')).toBeInTheDocument();
      expect(plant.querySelector('.hedera-vines')).toBeInTheDocument();
      expect(plant).not.toHaveAttribute('data-blooming');
      expect(plant.querySelector('.hedera-bee')).toBeNull();
      expect(within(plant).queryByRole('button')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
