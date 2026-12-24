import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, List } from 'lucide-react';
import type { ShelfCompartmentDto } from '@bookshelf/shared';

interface Props {
  levels: { row: number; compartments: ShelfCompartmentDto[] }[];
  current: ShelfCompartmentDto;
  onChange: (id: string) => void;
  onList?: () => void;
}

export function PhoneCompartmentNav({ levels, current, onChange, onList }: Props) {
  const [expanded, setExpanded] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const mapId = useId();
  const compartments = levels.flatMap((level) => level.compartments);
  const index = compartments.indexOf(current);
  const count = compartments.length;
  const position = `${index + 1} of ${count} compartments`;

  useEffect(() => {
    if (expanded) nav.current?.scrollIntoView?.({ block: 'nearest' });
  }, [expanded]);

  function step(delta: number) {
    const next = compartments[index + delta];
    if (next) {
      setExpanded(false);
      onChange(next.id);
    }
  }

  return (
    <nav
      ref={nav}
      className="compartment-nav"
      aria-label="Bookcase map"
      onKeyDown={(event) => {
        if (expanded && event.key === 'Escape') {
          event.stopPropagation();
          setExpanded(false);
          button.current?.focus();
        }
      }}
    >
      <div
        className="phone-nav-bar"
        onTouchStart={({ touches }) => {
          const point = touches[0];
          start.current = touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
        }}
        onTouchCancel={() => { start.current = null; }}
        onTouchEnd={({ changedTouches }) => {
          const origin = start.current;
          start.current = null;
          if (!origin) return;
          const dx = changedTouches[0].clientX - origin.x;
          const dy = changedTouches[0].clientY - origin.y;
          if (Math.abs(dx) >= 48 && Math.abs(dx) > 1.6 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
        }}
      >
        {count > 1 && (
          <button type="button" disabled={index === 0} onClick={() => step(-1)} aria-label="Previous compartment">
            <ChevronLeft size={19} />
          </button>
        )}
        <button
          type="button"
          ref={button}
          className="phone-location"
          aria-label={`Choose compartment, ${current.settings.label || position}`}
          aria-expanded={expanded}
          aria-controls={mapId}
          onClick={() => setExpanded(!expanded)}
        >
          <span className="phone-mini-map" aria-hidden="true">
            {levels.map((level) => (
              <span key={level.row}>
                {level.compartments.map((comp) => (
                  <span key={comp.id} style={{ flexGrow: comp.widthRatio }} data-current={comp.id === current.id} />
                ))}
              </span>
            ))}
          </span>
          <span className="min-w-0 text-left" aria-live="polite">
            {current.settings.label && (
              <span className="block truncate font-display text-xl leading-tight">{current.settings.label}</span>
            )}
            <span className="text-xs ui-text-secondary">{position}</span>
          </span>
          <ChevronDown size={16} className={expanded ? 'rotate-180' : ''} />
        </button>
        {count > 1 && (
          <button type="button" disabled={index === count - 1} onClick={() => step(1)} aria-label="Next compartment">
            <ChevronRight size={19} />
          </button>
        )}
        {onList && (
          <button type="button" aria-label="List all books on this bookshelf" onClick={onList}>
            <List size={18} /><span className="max-[359px]:hidden">List</span>
          </button>
        )}
      </div>
      <div id={mapId} className="phone-map" hidden={!expanded}>
        {levels.map((level) => (
          <div key={level.row}>
            {level.compartments.map((comp) => {
              const label = comp.settings.label || `Level ${comp.row + 1}, column ${comp.column + 1}`;
              return (
                <button
                  key={comp.id}
                  type="button"
                  style={{ flexGrow: comp.widthRatio }}
                  aria-label={`Show ${label}`}
                  aria-pressed={comp.id === current.id}
                  onClick={() => {
                    setExpanded(false);
                    onChange(comp.id);
                    button.current?.focus({ preventScroll: true });
                  }}
                >
                  <span>{label}</span>
                  <span className="text-xs">{comp.books.length} {comp.books.length === 1 ? 'book' : 'books'}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </nav>
  );
}
