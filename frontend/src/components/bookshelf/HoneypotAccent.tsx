import React, { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { CabinetStyle } from '@bookshelf/shared';

interface HoneypotAccentProps {
  shelfId: string;
  cabinetStyle: CabinetStyle;
  forExport?: boolean;
  onDismiss?: () => void;
}

/**
 * Hand-thrown glazed stoneware honeypot perched on the upper-left corner of the
 * wooden bookcase crown. On initial mount ("new start"), on switching shelves
 * ("change shelf"), or on click, warm translucent amber honey brims over the
 * ceramic lip, pools on the wooden cornice, and oozes slowly down the left stile.
 */
export function HoneypotAccent({
  shelfId,
  cabinetStyle,
  forExport = false,
  onDismiss,
}: HoneypotAccentProps) {
  const uid = useId().replace(/:/g, '');
  const [pourCycle, setPourCycle] = useState(0);
  const [closing, setClosing] = useState(false);
  const [dismissedLocally, setDismissedLocally] = useState(false);
  const lastShelfIdRef = useRef(shelfId);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (lastShelfIdRef.current !== shelfId) {
      lastShelfIdRef.current = shelfId;
      setPourCycle((cycle) => cycle + 1);
    }
  }, [shelfId]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  if (dismissedLocally) return null;

  const ids = {
    ceramicBody: `${uid}-ceramic-body`,
    ceramicRim: `${uid}-ceramic-rim`,
    ceramicFoot: `${uid}-ceramic-foot`,
    ceramicShadow: `${uid}-ceramic-shadow`,
    potInterior: `${uid}-pot-interior`,
    woodDipper: `${uid}-wood-dipper`,
    woodHead: `${uid}-wood-head`,
    honeyBody: `${uid}-honey-body`,
    honeyDeep: `${uid}-honey-deep`,
    honeyDrop: `${uid}-honey-drop`,
    honeyPuddle: `${uid}-honey-puddle`,
    honeyGloss: `${uid}-honey-gloss`,
    ceramicSheen: `${uid}-ceramic-sheen`,
    dropShadow: `${uid}-drop-shadow`,
    potClip: `${uid}-pot-clip`,
  };

  const replayPour = () => {
    if (forExport || closing) return;
    setPourCycle((cycle) => cycle + 1);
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

  return (
    <div
      className="honeypot-accent"
      data-cabinet-style={cabinetStyle}
      data-static={forExport ? 'true' : undefined}
      data-closing={closing ? 'true' : undefined}
      data-testid="bookshelf-honeypot"
      data-pour-cycle={pourCycle}
    >
      {/* Interactive pot head region: click pot to pour, hover to reveal close button */}
      {!forExport && (
        <div className="honeypot-head">
          <button
            type="button"
            onClick={replayPour}
            aria-label="Pour fresh honey"
            title="Pour fresh honey"
            data-testid="honeypot-trigger"
            className="honeypot-trigger"
          />
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Hide honeypot"
            title="Hide honeypot"
            data-testid="honeypot-close-btn"
            className="honeypot-dismiss"
          >
            <X className="w-3 h-3" strokeWidth={1.75} />
          </button>
        </div>
      )}

      <svg
        key={pourCycle}
        viewBox="0 0 112 206"
        width={112}
        height={206}
        fill="none"
        aria-hidden="true"
        className="honeypot-svg"
      >
        <defs>
          {/* Warm linen-stoneware ceramic body lit from upper-right gallery lamp */}
          <radialGradient id={ids.ceramicBody} cx="64%" cy="32%" r="68%" fx="68%" fy="28%">
            <stop offset="0%" stopColor="#faf4e8" />
            <stop offset="34%" stopColor="#e6dac4" />
            <stop offset="68%" stopColor="#c5b193" />
            <stop offset="90%" stopColor="#947e63" />
            <stop offset="100%" stopColor="#6f5a44" />
          </radialGradient>

          {/* Glazed stoneware turned lip */}
          <linearGradient id={ids.ceramicRim} x1="16" y1="22" x2="60" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8d7860" />
            <stop offset="28%" stopColor="#d7c8ae" />
            <stop offset="66%" stopColor="#f5ede0" />
            <stop offset="100%" stopColor="#a79276" />
          </linearGradient>

          {/* Unglazed raw terracotta foot ring where pottery meets timber */}
          <linearGradient id={ids.ceramicFoot} x1="19" y1="62" x2="57" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#5a3620" />
            <stop offset="40%" stopColor="#9c6543" />
            <stop offset="72%" stopColor="#b87d56" />
            <stop offset="100%" stopColor="#6b4127" />
          </linearGradient>

          {/* Soft grounded contact shadow beneath foot */}
          <radialGradient id={ids.ceramicShadow} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#120903" stopOpacity="0.62" />
            <stop offset="62%" stopColor="#120903" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#120903" stopOpacity="0" />
          </radialGradient>

          {/* Deep honey pool inside open stoneware mouth */}
          <radialGradient id={ids.potInterior} cx="52%" cy="58%" r="58%">
            <stop offset="0%" stopColor="#f5b942" />
            <stop offset="52%" stopColor="#be6c12" />
            <stop offset="100%" stopColor="#572905" />
          </radialGradient>

          {/* Turned beechwood honey dipper shaft */}
          <linearGradient id={ids.woodDipper} x1="42" y1="25" x2="77" y2="6" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7a4e24" />
            <stop offset="40%" stopColor="#bd8d52" />
            <stop offset="75%" stopColor="#dfb67c" />
            <stop offset="100%" stopColor="#996a36" />
          </linearGradient>

          {/* Honey-coated grooved dipper bulb */}
          <linearGradient id={ids.woodHead} x1="41" y1="24" x2="55" y2="15" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#864508" />
            <stop offset="48%" stopColor="#d9891c" />
            <stop offset="82%" stopColor="#f4bd4c" />
            <stop offset="100%" stopColor="#a4590e" />
          </linearGradient>

          {/* Translucent wildflower honey body gradient */}
          <linearGradient id={ids.honeyBody} x1="0%" y1="0%" x2="100%" y2="92%">
            <stop offset="0%" stopColor="#f7ca59" stopOpacity="0.96" />
            <stop offset="28%" stopColor="#e39923" stopOpacity="0.95" />
            <stop offset="72%" stopColor="#bd6a0f" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#854106" stopOpacity="0.96" />
          </linearGradient>

          {/* Richer vertical refraction for long tendrils */}
          <linearGradient id={ids.honeyDeep} x1="25%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#e8a128" stopOpacity="0.93" />
            <stop offset="45%" stopColor="#d17c14" stopOpacity="0.95" />
            <stop offset="82%" stopColor="#f0b238" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#9b4e09" stopOpacity="0.97" />
          </linearGradient>

          {/* Plump teardrop refraction: glowing honey core with dark amber rim */}
          <radialGradient id={ids.honeyDrop} cx="42%" cy="38%" r="62%" fx="38%" fy="32%">
            <stop offset="0%" stopColor="#ffecab" stopOpacity="0.98" />
            <stop offset="28%" stopColor="#f5be44" stopOpacity="0.96" />
            <stop offset="70%" stopColor="#c97211" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#7a3906" stopOpacity="0.98" />
          </radialGradient>

          {/* Horizontal amber puddle resting on top of the wooden crown */}
          <linearGradient id={ids.honeyPuddle} x1="10" y1="65" x2="54" y2="70" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9d4f08" stopOpacity="0.9" />
            <stop offset="30%" stopColor="#df921e" stopOpacity="0.95" />
            <stop offset="68%" stopColor="#f6c34d" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#ad5c0c" stopOpacity="0.9" />
          </linearGradient>

          {/* Warm specular cream highlight for liquid honey sheen */}
          <linearGradient id={ids.honeyGloss} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fff8dc" stopOpacity="0.82" />
            <stop offset="60%" stopColor="#ffe79e" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#ffd36b" stopOpacity="0.06" />
          </linearGradient>

          {/* Tapered soft ceramic shoulder sheen */}
          <linearGradient id={ids.ceramicSheen} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fffdf7" stopOpacity="0" />
            <stop offset="28%" stopColor="#fffdf7" stopOpacity="0.46" />
            <stop offset="72%" stopColor="#fffdf7" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#fffdf7" stopOpacity="0" />
          </linearGradient>

          {/* Subtle contact shadow cast by honey onto the timber grain */}
          <filter id={ids.dropShadow} x="-22%" y="-10%" width="144%" height="128%">
            <feDropShadow dx="0.8" dy="1.4" stdDeviation="1.2" floodColor="#230e02" floodOpacity="0.42" />
          </filter>

          {/* Clip path matching stoneware belly for throwing rings & glaze dip */}
          <clipPath id={ids.potClip}>
            <path d="M23 26 C14 31 11 40 12 49 C13 57 18 62 22 65 L54 65 C58 62 63 57 64 49 C65 40 62 31 53 26 Z" />
          </clipPath>
        </defs>

        {/* ==============================================================
            1. GROUNDED CONTACT SHADOW ON THE TOP OF THE BOOKCASE CROWN
           ============================================================== */}
        <ellipse cx="38" cy="66.8" rx="23.5" ry="3.4" fill={`url(#${ids.ceramicShadow})`} />

        {/* ==============================================================
            2. WOOD-TOP HONEY PUDDLE & STAGGERED VISCOUS DRIP TENDRILS
               (Spilling over the crown fascia and down the left wooden stile)
           ============================================================== */}
        <g filter={`url(#${ids.dropShadow})`}>
          {/* Expanding amber honey puddle along the crown top edge */}
          <g className="honey-puddle">
            <path
              d="M11.5 66.2 C14 64.4 20.5 64.2 29 64.4 C38 64.6 46.5 64.8 52.2 66.4 C53.4 66.8 53.2 68.4 51.2 68.8 C44 69.5 34 69.2 24 69.3 C16.5 69.4 11.4 68.6 10.8 67.3 C10.5 66.8 10.9 66.5 11.5 66.2 Z"
              fill={`url(#${ids.honeyPuddle})`}
            />
            <path
              d="M17.5 66.2 C24.5 65.5 35.5 65.5 44.5 66.3"
              stroke="#fff7da"
              strokeOpacity="0.58"
              strokeWidth="1.15"
              strokeLinecap="round"
            />
          </g>

          {/* Tendril B: short plump corner bead hugging the outer-left bevel */}
          <g className="honey-drip-left">
            <path
              d="M11.2 66.8 C11.2 66.8 16.9 66.8 17.1 66.8 C16.4 72 16.2 79 16.5 87 C16.8 92.2 17.6 95.6 16.5 98.4 C15.7 100.3 13.4 100.4 12.5 98.5 C11.4 96.1 12.2 91.5 12.1 84.5 C12 77.5 11.6 71.5 11.2 66.8 Z"
              fill={`url(#${ids.honeyDeep})`}
            />
            <path
              d="M13.5 72.5 C13.5 79.5 13.4 87.5 13.7 94.5"
              stroke={`url(#${ids.honeyGloss})`}
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <ellipse cx="14" cy="96.6" rx="1.15" ry="1.8" fill="#fff7da" fillOpacity="0.65" />
          </g>

          {/* Tendril A: primary viscous strand creeping down the left wooden stile */}
          <g className="honey-drip-main">
            <path
              d="M17.4 66.8 C21.5 66.6 26.8 66.6 28.4 66.9 C27 73 25.8 83 25.6 96 C25.4 109.5 25.2 123 25.9 134 C26.4 140.4 27.2 144.6 25.2 147.8 C23.8 150 20.4 150 19.1 147.7 C17.4 144.6 18.4 139.6 18.9 133 C19.5 122 19.3 108.5 19.1 95.5 C18.9 82.8 18.2 72.8 17.4 66.8 Z"
              fill={`url(#${ids.honeyDeep})`}
            />
            {/* Crisp specular light streak down the rounded liquid ridge */}
            <path
              d="M21 72 C20.8 86 20.9 107 20.7 129 C20.6 135 20.4 140 20.9 144.2"
              stroke={`url(#${ids.honeyGloss})`}
              strokeWidth="1.65"
              strokeLinecap="round"
            />
            {/* Warm inner bottom meniscus highlight */}
            <ellipse cx="21.4" cy="145.6" rx="1.5" ry="2.4" fill="#fff8de" fillOpacity="0.72" />
            <path
              d="M24.2 144.6 C24.6 146.4 23.6 148.2 22.1 148.5"
              stroke="#6c3104"
              strokeOpacity="0.52"
              strokeWidth="1"
              strokeLinecap="round"
            />
          </g>

          {/* Tendril C: medium honey tongue creeping just over the crown fascia */}
          <g className="honey-drip-mid">
            <path
              d="M30.2 66.8 C33.5 66.8 36.8 66.8 38.4 66.9 C37.4 71.2 36.8 77.6 37 83.2 C37.2 86.8 37.9 89.2 36.4 91.5 C35.3 93.1 32.8 93.1 31.8 91.4 C30.5 89.2 31.3 86.4 31.4 82.8 C31.5 77.4 31 71.2 30.2 66.8 Z"
              fill={`url(#${ids.honeyBody})`}
            />
            <path
              d="M33.2 71.5 C33.1 77.2 33.1 83.4 33.3 88.2"
              stroke={`url(#${ids.honeyGloss})`}
              strokeWidth="1.25"
              strokeLinecap="round"
            />
            <ellipse cx="33.5" cy="89.4" rx="1.1" ry="1.6" fill="#fff7db" fillOpacity="0.68" />
          </g>

          {/* Bead D: tiny glossy bead clinging strictly to the crown plank bevel */}
          <g className="honey-drip-far">
            <path
              d="M43.2 66.8 C45.4 66.8 47.6 66.8 48.6 66.9 C47.9 70.2 47.9 73.6 48.2 76.2 C48.4 78.2 47.3 79.8 45.9 79.8 C44.5 79.8 43.4 78.2 43.6 76.2 C43.9 73.6 43.8 70.2 43.2 66.8 Z"
              fill={`url(#${ids.honeyBody})`}
            />
            <ellipse cx="45.2" cy="76.8" rx="0.9" ry="1.35" fill="#fff7da" fillOpacity="0.65" />
          </g>

          {/* Primary falling teardrop (detaches from Tendril A right after the pour) */}
          <g className="honey-drop-fall">
            <path
              d="M22.2 145.5 C22.2 145.5 25.8 151.6 25.8 154.8 C25.8 157.1 24.2 158.9 22.2 158.9 C20.2 158.9 18.6 157.1 18.6 154.8 C18.6 151.6 22.2 145.5 22.2 145.5 Z"
              fill={`url(#${ids.honeyDrop})`}
            />
            <ellipse
              cx="21"
              cy="154.2"
              rx="1.15"
              ry="1.85"
              transform="rotate(-10 21 154.2)"
              fill="#fff9e2"
              fillOpacity="0.82"
            />
          </g>

          {/* Slow calm ambient weeping droplet (continues gently after the initial pour settles) */}
          <g className="honey-drop-ambient">
            <path
              d="M22.2 146 C22.2 146 25.2 151.2 25.2 153.9 C25.2 155.8 23.9 157.4 22.2 157.4 C20.5 157.4 19.2 155.8 19.2 153.9 C19.2 151.2 22.2 146 22.2 146 Z"
              fill={`url(#${ids.honeyDrop})`}
            />
            <ellipse
              cx="21.2"
              cy="153.4"
              rx="0.95"
              ry="1.5"
              transform="rotate(-10 21.2 153.4)"
              fill="#fff9e2"
              fillOpacity="0.78"
            />
          </g>
        </g>

        {/* ==============================================================
            3. GLAZED STONEWARE HONEYPOT & TURNED BEECHWOOD DIPPER
           ============================================================== */}
        <g className="honeypot-vessel">
          {/* Unglazed stoneware foot ring */}
          <path
            d="M21 63.2 C25 65.8 51 65.8 55 63.2 L53.8 66.2 C48.5 67.6 27.5 67.6 22.2 66.2 Z"
            fill={`url(#${ids.ceramicFoot})`}
          />

          {/* Main hand-thrown glazed stoneware pot belly */}
          <path
            d="M23 26 C14 31 11 40 12 49 C13 57 18 62 22 65 L54 65 C58 62 63 57 64 49 C65 40 62 31 53 26 Z"
            fill={`url(#${ids.ceramicBody})`}
          />

          {/* Interior pottery surface craftsmanship: dipped warm honey-clay band & throwing rings */}
          <g clipPath={`url(#${ids.potClip})`}>
            {/* Warm ochre-clay lower glaze dip (Japanese/Nordic craft stoneware) */}
            <path
              d="M9 48.5 C21 51.6 55 51.6 67 48.5 L67 67 L9 67 Z"
              fill="#b07c49"
              fillOpacity="0.28"
            />
            {/* Delicate wheel-thrown pottery ribs */}
            <path d="M12 36 C25 39.2 51 39.2 64 36" stroke="#6d5841" strokeOpacity="0.18" strokeWidth="0.85" />
            <path d="M12 37 C25 40.2 51 40.2 64 37" stroke="#fff9ee" strokeOpacity="0.28" strokeWidth="0.7" />
            <path d="M11 45.5 C24 49 52 49 65 45.5" stroke="#6d5841" strokeOpacity="0.16" strokeWidth="0.85" />
            <path d="M12 54.5 C25 57.6 51 57.6 64 54.5" stroke="#5c4632" strokeOpacity="0.18" strokeWidth="0.85" />
            {/* Soft studio specular reflection along right shoulder */}
            <path
              d="M52.4 31.8 C57.2 37.2 58.6 46.2 56.1 55.2"
              stroke={`url(#${ids.ceramicSheen})`}
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            {/* Subtle warm shadow contour on left cheek */}
            <path
              d="M15.4 38 C14 45 14.8 53 18.5 59.5"
              stroke="#513f2e"
              strokeOpacity="0.28"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>

          {/* Subtle stoneware contour hairline */}
          <path
            d="M23 26 C14 31 11 40 12 49 C13 57 18 62 22 65 L54 65 C58 62 63 57 64 49 C65 40 62 31 53 26"
            stroke="#5a4532"
            strokeOpacity="0.34"
            strokeWidth="0.9"
          />

          {/* Flared stoneware collar rim (back & full ring) */}
          <ellipse cx="38" cy="24.5" rx="18.5" ry="5.4" fill={`url(#${ids.ceramicRim})`} stroke="#6e5942" strokeOpacity="0.35" strokeWidth="0.8" />

          {/* Recessed open mouth filled with warm wildflower honey */}
          <ellipse cx="38" cy="24.1" rx="14.2" ry="3.6" fill={`url(#${ids.potInterior})`} />

          {/* Turned beechwood honey dipper resting inside the honey pool and rising over the back rim */}
          <g className="honeypot-dipper">
            {/* Tapered wooden handle */}
            <path
              d="M44.5 22.8 L76.5 4.8 C77.6 4.2 79 4.7 79.4 5.9 C79.8 7 79.2 8.2 78.2 8.8 L47.2 26.2 Z"
              fill={`url(#${ids.woodDipper})`}
            />
            {/* Top specular sheen on beechwood handle */}
            <path
              d="M52 19.2 L76.6 5.6"
              stroke="#f7dfba"
              strokeOpacity="0.58"
              strokeWidth="1.05"
              strokeLinecap="round"
            />
            {/* Turned grooved honey-dipper head partially resting inside the open mouth */}
            <g transform="rotate(-30 45.2 22.6)">
              <ellipse cx="45.2" cy="22.6" rx="6.4" ry="4.7" fill={`url(#${ids.woodHead})`} />
              <path d="M41.1 19 C40.4 21.2 40.4 24 41.1 26.2" stroke="#632e05" strokeOpacity="0.58" strokeWidth="1.15" strokeLinecap="round" />
              <path d="M44.2 18.2 C43.5 21 43.5 24.2 44.2 27" stroke="#632e05" strokeOpacity="0.58" strokeWidth="1.15" strokeLinecap="round" />
              <path d="M47.3 18.5 C46.7 21.1 46.7 24.1 47.3 26.7" stroke="#632e05" strokeOpacity="0.58" strokeWidth="1.15" strokeLinecap="round" />
              <path d="M42.4 19.5 L48.4 19.5" stroke="#fff2c4" strokeOpacity="0.62" strokeWidth="1" strokeLinecap="round" />
            </g>
            {/* Tiny glistening honey bead sliding off the grooved dipper back into the pot */}
            <ellipse
              className="honey-dipper-bead"
              cx="50.6"
              cy="22.5"
              rx="1.75"
              ry="2.4"
              fill={`url(#${ids.honeyDrop})`}
            />
          </g>

          {/* Front lip arc so the dipper sits authentically inside the pot mouth */}
          <path
            d="M19.8 25.2 C23.2 29.8 52.8 29.8 56.2 25.2 C53.4 28.4 22.6 28.4 19.8 25.2 Z"
            fill={`url(#${ids.ceramicRim})`}
          />
          <path
            d="M27.5 25.4 C32.5 26.8 43.5 26.8 48.5 25.2"
            stroke="#ffe8a3"
            strokeOpacity="0.56"
            strokeWidth="1.1"
            strokeLinecap="round"
          />

          {/* Brimming amber honey spilling over the front ceramic lip & gliding down the pot's left shoulder */}
          <g className="honey-pot-spill" filter={`url(#${ids.dropShadow})`}>
            <path
              d="M21 24.2 C25 27.6 36.5 28.4 45.5 27.1 C47.6 26.8 48.5 27.6 47.4 29.2 C46.2 30.8 44.3 33.4 43.5 36.2 C42.8 38.4 40.3 38.5 39.8 36.2 C39.3 33.8 38.9 31.2 36.2 31 C33.2 30.8 32 33.6 31.8 38.4 C31.6 43.8 31.8 49.4 30.8 54.4 C30.1 57.8 29.4 62 30.6 66.2 C31 67.3 29.2 68.1 24.8 68.1 C20.4 68.1 18.8 67.3 19.2 66.1 C19.4 61.5 18.2 56.2 17.6 50.8 C17 44.8 18 37.5 19.6 31.8 C20.3 29.4 19.2 26.4 21 24.2 Z"
              fill={`url(#${ids.honeyBody})`}
            />
            {/* Glossy amber rim meniscus highlight */}
            <path
              d="M22.5 26.2 C27.8 28.4 36.2 28.8 43.8 27.8"
              stroke="#fff7da"
              strokeOpacity="0.72"
              strokeWidth="1.35"
              strokeLinecap="round"
            />
            {/* Specular highlight ribbon running down the spilling pot glaze */}
            <path
              d="M23.2 32 C21.8 39 21.8 47.5 23 56.5 C23.4 59.5 23.8 62.5 23.6 64.8"
              stroke={`url(#${ids.honeyGloss})`}
              strokeWidth="2"
              strokeLinecap="round"
            />
            {/* Small specular bead on the shorter right-lip glaze tongue */}
            <ellipse cx="41.4" cy="34.8" rx="1.05" ry="1.65" fill="#fff7da" fillOpacity="0.72" />
          </g>
        </g>
      </svg>
    </div>
  );
}
