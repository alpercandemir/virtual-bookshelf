import React, { useEffect, useId, useState } from 'react';
import { X } from 'lucide-react';
import type { CabinetStyle } from '@bookshelf/shared';
import { CappadociaJug } from './CappadociaJug';

interface AprilJugAccentProps {
  cabinetStyle: CabinetStyle;
  forExport?: boolean;
  onDismiss?: () => void;
}

const envelope = 'M0 -15 C-11 -15 -16 -8 -15 0 C-14 8 -7 13 -4 17 H4 C7 13 14 8 15 0 C16 -8 11 -15 0 -15Z';

function Balloons() {
  const shade = useId();
  return (
    <g className="april-balloons">
      <defs>
        <radialGradient id={shade} cx=".3" cy=".22" r=".8">
          <stop stopColor="#fff7db" stopOpacity=".54" />
          <stop offset=".47" stopColor="#ffdfb6" stopOpacity="0" />
          <stop offset="1" stopColor="#421615" stopOpacity=".58" />
        </radialGradient>
      </defs>
      {[
        { name: 'turquoise', silk: '#168b98', stripe: '#ffefbf', band: '#ffb433' },
        { name: 'poppy', silk: '#e34521', stripe: '#ffcd4c', band: '#fff3cf' },
        { name: 'gold', silk: '#ffc244', stripe: '#a32736', band: '#ffefca' },
      ].map(({ name, silk, stripe, band }) => (
        <g className={`april-balloon-${name}`} key={name}>
          <path d="M-3.5 16 L-2.5 22 H2.5 L3.5 16" stroke="#c48950" strokeWidth="1.1" />
          <path d="M-3.5 21 H3.5 L3 26 H-3Z" fill="#b16a31" stroke="#67381a" strokeWidth=".6" />
          <path d="M-3.5 21 H3.5" stroke="#fed082" strokeWidth="1.6" />
          <path d={envelope} fill={silk} />
          <path d="M0 -15 C-13 -14 -13 2 -3.5 17 H-1.5 C-6 4 -6 -11 0 -15
                   C6 -11 6 4 1.5 17 H3.5 C13 2 13 -14 0 -15Z" fill={stripe} />
          <path d="M-14 4 Q0 9 14 4 L12 8 Q0 12 -12 8Z" fill={band} />
          <path d={envelope} fill={`url(#${shade})`} />
          <path d="M-4 16.5 H4" stroke={band} strokeWidth="1.6" />
        </g>
      ))}
    </g>
  );
}

export function AprilJugAccent({ cabinetStyle, forExport = false, onDismiss }: AprilJugAccentProps) {
  const [flight, setFlight] = useState(0);
  const [closing, setClosing] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!flight) return;
    const timer = window.setTimeout(() => setFlight(0), 4800);
    return () => window.clearTimeout(timer);
  }, [flight]);

  useEffect(() => {
    if (!closing || forExport) return;
    const dismiss = () => {
      if (onDismiss) onDismiss();
      else setDismissed(true);
    };
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return dismiss();
    const timer = window.setTimeout(dismiss, 180);
    return () => window.clearTimeout(timer);
  }, [closing, forExport, onDismiss]);

  if (dismissed) return null;
  const flying = flight > 0 && !forExport;

  return (
    <div
      className="april-jug"
      data-testid="bookshelf-april-jug"
      data-cabinet-style={cabinetStyle}
      data-static={forExport || undefined}
      data-closing={(!forExport && closing) || undefined}
      data-flying={flying || undefined}
    >
      <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
        {/* Restart the pour on repeat clicks without replacing the focused button. */}
        <g key={flight}>
          <ellipse className="april-jug-shadow" cx="50" cy="93" rx="22" ry="2.3" fill="#1c0d06" opacity=".54" />
          {flying && <Balloons />}
          <CappadociaJug />
        </g>
      </svg>
      {!forExport && (
        <>
          <button
            type="button"
            className="april-jug-trigger"
            data-testid="april-jug-trigger"
            aria-label="Release hot air balloons from the Cappadocia jug"
            title="Release hot air balloons"
            onClick={() => setFlight(value => value + 1)}
          />
          <button
            type="button"
            className="april-jug-dismiss"
            data-testid="april-jug-close-btn"
            aria-label="Hide April jug"
            title="Hide April jug"
            onClick={() => setClosing(true)}
          >
            <X size={14} strokeWidth={1.75} />
          </button>
        </>
      )}
    </div>
  );
}
