import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import type { BookshelfDto, UserDto } from '@bookshelf/shared';
import { ApiError, api } from '../api/client';
import {
  capitalize,
  compartmentName,
  metres,
  orderedCompartments,
  roman,
  statsOf,
  volumesOf,
  volumesProse,
  words,
  type Lens,
  type ShelfStats,
  type Volume,
} from './lib';
import { Plate } from './components/Plate';
import { Register } from './components/Register';
import { Spread } from './components/Spread';
import { IndexOverlay } from './components/IndexOverlay';
import { ContentsOverlay } from './components/ContentsOverlay';
import './v2.css';

/*
 * v2 — "The Library, typeset".
 * A read-only second edition served at /v2. It only ever reads from the API
 * (plus signing in); every change still happens in the classic edition at "/".
 */

const FONT_HREF =
  'https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400..700;1,400..700&display=swap';

type Lamp = 'day' | 'night';

/* ------------------------------------------------------------------ */
/* Document chrome, lamp, session, data                                */
/* ------------------------------------------------------------------ */

function useDocumentChrome(lamp: Lamp) {
  useEffect(() => {
    if (!document.querySelector('link[data-v2-font]')) {
      const preconnect = document.createElement('link');
      preconnect.rel = 'preconnect';
      preconnect.href = 'https://fonts.gstatic.com';
      preconnect.crossOrigin = '';
      document.head.appendChild(preconnect);
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = FONT_HREF;
      link.dataset.v2Font = 'true';
      document.head.appendChild(link);
    }
    document.body.classList.add('v2-body');
    document.title = 'The Library · second edition';
    return () => {
      document.body.classList.remove('v2-body');
    };
  }, []);

  useEffect(() => {
    document.body.dataset.lamp = lamp;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', lamp === 'night' ? '#141311' : '#f3f0e8');
  }, [lamp]);
}

function useLamp(): [Lamp, () => void] {
  const [lamp, setLamp] = useState<Lamp>(() => {
    const saved = window.localStorage.getItem('v2-lamp');
    if (saved === 'day' || saved === 'night') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day';
  });
  const toggle = useCallback(() => {
    withTransition(() =>
      setLamp((l) => {
        const next = l === 'day' ? 'night' : 'day';
        window.localStorage.setItem('v2-lamp', next);
        return next;
      })
    );
  }, []);
  return [lamp, toggle];
}

function useSession() {
  const [user, setUser] = useState<UserDto | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api
      .me()
      .then((r) => setUser(r.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);
  const login = useCallback(async (username: string, password: string) => {
    const r = await api.login({ username, password });
    setUser(r.user);
  }, []);
  return { user, loading, login };
}

/** Read-only: fetches shelves, and re-reads them when the tab regains focus. */
function useShelves() {
  const [shelves, setShelves] = useState<BookshelfDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    api
      .getBookshelves()
      .then((r) => {
        setShelves(r.bookshelves);
        setError(null);
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : 'The library could not be opened.'));
  }, []);
  useEffect(() => {
    load();
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [load]);
  return { shelves, error, reload: load };
}

function usePlateScale(): number {
  const pick = () => {
    const w = window.innerWidth;
    if (w < 560) return 0.8;
    if (w < 900) return 0.95;
    if (w < 1280) return 1.08;
    return 1.2;
  };
  const [scale, setScale] = useState(pick);
  useEffect(() => {
    const onResize = () => setScale(pick());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return scale;
}

function useScrolled(threshold = 200): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [threshold]);
  return scrolled;
}

function withTransition(update: () => void) {
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => {
      ready: Promise<void>;
      finished: Promise<void>;
      updateCallbackDone: Promise<void>;
    };
  };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!doc.startViewTransition || reduced || document.hidden) {
    update();
    return;
  }
  const t = doc.startViewTransition(() => flushSync(update));
  // A skipped animation is harmless; the state update still happens.
  t.ready.catch(() => {});
  t.finished.catch(() => {});
  t.updateCallbackDone.catch(() => {});
}

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/* ------------------------------------------------------------------ */
/* Prose                                                               */
/* ------------------------------------------------------------------ */

