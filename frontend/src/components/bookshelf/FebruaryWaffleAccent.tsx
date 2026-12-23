import React, { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { CabinetStyle } from '@bookshelf/shared';

interface FebruaryWaffleAccentProps {
  cabinetStyle: CabinetStyle;
  forExport?: boolean;
  onDismiss?: () => void;
}

const VISIT_MS = 7000;

/** Front-face grid geometry (4 × 4 pockets inside a golden rim). */
const POCKET_COLUMNS = [25, 39.25, 53.5, 67.75];
const POCKET_ROWS = [37, 51.25, 65.5, 79.75];
const POCKET_SIZE = 11.25;

function LoveFace({ heart }: { heart: string }) {
  return (
    <g className="waffle-love-face">
      <use href={heart} x="37" y="58" />
      <use href={heart} x="65" y="58" />
      <g fill="#ff8e89">
        <ellipse cx="30" cy="69" rx="6" ry="3" />
        <ellipse cx="72" cy="69" rx="6" ry="3" />
      </g>
      <path d="M42 70Q51 73 60 70C59 84 43 84 42 70Z" fill="#471d0d" stroke="#471d0d" strokeWidth="2" strokeLinejoin="round" />
      <path d="M45 77Q51 73 57 77Q51 84 45 77Z" fill="#ff9390" />
    </g>
  );
}

function LoveHearts({ heart }: { heart: string }) {
  return (
    <>
      <g className="waffle-hearts">
        {[[9, 26, .7], [65, 14, .9], [93, 33, .65], [97, 57, .85]].map(([x, y, scale], index) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}>
            <use href={heart} style={{ animationDelay: `${-index * 270}ms` }} />
          </g>
        ))}
      </g>
      <g className="waffle-trail">
        {[71, 82, 61].map((y, index) => (
          <g key={y} transform={`translate(88 ${y})`}>
            <use href={heart} style={{ '--order': index } as React.CSSProperties} />
          </g>
        ))}
      </g>
      <g className="waffle-valentine" transform="translate(-12 19)">
        <g>
          <use href={heart} transform="scale(1.34)" />
          <path d="M-17 -11v7m-3.5 -3.5h7M14 4v6m-3 -3h6" stroke="#ffda83" strokeWidth="2" strokeLinecap="round" />
        </g>
      </g>
    </>
  );
}

function WaffleFeet() {
  return (
    <g className="waffle-feet">
      {[51, 57].map(x => (
        <g key={x} transform={`translate(${x} 96)`}>
          <g className="waffle-foot">
            <path d="M0 -22V0" stroke="#ab632c" strokeWidth="5" />
            <ellipse rx="8" ry="4.5" fill="#c57932" stroke="#69350f" strokeWidth="1.5" />
            <path d="M-5 -1Q-3 -3 0 -2.5" stroke="#ffbe6e" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        </g>
      ))}
    </g>
  );
}

/** Disturbing the sleepy waffle sends it across the cornice to visit the honeypot. */
export function FebruaryWaffleAccent({
  cabinetStyle,
  forExport = false,
  onDismiss,
}: FebruaryWaffleAccentProps) {
  const [inLove, setInLove] = useState(false);
  const [closing, setClosing] = useState(false);
  const [dismissedLocally, setDismissedLocally] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!inLove) return;
    const timer = window.setTimeout(() => setInLove(false), VISIT_MS);
    return () => window.clearTimeout(timer);
  }, [inLove]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  if (dismissedLocally) return null;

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

  const visiting = inLove && !forExport;
  return (
    <div className="february-waffle-path" data-cabinet-style={cabinetStyle}>
      <div
        className="february-waffle-accent"
        data-in-love={visiting || undefined}
        data-static={forExport || undefined}
        data-closing={(!forExport && closing) || undefined}
        data-testid="bookshelf-february-waffle"
        style={{ '--visit': `${VISIT_MS}ms` } as React.CSSProperties}
      >
        {!forExport && (
          <div className="february-waffle-controls">
            <button
              type="button"
              onClick={() => !closing && setInLove(true)}
              aria-label="Disturb grumpy February waffle"
              title="Disturb grumpy waffle"
              data-testid="february-waffle-trigger"
              className="february-waffle-trigger"
            />
            <span role="status" className="sr-only">{inLove ? 'The waffle is in love!' : ''}</span>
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
        <Waffle inLove={visiting} />
      </div>
    </div>
  );
}

function Waffle({ inLove }: { inLove: boolean }) {
  const uid = useId().replace(/:/g, '');
  const ids = {
    ground: `${uid}-ground`,
    face: `${uid}-face`,
    edge: `${uid}-edge`,
    pocket: `${uid}-pocket`,
    syrup: `${uid}-syrup`,
    butter: `${uid}-butter`,
    eyeWhite: `${uid}-eye-white`,
    heart: `${uid}-heart`,
    rose: `${uid}-rose`,
    eyeLClip: `${uid}-eye-l-clip`,
    eyeRClip: `${uid}-eye-r-clip`,
  };

  // Eye almonds: inner corners pulled low for a permanent scowl
  const eyeLPath = 'M30.6 55.6 L45 58.8 C44 62.6 40.6 64.4 37 64 C33.2 63.6 30.8 60.6 30.6 55.6 Z';
  const eyeRPath = 'M59 58.8 L73.4 55.6 C73.2 60.6 70.8 63.6 67 64 C63.4 64.4 60 62.6 59 58.8 Z';

  return (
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

        {inLove && (
          <>
            <radialGradient id={ids.rose} cx=".35" cy=".2" r=".85">
              <stop stopColor="#ff9293" />
              <stop offset=".5" stopColor="#ff3455" />
              <stop offset="1" stopColor="#bf123c" />
            </radialGradient>
            <g id={ids.heart}>
              <path d="M0 8C-3 5 -12 0 -8 -6Q-4 -10 0 -5Q4 -10 8 -6C12 0 3 5 0 8Z"
                fill={`url(#${ids.rose})`} stroke="#ffe2b2" strokeWidth="1.15" />
              <path d="M-6 -3Q-6 -5 -4 -5" stroke="#fff7e5" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          </>
        )}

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

        {inLove && <WaffleFeet />}
        <g className="waffle-pose">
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

            {inLove ? <LoveFace heart={`#${ids.heart}`} /> : (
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
            )}
          </g>
        </g>
        {inLove && <LoveHearts heart={`#${ids.heart}`} />}
      </g>
    </svg>
  );
}
