import React, { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { BookshelfDto } from '@bookshelf/shared';
import {
  compartmentName,
  compartmentRows,
  matchesLens,
  orderedCompartments,
  surnameOf,
  yearOf,
  type Lens,
  type Volume,
} from '../lib';
import { TypeCover } from './TypeCover';

type CSSVars = React.CSSProperties & Record<`--${string}`, string | number>;

interface PlateProps {
  shelf: BookshelfDto;
  volumes: Volume[];
  /** CSS px per real millimetre */
  scale: number;
  lens: Lens;
  hoverId: string | null;
  locateId: string | null;
  vtId: string | null;
  spreadOpen: boolean;
  onHover: (id: string | null) => void;
  onOpen: (volume: Volume) => void;
}

interface CalloutState {
  rowIndex: number;
  x: number;
  top: number;
  side: 'left' | 'right';
  volume: Volume;
}

const MIN_SPINE_PX = 13;

function spineMetrics(v: Volume, scale: number) {
  const d = v.sb.book.physicalDimensions;
  const height = Math.round(Math.min(Math.max(d.heightMm, 150), 340) * scale);
  const width = Math.max(MIN_SPINE_PX, Math.round(d.thicknessMm * scale));
  const coverWidth = Math.round(Math.min(Math.max(d.widthMm, 95), 250) * scale);
  return { height, width, coverWidth };
}

function bandColor(accent: string): string {
  return /^#[0-9a-f]{6}$/i.test(accent) ? `${accent}b0` : accent;
}

export const Plate = memo(function Plate({
  shelf,
  volumes,
  scale,
  lens,
  hoverId,
  locateId,
  vtId,
  spreadOpen,
  onHover,
  onOpen,
}: PlateProps) {
  const rows = useMemo(() => compartmentRows(shelf), [shelf]);
  const ordered = useMemo(() => orderedCompartments(shelf), [shelf]);
  const byCompartment = useMemo(() => {
    const map = new Map<string, Volume[]>();
    for (const v of volumes) {
      const list = map.get(v.compartment.id) ?? [];
      list.push(v);
      map.set(v.compartment.id, list);
    }
    return map;
  }, [volumes]);

  const plateRef = useRef<HTMLDivElement>(null);
  const [entering, setEntering] = useState(true);
  const [callout, setCallout] = useState<CalloutState | null>(null);
  const [locateX, setLocateX] = useState<{ rowIndex: number; x: number } | null>(null);

  // Play the "setting" entrance once per shelf mount.
  useLayoutEffect(() => {
    const t = window.setTimeout(() => setEntering(false), 620 + volumes.length * 11 + 80);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Position the callout above whichever volume is lifted, whether by the
  // pointer here or by hovering its line in the register.
  useLayoutEffect(() => {
    if (!hoverId || !plateRef.current) {
      setCallout(null);
      return;
    }
    const el = plateRef.current.querySelector<HTMLElement>(`[data-vid="${hoverId}"]`);
    const row = el?.closest<HTMLElement>('.v2-row');
    const volume = volumes.find((v) => v.sb.id === hoverId);
    if (!el || !row || !volume) {
      setCallout(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const rr = row.getBoundingClientRect();
    const x = r.left - rr.left + row.scrollLeft + r.width / 2;
    const top = r.top - rr.top;
    const side = x > row.clientWidth - 300 + row.scrollLeft ? 'left' : 'right';
    setCallout({ rowIndex: Number(row.dataset.row), x, top, side, volume });
  }, [hoverId, volumes]);

  useLayoutEffect(() => {
    if (!locateId || !plateRef.current) {
      setLocateX(null);
      return;
    }
    const el = plateRef.current.querySelector<HTMLElement>(`[data-vid="${locateId}"]`);
    const row = el?.closest<HTMLElement>('.v2-row');
    if (!el || !row) return;
    const r = el.getBoundingClientRect();
    const rr = row.getBoundingClientRect();
    const x = r.left - rr.left + row.scrollLeft + r.width / 2;
    // Bring it into view horizontally on narrow screens.
    row.scrollTo({ left: Math.max(0, x - row.clientWidth / 2), behavior: 'smooth' });
    setLocateX({ rowIndex: Number(row.dataset.row), x });
  }, [locateId, volumes]);

  let runningIndex = 0;

  return (
    <div className="v2-plate" ref={plateRef} data-entering={entering}>
      {rows.map((row, rowIndex) => {
        const rowVolumes = row.flatMap((c) => byCompartment.get(c.id) ?? []);
        const tallest = rowVolumes.reduce(
          (m, v) => Math.max(m, spineMetrics(v, scale).height),
          Math.round(200 * scale)
        );
        return (
          <div className="v2-row" key={rowIndex} data-row={rowIndex}>
            {row.map((c) => {
              const bayVolumes = byCompartment.get(c.id) ?? [];
              const label = compartmentName(
                c,
                ordered.findIndex((x) => x.id === c.id)
              );
              // Group consecutive stacked books into piles.
              const groups: Array<Volume[]> = [];
              for (const v of bayVolumes) {
                const last = groups[groups.length - 1];
                if (
                  v.sb.orientation === 'stacked' &&
                  last &&
                  last[0].sb.orientation === 'stacked' &&
                  last.length < 5
                ) {
                  last.push(v);
                } else {
                  groups.push([v]);
                }
              }
              const contentWidth = bayVolumes.reduce((w, v) => {
                const m = spineMetrics(v, scale);
                return w + (v.sb.orientation === 'face-out' ? m.coverWidth : m.width) + 1;
              }, 20);
              return (
                <section
                  key={c.id}
                  id={`bay-${c.id}`}
                  className="v2-bay"
                  style={{
                    flexGrow: c.widthRatio,
                    flexBasis: 0,
                    minWidth: Math.max(contentWidth, bayVolumes.length ? 120 : 180),
                  }}
                  aria-label={label}
                >
                  <div className="v2-bay-books" style={{ height: tallest }}>
                    {bayVolumes.length === 0 && (
                      <span className="v2-bay-empty">This bay is empty.</span>
                    )}
                    {groups.map((group) => {
                      if (group[0].sb.orientation === 'stacked') {
                        return (
                          <div className="v2-stack" key={group[0].sb.id}>
                            {group.map((v) => (
                              <FlatBook
                                key={v.sb.id}
                                v={v}
                                i={runningIndex++}
                                scale={scale}
                                lens={lens}
                                lifted={hoverId === v.sb.id}
                                located={locateId === v.sb.id}
                                vt={vtId === v.sb.id && !spreadOpen}
                                onHover={onHover}
                                onOpen={onOpen}
                              />
                            ))}
                          </div>
                        );
                      }
                      const v = group[0];
                      return v.sb.orientation === 'face-out' ? (
                        <FaceOut
                          key={v.sb.id}
                          v={v}
                          i={runningIndex++}
                          scale={scale}
                          lens={lens}
                          lifted={hoverId === v.sb.id}
                          located={locateId === v.sb.id}
                          vt={vtId === v.sb.id && !spreadOpen}
                          onHover={onHover}
                          onOpen={onOpen}
                        />
                      ) : (
                        <Spine
                          key={v.sb.id}
                          v={v}
                          i={runningIndex++}
                          scale={scale}
                          lens={lens}
                          lifted={hoverId === v.sb.id}
                          located={locateId === v.sb.id}
                          vt={vtId === v.sb.id && !spreadOpen}
                          onHover={onHover}
                          onOpen={onOpen}
                        />
                      );
                    })}
                  </div>
                  <div className="v2-bay-label">
                    <span className="v2-bay-name sc">{label}</span>
                    <span className="num">{bayVolumes.length || ''}</span>
                  </div>
                </section>
              );
            })}

            {callout && callout.rowIndex === rowIndex && (
              <div
                className="v2-callout"
                data-side={callout.side}
                key={callout.volume.sb.id}
                style={{ left: callout.x, top: 8, height: Math.max(24, callout.top - 26) }}
              >
                <span className="v2-callout-line" style={{ top: 0, bottom: 0, height: 'auto' }} />
                <span className="v2-callout-text">
                  <span className="v2-callout-title">{callout.volume.sb.book.title}</span>
                  <br />
                  <span className="v2-callout-meta">
                    {callout.volume.sb.book.authors.join(', ') || 'Anonymous'}
                    {yearOf(callout.volume.sb.book.publicationDate)
                      ? `, ${yearOf(callout.volume.sb.book.publicationDate)}`
                      : ''}
                  </span>
                </span>
              </div>
            )}

            {locateX && locateX.rowIndex === rowIndex && (
              <span className="v2-locate-mark" style={{ left: locateX.x, bottom: 2 }}>
                ▲ here
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
});

interface BookProps {
  v: Volume;
  i: number;
  scale: number;
  lens: Lens;
  lifted: boolean;
  located: boolean;
  vt: boolean;
  onHover: (id: string | null) => void;
  onOpen: (v: Volume) => void;
}

function lensClass(v: Volume, lens: Lens): string {
  if (lens === 'all') return '';
  return matchesLens(v.sb, lens) ? ' is-marked' : ' is-ghost';
}

function a11yLabel(v: Volume): string {
  const by = v.sb.book.authors.length ? ` by ${v.sb.book.authors.join(', ')}` : '';
  return `${v.sb.book.title}${by}`;
}

const Spine = memo(function Spine({ v, i, scale, lens, lifted, located, vt, onHover, onOpen }: BookProps) {
  const { height, width } = spineMetrics(v, scale);
  const a = v.appearance;
  const fs = Math.max(9, Math.min(15, Math.round(width * 0.44)));
  const lean =
    v.sb.orientation === 'leaning-left' ? 'left' : v.sb.orientation === 'leaning-right' ? 'right' : undefined;
  const style: CSSVars = {
    width,
    height,
    '--c': a.primaryColor,
    '--t': a.textColor,
    '--band': bandColor(a.accentColor),
    '--band-w': '1px',
    '--fs': `${fs}px`,
    '--i': i,
    marginLeft: lean === 'left' ? Math.round(height * 0.12) : undefined,
    marginRight: lean === 'right' ? Math.round(height * 0.12) : undefined,
    viewTransitionName: vt ? 'v2-book' : undefined,
  };
  return (
    <button
      type="button"
      className={`v2-spine${lifted ? ' is-lifted' : ''}${located ? ' is-located' : ''}${width < 22 ? ' is-narrow' : ''}${lensClass(v, lens)}`}
      data-vid={v.sb.id}
      data-binding={a.bindingStyle}
      data-lean={lean}
      style={style}
      aria-label={a11yLabel(v)}
      onMouseEnter={() => onHover(v.sb.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(v.sb.id)}
      onBlur={() => onHover(null)}
      onClick={() => onOpen(v)}
    >
      <span className="v2-spine-title">{v.sb.book.title}</span>
      <span className="v2-spine-author">{surnameOf(v.sb.book.authors[0])}</span>
    </button>
  );
});

const FaceOut = memo(function FaceOut({ v, i, scale, lens, lifted, located, vt, onHover, onOpen }: BookProps) {
  const { height, coverWidth } = spineMetrics(v, scale);
  const [failed, setFailed] = useState(false);
  const style: CSSVars = {
    width: coverWidth,
    height,
    '--i': i,
    viewTransitionName: vt ? 'v2-book' : undefined,
  };
  return (
    <button
      type="button"
      className={`v2-faceout${lifted ? ' is-lifted' : ''}${located ? ' is-located' : ''}${lensClass(v, lens)}`}
      data-vid={v.sb.id}
      style={style}
      aria-label={a11yLabel(v)}
      onMouseEnter={() => onHover(v.sb.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(v.sb.id)}
      onBlur={() => onHover(null)}
      onClick={() => onOpen(v)}
    >
      <TypeCover v={v} size={coverWidth} />
      {v.cover && !failed && (
        <img
          src={v.cover}
          alt=""
          loading="lazy"
          draggable={false}
          className="v2-fade-img"
          onLoad={(e) => e.currentTarget.classList.add('is-loaded')}
          onError={() => setFailed(true)}
        />
      )}
    </button>
  );
});

const FlatBook = memo(function FlatBook({ v, i, scale, lens, lifted, located, vt, onHover, onOpen }: BookProps) {
  const { height, width } = spineMetrics(v, scale);
  const a = v.appearance;
  const style: CSSVars = {
    width: height,
    height: width,
    '--c': a.primaryColor,
    '--t': a.textColor,
    '--fs': `${Math.max(9, Math.min(14, Math.round(width * 0.46)))}px`,
    '--i': i,
    viewTransitionName: vt ? 'v2-book' : undefined,
  };
  return (
    <button
      type="button"
      className={`v2-flat${lifted ? ' is-lifted' : ''}${located ? ' is-located' : ''}${lensClass(v, lens)}`}
      data-vid={v.sb.id}
      style={style}
      aria-label={a11yLabel(v)}
      onMouseEnter={() => onHover(v.sb.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(v.sb.id)}
      onBlur={() => onHover(null)}
      onClick={() => onOpen(v)}
    >
      <span className="v2-spine-title">{v.sb.book.title}</span>
      <span className="v2-spine-author">{surnameOf(v.sb.book.authors[0])}</span>
    </button>
  );
});