function readingClause(s: ShelfStats): string {
  if (s.finished === 0 && s.reading === 0) return 'None has been read yet.';
  const parts: string[] = [];
  if (s.finished) parts.push(`${words(s.finished)} ${s.finished === 1 ? 'has' : 'have'} been read`);
  if (s.reading) parts.push(`${words(s.reading)} ${s.reading === 1 ? 'is' : 'are'} in progress`);
  return `${capitalize(parts.join('; '))}.`;
}

function shelfDek(s: ShelfStats, bays: number): string {
  if (s.count === 0) {
    return `Nothing has been shelved here yet. Its ${words(bays)} ${bays === 1 ? 'bay is' : 'bays are'} ruled and waiting.`;
  }
  const by = s.authors ? ` by ${words(s.authors)} ${s.authors === 1 ? 'author' : 'authors'}` : '';
  const pages = s.pages ? `, running to ${s.pages.toLocaleString('en-GB')} pages and ${metres(s.thicknessMm)} of shelf` : '';
  return `${volumesProse(s.count)}${by}${pages}. ${readingClause(s)}`;
}

/* ------------------------------------------------------------------ */
/* Pages                                                               */
/* ------------------------------------------------------------------ */

function Loading({ label = 'Composing the catalogue' }: { label?: string }) {
  return (
    <div className="v2-loading" role="status">
      <div>
        {label}…
        <span className="v2-loading-rule" />
      </div>
    </div>
  );
}

function SignIn({ onLogin }: { onLogin: (u: string, p: string) => Promise<void> }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <main className="v2-title-page">
      <div className="v2-title-page-inner">
        <p className="sc rubric" style={{ margin: 0 }}>
          Second edition
        </p>
        <h1>The Library</h1>
        <p>A catalogue of the books on your shelves, drawn to scale and set in type.</p>
        <form
          className="v2-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError(null);
            try {
              await onLogin(username, password);
            } catch (err) {
              setError(err instanceof ApiError ? err.message : 'Could not sign in.');
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="v2-field">
            <span className="sc">Name</span>
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
          </label>
          <label className="v2-field">
            <span className="sc">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          <button type="submit" className="v2-submit" disabled={busy}>
            {busy ? 'Opening…' : 'Open the catalogue →'}
          </button>
          {error && <p className="v2-error">{error}</p>}
        </form>
        <p>
          <a className="rubric underline underline-offset-4" href="/">Back to the classic edition</a>
        </p>
      </div>
    </main>
  );
}

