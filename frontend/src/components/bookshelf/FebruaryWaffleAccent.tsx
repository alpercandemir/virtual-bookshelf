import React, { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { CabinetStyle } from '@bookshelf/shared';

interface FebruaryWaffleAccentProps {
  cabinetStyle: CabinetStyle;
  forExport?: boolean;
  onDismiss?: () => void;
}

const GRUMPY_REACTION_DURATION_MS = 2050;

/** Front-face grid geometry (4 × 4 pockets inside a golden rim). */
const POCKET_COLUMNS = [25, 39.25, 53.5, 67.75];
const POCKET_ROWS = [37, 51.25, 65.5, 79.75];
const POCKET_SIZE = 11.25;

/**
 * Grumpy golden Belgian waffle propped on the upper-right cornice of the
 * bookcase throughout February. Wears a melting heart-shaped butter pat and a
 * slow maple-syrup drip, and idles with a heavy-lidded scowl, side-eye glance
 * and reluctant blink. Click to disturb it for a full glare, shudder and
 * steam huff; hover or focus to reveal the close button.
 */
export function FebruaryWaffleAccent({
  cabinetStyle,
  forExport = false,
  onDismiss,
}: FebruaryWaffleAccentProps) {
  const uid = useId().replace(/:/g, '');
  const [grumpy, setGrumpy] = useState(false);
  const [grumpyCycle, setGrumpyCycle] = useState(0);
  const [closing, setClosing] = useState(false);
  const [dismissedLocally, setDismissedLocally] = useState(false);
  const grumpyTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (grumpyTimerRef.current !== null) {
        window.clearTimeout(grumpyTimerRef.current);
      }
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  if (dismissedLocally) return null;

  const isGrumpy = forExport ? false : grumpy;

  const ids = {
    ground: `${uid}-ground`,
    face: `${uid}-face`,
    edge: `${uid}-edge`,
    pocket: `${uid}-pocket`,
    syrup: `${uid}-syrup`,
    butter: `${uid}-butter`,
    eyeWhite: `${uid}-eye-white`,
    steam: `${uid}-steam`,
    eyeLClip: `${uid}-eye-l-clip`,
    eyeRClip: `${uid}-eye-r-clip`,
  };

  const triggerGrump = () => {
    if (forExport || closing) return;
    if (grumpyTimerRef.current !== null) {
      window.clearTimeout(grumpyTimerRef.current);
    }
    setGrumpy(true);
    setGrumpyCycle((c) => c + 1);
    grumpyTimerRef.current = window.setTimeout(() => {
      setGrumpy(false);
      grumpyTimerRef.current = null;
    }, GRUMPY_REACTION_DURATION_MS);
  };

  const handleDismiss = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (forExport || closing) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (reduced) {
      if (onDismiss) onDismiss();
      else setDismissedLocally(true);
      return;
    }
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      if (onDismiss) onDismiss();
      else setDismissedLocally(true);
    }, 180);
  };

  // Eye almonds: inner corners pulled low for a permanent scowl
  const eyeLPath = 'M30.6 55.6 L45 58.8 C44 62.6 40.6 64.4 37 64 C33.2 63.6 30.8 60.6 30.6 55.6 Z';
  const eyeRPath = 'M59 58.8 L73.4 55.6 C73.2 60.6 70.8 63.6 67 64 C63.4 64.4 60 62.6 59 58.8 Z';

  return (
    <div
      className="february-waffle-accent"
      data-cabinet-style={cabinetStyle}
      data-grumpy={isGrumpy ? 'true' : 'false'}
      data-grumpy-cycle={grumpyCycle}
      data-static={forExport ? 'true' : undefined}
      data-closing={closing ? 'true' : undefined}
      data-testid="bookshelf-february-waffle"
    >
      {!forExport && (
        <div className="february-waffle-controls">
          <button
            type="button"
            onClick={triggerGrump}
            aria-label="Disturb grumpy February waffle"
            title="Disturb grumpy waffle"
            data-testid="february-waffle-trigger"
            className="february-waffle-trigger"
          />
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Hide February waffle"
            title="Hide February waffle"
            data-testid="february-waffle-close-btn"
            className="february-waffle-dismiss"
          >
            <X className="w-3 h-3" strokeWidth={1.75} />
          </button>
        </div>
      )}

      <svg
        viewBox="0 0 112 112"
        width={108}
        height={112}
        fill="none"
        aria-hidden="true"
        className="february-waffle-svg"
      >
        <defs>
          <radialGradient id={ids.ground} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#110803" stopOpacity="0.72" />
            <stop offset="56%" stopColor="#110803" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#110803" stopOpacity="0" />
          </radialGradient>

          {/* Toasted golden batter, lit from the upper-left gallery lamp */}
          <radialGradient id={ids.face} cx="30%" cy="24%" r="86%">
            <stop offset="0%" stopColor="#f6cf7c" />
            <stop offset="42%" stopColor="#e3a748" />
            <stop offset="78%" stopColor="#c27c2a" />
            <stop offset="100%" stopColor="#9a5a1c" />
          </radialGradient>

          {/* Darker crisp side edge (waffle thickness) */}
          <linearGradient id={ids.edge} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#b06c24" />
            <stop offset="60%" stopColor="#874c17" />
            <stop offset="100%" stopColor="#5e3310" />
          </linearGradient>

          {/* Recessed pocket: shadowed upper-left wall, warmer lit floor */}
          <linearGradient id={ids.pocket} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8a4d17" />
            <stop offset="45%" stopColor="#b26f27" />
            <stop offset="100%" stopColor="#d49440" />
          </linearGradient>

          {/* Glossy dark-amber maple syrup */}
          <linearGradient id={ids.syrup} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#c46a16" stopOpacity="0.94" />
            <stop offset="60%" stopColor="#9a4a0c" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#713208" stopOpacity="0.95" />
          </linearGradient>

          {/* Creamy butter pat */}
          <linearGradient id={ids.butter} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff8d6" />
            <stop offset="55%" stopColor="#fbe597" />
            <stop offset="100%" stopColor="#e9c55e" />
          </linearGradient>

          <radialGradient id={ids.eyeWhite} cx="40%" cy="40%" r="70%">
            <stop offset="0%" stopColor="#fffdf6" />
            <stop offset="100%" stopColor="#efe2c8" />
          </radialGradient>

          <linearGradient id={ids.steam} x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#f3e7d3" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#f3e7d3" stopOpacity="0" />
          </linearGradient>

          <clipPath id={ids.eyeLClip}>
            <path d={eyeLPath} />
          </clipPath>
          <clipPath id={ids.eyeRClip}>
            <path d={eyeRPath} />
          </clipPath>
        </defs>

        <g className="february-waffle-body">
          {/* 1. Grounded contact shadow on the cornice */}
          <ellipse cx="56" cy="100.6" rx="38" ry="3.8" fill={`url(#${ids.ground})`} />

          <g key={isGrumpy ? `grump-${grumpyCycle}` : 'idle'}>
            <g className="waffle-figure">
              {/* 2. Waffle thickness (crisp side & bottom edge) */}
              <rect x="24" y="35" width="64" height="64" rx="10" fill={`url(#${ids.edge})`} />

              {/* 3. Golden front face */}
              <rect x="20" y="32" width="64" height="64" rx="10" fill={`url(#${ids.face})`} />
              <rect
                x="20"
                y="32"
                width="64"
                height="64"
                rx="10"
                stroke="#6e3c12"
                strokeOpacity="0.42"
                strokeWidth="0.8"
              />
              {/* Rim highlight along the lit upper-left edge */}
              <path
                d="M22.4 80 L22.4 42 C22.4 37.6 25.6 34.4 30 34.4 L72 34.4"
                stroke="#fff1c8"
                strokeOpacity="0.5"
                strokeWidth="1.1"
                strokeLinecap="round"
              />

              {/* 4. 4 × 4 grid of recessed pockets */}
              <g className="waffle-pockets">
                {POCKET_ROWS.map((y) =>
                  POCKET_COLUMNS.map((x) => (
                    <g key={`${x}-${y}`}>
                      <rect
                        x={x}
                        y={y}
                        width={POCKET_SIZE}
                        height={POCKET_SIZE}
                        rx="2.2"
                        fill={`url(#${ids.pocket})`}
                      />
                      <path
                        d={`M${x + 1.6} ${y + POCKET_SIZE - 0.7} L${x + POCKET_SIZE - 0.7} ${y + POCKET_SIZE - 0.7} L${x + POCKET_SIZE - 0.7} ${y + 1.6}`}
                        stroke="#ffd98e"
                        strokeOpacity="0.5"
                        strokeWidth="0.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  ))
                )}
              </g>

              {/* Toasty darker browning toward the lower-right */}
              <rect x="20" y="32" width="64" height="64" rx="10" fill="#5a2e0c" fillOpacity="0.08" />

              {/* 5. Slow maple-syrup pour from the top rim */}
              <g className="waffle-syrup">
                <path
                  d="M52 31.4 C56 30.4 66 30.4 74.6 31.6 C77.2 32 78.4 33.6 78 35.6 C77.6 37.4 76.2 38 75.6 39.6 L75.6 44 C75.6 45.6 73.2 45.6 73.2 44 L73.2 39.4 C72 38.6 69.6 38.8 68.4 39.6 C67.8 40.4 67.8 41.4 67.8 42.6 C67.8 44 65.4 44 65.4 42.6 L65.4 39.6 C63.6 38.4 60 38.4 57.4 38.2 C54.4 38 51.4 37 50.8 35 C50.2 33.2 50.6 31.8 52 31.4 Z"
                  fill={`url(#${ids.syrup})`}
                />
                <path
                  d="M55.2 33 C59.6 32.2 66.8 32.2 72.6 33"
                  stroke="#ffcf8a"
                  strokeOpacity="0.62"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                />
                {/* Long drip that slowly creeps down the face */}
                <g className="waffle-syrup-drip">
                  <path
                    d="M73.2 42 L73.2 50.2 C73.2 52.2 74 53.6 74.4 53.6 C74.8 53.6 75.6 52.2 75.6 50.2 L75.6 42 Z"
                    fill={`url(#${ids.syrup})`}
                  />
                  <ellipse cx="74.2" cy="51.6" rx="0.42" ry="1.1" fill="#ffcf8a" fillOpacity="0.7" />
                </g>
              </g>

              {/* 6. Heart-shaped butter pat (a nod to February), mid-melt */}
              <g className="waffle-butter">
                <path
                  d="M38.6 32.6 C34.2 32.8 31.4 31.6 31.6 30.8 C32 30 34.4 30.2 36 30.2 Z"
                  fill="#fbe597"
                  fillOpacity="0.85"
                />
                <path
                  d="M42.6 33.6 C38.8 29.4 34.4 25.6 34.4 21.8 C34.4 19 36.6 17.2 39 17.2 C40.6 17.2 41.8 18 42.6 19.4 C43.4 18 44.6 17.2 46.2 17.2 C48.6 17.2 50.8 19 50.8 21.8 C50.8 25.6 46.4 29.4 42.6 33.6 Z"
                  fill={`url(#${ids.butter})`}
                  stroke="#b88a2c"
                  strokeOpacity="0.4"
                  strokeWidth="0.6"
                />
                <path
                  d="M36.6 21 C36.8 19.8 37.8 19 39 19"
                  stroke="#ffffff"
                  strokeOpacity="0.9"
                  strokeWidth="1"
                  strokeLinecap="round"
                />
                {/* Melt puddle spreading onto the rim */}
                <path
                  d="M37.6 32.8 C40 31.6 45.4 31.6 48.4 32.6 C49.6 33 49.4 34.2 48 34.4 C45.6 34.8 41 35 38.6 34.4 C37.2 34 36.8 33.2 37.6 32.8 Z"
                  fill="#fbe597"
                  fillOpacity="0.9"
                />
              </g>

              {/* 7. Grumpy face */}
              <g className="waffle-face">
                {/* Heavy furrowed brows (inner ends pulled down) */}
                <g className="waffle-brows" stroke="#4a2408" strokeWidth="3" strokeLinecap="round">
                  <path d="M29.6 51 L45.6 55.4" />
                  <path d="M58.4 55.4 L74.4 51" />
                </g>

                {/* Open heavy-lidded eyes with side-eye pupils */}
                <g className="waffle-eyes-open">
                  <g>
                    <path d={eyeLPath} fill={`url(#${ids.eyeWhite})`} />
                    <g clipPath={`url(#${ids.eyeLClip})`}>
                      <g className="waffle-pupils">
                        <circle cx="38.6" cy="61" r="2.6" fill="#2a1406" />
                        <circle cx="37.6" cy="60.1" r="0.8" fill="#fffdf4" />
                      </g>
                    </g>
                    <path d="M30 55.4 L45.6 58.9" stroke="#3a1c06" strokeWidth="1.6" strokeLinecap="round" />
                  </g>
                  <g>
                    <path d={eyeRPath} fill={`url(#${ids.eyeWhite})`} />
                    <g clipPath={`url(#${ids.eyeRClip})`}>
                      <g className="waffle-pupils">
                        <circle cx="66.2" cy="61" r="2.6" fill="#2a1406" />
                        <circle cx="65.2" cy="60.1" r="0.8" fill="#fffdf4" />
                      </g>
                    </g>
                    <path d="M58.4 58.9 L74 55.4" stroke="#3a1c06" strokeWidth="1.6" strokeLinecap="round" />
                  </g>
                </g>

                {/* Closed flat lids for the reluctant blink */}
                <g className="waffle-eyes-closed" stroke="#3a1c06" strokeWidth="1.6" strokeLinecap="round">
                  <path d="M31 60.2 L44.6 61.4" />
                  <path d="M59.4 61.4 L73 60.2" />
                </g>

                {/* Narrowed glare for click-to-disturb */}
                <g className="waffle-eyes-glare">
                  <path d="M30.6 57.4 L45 60.4 C43.4 62.8 34.4 63 30.6 57.4 Z" fill={`url(#${ids.eyeWhite})`} />
                  <circle cx="38.8" cy="61" r="1.6" fill="#2a1406" />
                  <path d="M29.8 56.8 L45.8 60.6" stroke="#3a1c06" strokeWidth="2" strokeLinecap="round" />
                  <path d="M59 60.4 L73.4 57.4 C69.6 63 60.6 62.8 59 60.4 Z" fill={`url(#${ids.eyeWhite})`} />
                  <circle cx="65.2" cy="61" r="1.6" fill="#2a1406" />
                  <path d="M58.2 60.6 L74.2 56.8" stroke="#3a1c06" strokeWidth="2" strokeLinecap="round" />
                </g>

                {/* Downturned frown with a pouty lower lip */}
                <g className="waffle-mouth">
                  <path
                    d="M43 80.4 C45.6 75.8 50 74.2 52 74.2 C54 74.2 58.4 75.8 61 80.4"
                    stroke="#3a1c06"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M47.4 78 C49.6 77 54.4 77 56.6 78"
                    stroke="#3a1c06"
                    strokeOpacity="0.45"
                    strokeWidth="1"
                    strokeLinecap="round"
                  />
                </g>
              </g>
            </g>

            {/* 8. Steam huff (shown on click) */}
            <g className="waffle-steam" strokeLinecap="round">
              <path
                d="M58 24 C55.6 20.6 60.4 18.4 58 14.6 C56.8 12.6 57.6 10.4 59 9"
                stroke={`url(#${ids.steam})`}
                strokeWidth="2"
              />
              <path
                d="M67 25 C64.6 21.6 69.4 19.4 67 15.6 C65.8 13.6 66.6 11.4 68 10"
                stroke={`url(#${ids.steam})`}
                strokeWidth="2"
              />
              <path
                d="M76 26 C73.6 22.6 78.4 20.4 76 16.6"
                stroke={`url(#${ids.steam})`}
                strokeWidth="1.7"
              />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