function Library({ user, lamp, onToggleLamp }: { user: UserDto; lamp: Lamp; onToggleLamp: () => void }) {
  const { shelves, error, reload } = useShelves();
  const initial = useMemo(() => new URLSearchParams(window.location.search), []);
  const [shelfId, setShelfId] = useState<string | null>(initial.get('shelf'));
  const [openId, setOpenId] = useState<string | null>(initial.get('book'));
  const [vtId, setVtId] = useState<string | null>(initial.get('book'));
  const [lens, setLens] = useState<Lens>('all');
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [locateId, setLocateId] = useState<string | null>(null);
  const [overlay, setOverlay] = useState<'index' | 'contents' | null>(null);
  const scale = usePlateScale();
  const scrolled = useScrolled();

  const all = useMemo(() => (shelves ?? []).flatMap((s, i) => volumesOf(s, i)), [shelves]);

  // Land on the requested shelf, else the first one that holds books.
  const shelfIndex = useMemo(() => {
    if (!shelves?.length) return -1;
    const asked = shelves.findIndex((s) => s.id === shelfId);
    if (asked >= 0) return asked;
    const firstFull = shelves.findIndex((s) => s.compartments.some((c) => c.books.length > 0));
    return firstFull >= 0 ? firstFull : 0;
  }, [shelves, shelfId]);

  const shelf = shelfIndex >= 0 && shelves ? shelves[shelfIndex] : null;
  const volumes = useMemo(() => all.filter((v) => v.shelf.id === shelf?.id), [all, shelf?.id]);
  const stats = useMemo(() => statsOf(volumes), [volumes]);
  const openVolume = useMemo(() => all.find((v) => v.sb.id === openId) ?? null, [all, openId]);
  const siblings = useMemo(
    () => (openVolume ? all.filter((v) => v.shelf.id === openVolume.shelf.id) : []),
    [all, openVolume]
  );

  const goShelf = useCallback(
    (delta: number) => {
      if (!shelves || shelves.length < 2) return;
      const next = shelves[(shelfIndex + delta + shelves.length) % shelves.length];
      withTransition(() => {
        setShelfId(next.id);
        setLens('all');
        setHoverId(null);
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [shelves, shelfIndex]
  );

  const pickShelf = useCallback((id: string) => {
    withTransition(() => {
      setShelfId(id);
      setLens('all');
      setOverlay(null);
      setHoverId(null);
    });
    window.scrollTo({ top: 0 });
  }, []);

  const open = useCallback((v: Volume, morph = true) => {
    if (morph) {
      flushSync(() => {
        setVtId(v.sb.id);
        setHoverId(null);
      });
    }
    withTransition(() => {
      if (!morph) setVtId(null);
      setShelfId(v.shelf.id);
      setOpenId(v.sb.id);
      setOverlay(null);
      setHoverId(null);
    });
  }, []);

  const turn = useCallback((v: Volume) => {
    withTransition(() => {
      setVtId(v.sb.id);
      setOpenId(v.sb.id);
    });
  }, []);

  const close = useCallback(() => {
    withTransition(() => setOpenId(null));
  }, []);

  const locate = useCallback((v: Volume) => {
    setOverlay(null);
    setOpenId(null);
    setLens('all');
    setShelfId(v.shelf.id);
    setLocateId(null);
    requestAnimationFrame(() => setLocateId(v.sb.id));
  }, []);

  useEffect(() => {
    if (!locateId) return;
    const raf = requestAnimationFrame(() => {
      document
        .querySelector(`[data-vid="${locateId}"]`)
        ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
    const t = window.setTimeout(() => setLocateId(null), 3400);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
  }, [locateId]);

  // Keep the address shareable.
  useEffect(() => {
    if (!shelf) return;
    const p = new URLSearchParams({ shelf: shelf.id });
    if (openId) p.set('book', openId);
    window.history.replaceState(null, '', `/v2?${p.toString()}`);
  }, [shelf, openId]);

  // No page scrolling behind an open spread or overlay.
  useEffect(() => {
    const locked = Boolean(openVolume || overlay);
    document.documentElement.style.overflow = locked ? 'hidden' : '';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [openVolume, overlay]);

  const spreadIdx = openVolume ? siblings.findIndex((v) => v.sb.id === openVolume.sb.id) : -1;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName ?? '';
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOverlay((o) => (o === 'index' ? null : 'index'));
        return;
      }
      if (e.key === 'Escape') {
        if (overlay) setOverlay(null);
        else if (openVolume) close();
        else if (lens !== 'all') setLens('all');
        return;
      }
      if (typing || overlay || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '/') {
        e.preventDefault();
        setOverlay('index');
        return;
      }
      if (openVolume) {
        if (e.key === 'ArrowLeft' && spreadIdx > 0) turn(siblings[spreadIdx - 1]);
        if (e.key === 'ArrowRight' && spreadIdx >= 0 && spreadIdx < siblings.length - 1) turn(siblings[spreadIdx + 1]);
        return;
      }
      if (e.key === 'ArrowLeft') goShelf(-1);
      if (e.key === 'ArrowRight') goShelf(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [overlay, openVolume, lens, siblings, spreadIdx, close, turn, goShelf]);

  if (!shelves) {
    return error ? (
      <div className="v2-loading">
        <div style={{ textAlign: 'center' }}>
          <p style={{ margin: 0 }}>{error}</p>
          <button type="button" className="v2-submit" style={{ fontSize: 18, marginTop: 16 }} onClick={reload}>
            Try again
          </button>
        </div>
      </div>
    ) : (
      <Loading />
    );
  }

  if (!shelf) {
    return (
      <div className="v2-loading">
        <p style={{ maxWidth: '24em', textAlign: 'center' }}>
          This library has no shelves yet. Build the first one in the <a href="/">classic edition</a>.
        </p>
      </div>
    );
  }

  const bays = orderedCompartments(shelf);
  const prevShelf = shelves.length > 1 ? shelves[(shelfIndex - 1 + shelves.length) % shelves.length] : null;
  const nextShelf = shelves.length > 1 ? shelves[(shelfIndex + 1) % shelves.length] : null;

  const lensOption = (id: Exclude<Lens, 'all'>, label: string, count: number, title?: string) => (
    <button
      type="button"
      className="v2-lens-opt"
      aria-pressed={lens === id}
      disabled={count === 0}
      title={title}
      onClick={() => setLens((l) => (l === id ? 'all' : id))}
    >
      {label}
      <sup>{count}</sup>
    </button>
  );

  const today = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date()
  );

  return (
    <>
      <header className="v2-rh" data-scrolled={scrolled}>
        <div className="v2-rh-left sc v2-hide-xs">
          <button type="button" onClick={() => setOverlay('contents')}>
            The Library<span className="v2-hide-sm"> of {user.username}</span>
          </button>
        </div>
        <div className="v2-rh-center" aria-hidden={!scrolled}>
          {shelf.name}
        </div>
        <nav className="v2-rh-right sc" aria-label="Library">
          <button type="button" className="v2-rh-link" onClick={() => setOverlay('index')}>
            Index<span className="v2-kbd v2-hide-sm">{IS_MAC ? '⌘K' : 'Ctrl K'}</span>
          </button>
          <button type="button" className="v2-rh-link" onClick={() => setOverlay('contents')}>
            Contents
          </button>
          <button
            type="button"
            className="v2-rh-link"
            onClick={onToggleLamp}
            aria-label={lamp === 'day' ? 'Switch to night reading' : 'Switch to day reading'}
          >
            {lamp === 'day' ? 'Night' : 'Day'}
          </button>
          <a className="v2-rh-link" href="/">
            Classic edition
          </a>
        </nav>
      </header>

      <main className="v2-page">
        <section className="v2-opener">
          <div>
            <p className="v2-kicker sc">
              <span className="rubric">Shelf {roman(shelfIndex + 1)}</span> of {roman(shelves.length)}
              {shelf.tag ? ` · ${shelf.tag}` : ''}
            </p>
            <h1 className="v2-title">{shelf.name}</h1>
            <p className="v2-dek">{shelfDek(stats, bays.length)}</p>
          </div>
          {bays.length > 1 && stats.count > 0 && (
            <div className="v2-hide-xs">
              <p className="v2-toc-caption sc">In this shelf</p>
              <ol className="v2-toc">
                {bays.map((c, i) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() =>
                        document.getElementById(`bay-${c.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                      }
                    >
                      <span className="v2-toc-n">{roman(i + 1).toLowerCase()}.</span>
                      <span className="v2-toc-label">{compartmentName(c, i)}</span>
                      <span className="num">{c.books.length || '—'}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>

        <Plate
          key={shelf.id}
          shelf={shelf}
          volumes={volumes}
          scale={scale}
          lens={lens}
          hoverId={hoverId}
          locateId={locateId}
          vtId={vtId}
          spreadOpen={Boolean(openVolume)}
          onHover={setHoverId}
          onOpen={open}
        />

        <div className="v2-caption">
          <span className="v2-caption-label sc">Plate {roman(shelfIndex + 1)}</span>
          {stats.count === 0 ? (
            <p className="v2-lens">The shelf as it stands: ruled, measured and empty.</p>
          ) : (
            <p className="v2-lens">
              The shelf as it stands, each volume drawn to scale. Mark in red the books I am{' '}
              {lensOption('reading', 'reading', stats.reading)}, have{' '}
              {lensOption('finished', 'finished', stats.finished)},{' '}
              {lensOption('loved', 'loved', stats.loved, 'Rated four leaves or more')},{' '}
              {lensOption('annotated', 'annotated', stats.annotated)}, or have{' '}
              {lensOption('unopened', 'yet to open', stats.unopened)}.
              {lens !== 'all' && (
                <>
                  {' '}
                  <button type="button" className="v2-lens-clear" onClick={() => setLens('all')}>
                    Show every volume again.
                  </button>
                </>
              )}
            </p>
          )}
        </div>

        {volumes.length > 0 && (
          <>
            <div className="v2-section-head">
              <h2 className="v2-section-title">Register</h2>
              <span className="v2-section-note v2-hide-sm">Choose a heading to re-sort.</span>
            </div>
            <Register volumes={volumes} lens={lens} hoverId={hoverId} onHover={setHoverId} onOpen={open} />
          </>
        )}

        <footer className="v2-foot">
          {prevShelf && nextShelf && (
            <nav className="v2-foot-nav" aria-label="Shelves">
              <button type="button" onClick={() => goShelf(-1)}>
                <small className="sc">Previous · Shelf {roman(((shelfIndex - 1 + shelves.length) % shelves.length) + 1)}</small>
                <span>← {prevShelf.name}</span>
              </button>
              <button type="button" onClick={() => goShelf(1)}>
                <small className="sc">Next · Shelf {roman(((shelfIndex + 1) % shelves.length) + 1)}</small>
                <span>{nextShelf.name} →</span>
              </button>
            </nav>
          )}
          <p className="v2-colophon">
            <span className="v2-colophon-mark" aria-hidden>
              ❧
            </span>
            <span className="v2-colophon-title sc">Colophon</span>
            This catalogue of {volumesProse(all.length, false)} was composed from your library on {today}. It is
            set in EB Garamond, ruled in hairlines and marked in a single red. Each volume is drawn from its measured
            or estimated dimensions. This second edition is for reading; the <a href="/">classic edition</a> remains
            in print for arranging, adding and annotating.
          </p>
        </footer>
      </main>

      {openVolume && (
        <Spread
          volume={openVolume}
          siblings={siblings}
          shelfCount={shelves.length}
          vt={vtId === openVolume.sb.id}
          onClose={close}
          onTurn={turn}
        />
      )}

      {overlay === 'index' && (
        <IndexOverlay
          volumes={all}
          onClose={() => setOverlay(null)}
          onOpen={(v) => open(v, false)}
          onLocate={locate}
        />
      )}

      {overlay === 'contents' && (
        <ContentsOverlay
          username={user.username}
          shelves={shelves}
          volumes={all}
          currentId={shelf.id}
          onClose={() => setOverlay(null)}
          onPick={pickShelf}
        />
      )}
    </>
  );
}

export default function V2App() {
  const [lamp, toggleLamp] = useLamp();
  useDocumentChrome(lamp);
  const { user, loading, login } = useSession();
  return (
    <div className="v2" data-lamp={lamp}>
      {loading ? <Loading label="Opening the library" /> : user ? (
        <Library user={user} lamp={lamp} onToggleLamp={toggleLamp} />
      ) : (
        <SignIn onLogin={login} />
      )}
    </div>
  );
}
