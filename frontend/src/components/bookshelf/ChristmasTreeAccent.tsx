import React, { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { CabinetStyle } from '@bookshelf/shared';

interface ChristmasTreeAccentProps {
  cabinetStyle: CabinetStyle;
  forExport?: boolean;
  onDismiss?: () => void;
}

interface BaubleSpec {
  cx: number;
  cy: number;
  r: number;
  tone: 'crimson' | 'brass' | 'ivory';
}

interface FairyLightSpec {
  cx: number;
  cy: number;
  haloR: number;
  group: 'g1' | 'g2' | 'g3';
  sparkle?: boolean;
}

const BAUBLES: readonly BaubleSpec[] = [
  { cx: 47.4, cy: 37.8, r: 2.25, tone: 'crimson' },
  { cx: 57.6, cy: 40.4, r: 2.15, tone: 'ivory' },
  { cx: 42.4, cy: 50.2, r: 2.55, tone: 'brass' },
  { cx: 61.2, cy: 53.6, r: 2.7, tone: 'crimson' },
  { cx: 40.2, cy: 67.6, r: 2.9, tone: 'crimson' },
  { cx: 54.4, cy: 73.8, r: 2.65, tone: 'ivory' },
  { cx: 66.8, cy: 71.2, r: 2.8, tone: 'brass' },
];

const FAIRY_LIGHTS: readonly FairyLightSpec[] = [
  { cx: 50.2, cy: 26.6, haloR: 7.4, group: 'g1', sparkle: true },
  { cx: 55.4, cy: 34.0, haloR: 7.0, group: 'g2' },
  { cx: 42.0, cy: 39.2, haloR: 7.4, group: 'g3', sparkle: true },
  { cx: 52.4, cy: 44.6, haloR: 7.2, group: 'g1' },
  { cx: 62.4, cy: 48.2, haloR: 7.6, group: 'g2', sparkle: true },
  { cx: 35.8, cy: 50.6, haloR: 7.4, group: 'g3' },
  { cx: 46.8, cy: 57.6, haloR: 8.0, group: 'g2', sparkle: true },
  { cx: 56.6, cy: 59.8, haloR: 7.4, group: 'g1' },
  { cx: 30.8, cy: 63.6, haloR: 7.8, group: 'g1' },
  { cx: 69.4, cy: 63.4, haloR: 8.2, group: 'g3', sparkle: true },
  { cx: 26.2, cy: 74.8, haloR: 7.8, group: 'g3' },
  { cx: 48.0, cy: 72.2, haloR: 7.8, group: 'g2' },
  { cx: 60.8, cy: 75.0, haloR: 8.2, group: 'g1', sparkle: true },
  { cx: 76.2, cy: 74.8, haloR: 7.8, group: 'g2' },
];

/**
 * Understated tabletop Nordic spruce seated in a hand-thrown stoneware & terracotta
 * planter on the upper-right cornice of the wooden bookcase. Decorated with warm
 * incandescent string lighting, fine brushed-brass bead garland, restrained matte
 * ornaments, and a Moravian brass star finial. Click to toggle the lights; hover or
 * focus to reveal the close button. Displayed seasonally until 2 January 2027.
 */
export function ChristmasTreeAccent({
  cabinetStyle,
  forExport = false,
  onDismiss,
}: ChristmasTreeAccentProps) {
  const uid = useId().replace(/:/g, '');
  const [lightsOn, setLightsOn] = useState(true);
  const [closing, setClosing] = useState(false);
  const [dismissedLocally, setDismissedLocally] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  if (dismissedLocally) return null;

  const isLit = forExport ? true : lightsOn;

  const ids = {
    potShadow: `${uid}-pot-shadow`,
    crownGlow: `${uid}-crown-glow`,
    potBody: `${uid}-pot-body`,
    potFoot: `${uid}-pot-foot`,
    potGlaze: `${uid}-pot-glaze`,
    potRim: `${uid}-pot-rim`,
    potSoil: `${uid}-pot-soil`,
    potClip: `${uid}-pot-clip`,
    trunk: `${uid}-trunk`,
    boughBack: `${uid}-bough-back`,
    boughFront: `${uid}-bough-front`,
    boughTop: `${uid}-bough-top`,
    ambientGlow: `${uid}-ambient-glow`,
    starBrass: `${uid}-star-brass`,
    starGlow: `${uid}-star-glow`,
    baubleCrimson: `${uid}-bauble-crimson`,
    baubleBrass: `${uid}-bauble-brass`,
    baubleIvory: `${uid}-bauble-ivory`,
    lightHalo: `${uid}-light-halo`,
    lightCore: `${uid}-light-core`,
    boughShadow: `${uid}-bough-shadow`,
  };

  const toggleLights = () => {
    if (forExport || closing) return;
    setLightsOn((prev) => !prev);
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

  const baubleFill = (tone: BaubleSpec['tone']) => {
    if (tone === 'crimson') return `url(#${ids.baubleCrimson})`;
    if (tone === 'brass') return `url(#${ids.baubleBrass})`;
    return `url(#${ids.baubleIvory})`;
  };

  return (
    <div
      className="christmas-tree-accent"
      data-cabinet-style={cabinetStyle}
      data-lights={isLit ? 'on' : 'off'}
      data-static={forExport ? 'true' : undefined}
      data-closing={closing ? 'true' : undefined}
      data-testid="bookshelf-christmas-tree"
    >
      {/* Interactive region: click tree to toggle lighting, hover/focus to reveal close button */}
      {!forExport && (
        <div className="christmas-tree-controls">
          <button
            type="button"
            onClick={toggleLights}
            aria-pressed={lightsOn}
            aria-label={lightsOn ? 'Turn off holiday tree lights' : 'Turn on holiday tree lights'}
            title={lightsOn ? 'Turn off tree lights' : 'Turn on tree lights'}
            data-testid="christmas-tree-trigger"
            className="christmas-tree-trigger"
          />
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Hide holiday tree"
            title="Hide holiday tree"
            data-testid="christmas-tree-close-btn"
            className="christmas-tree-dismiss"
          >
            <X className="w-3 h-3" strokeWidth={1.75} />
          </button>
        </div>
      )}

      <svg
        viewBox="0 0 104 112"
        width={104}
        height={112}
        fill="none"
        aria-hidden="true"
        className="christmas-tree-svg"
      >
        <defs>
          {/* Soft grounded contact shadow beneath stoneware planter on the wood cornice */}
          <radialGradient id={ids.potShadow} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#120903" stopOpacity="0.68" />
            <stop offset="60%" stopColor="#120903" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#120903" stopOpacity="0" />
          </radialGradient>

          {/* Warm candlelight reflection cast onto the top of the wooden bookcase crown */}
          <radialGradient id={ids.crownGlow} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffd77a" stopOpacity="0.46" />
            <stop offset="52%" stopColor="#e8a43a" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#d48926" stopOpacity="0" />
          </radialGradient>

          {/* Warm terracotta-clay planter lit from upper-left gallery lamp */}
          <linearGradient id={ids.potBody} x1="34" y1="84" x2="70" y2="99" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#d1936a" />
            <stop offset="30%" stopColor="#b06f47" />
            <stop offset="70%" stopColor="#7f492c" />
            <stop offset="100%" stopColor="#522c19" />
          </linearGradient>

          {/* Smoked unglazed terracotta foot ring resting on timber */}
          <linearGradient id={ids.potFoot} x1="40" y1="100" x2="64" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#855134" />
            <stop offset="45%" stopColor="#663921" />
            <stop offset="100%" stopColor="#3c1f11" />
          </linearGradient>

          {/* Cream-linen stoneware upper glaze dip (echoing the upper-left honeypot craft) */}
          <linearGradient id={ids.potGlaze} x1="34" y1="82" x2="70" y2="87" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f3eadb" />
            <stop offset="42%" stopColor="#ddd0ba" />
            <stop offset="78%" stopColor="#b9a588" />
            <stop offset="100%" stopColor="#88735a" />
          </linearGradient>

          {/* Rolled glazed rim lip */}
          <linearGradient id={ids.potRim} x1="34" y1="80" x2="70" y2="84" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f6efe2" />
            <stop offset="44%" stopColor="#dfd2bc" />
            <stop offset="100%" stopColor="#8d7860" />
          </linearGradient>

          {/* Dark potting earth & forest moss */}
          <radialGradient id={ids.potSoil} cx="45%" cy="48%" r="58%">
            <stop offset="0%" stopColor="#382c1f" />
            <stop offset="65%" stopColor="#231a12" />
            <stop offset="100%" stopColor="#140e09" />
          </radialGradient>

          {/* Conifer bark trunk */}
          <linearGradient id={ids.trunk} x1="48" y1="74" x2="56" y2="82" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#69462d" />
            <stop offset="55%" stopColor="#462d1b" />
            <stop offset="100%" stopColor="#27170d" />
          </linearGradient>

          {/* Deep recessed evergreen shadow boughs */}
          <linearGradient id={ids.boughBack} x1="22" y1="26" x2="82" y2="80" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1a3426" />
            <stop offset="55%" stopColor="#12261b" />
            <stop offset="100%" stopColor="#0a1710" />
          </linearGradient>

          {/* Primary botanical Nordic spruce boughs (warm left rim from gallery lamp) */}
          <linearGradient id={ids.boughFront} x1="18" y1="28" x2="86" y2="78" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#406d51" />
            <stop offset="28%" stopColor="#2c533c" />
            <stop offset="68%" stopColor="#1b3928" />
            <stop offset="100%" stopColor="#102319" />
          </linearGradient>

          {/* Slightly brighter upper crown foliage catching overhead light */}
          <linearGradient id={ids.boughTop} x1="36" y1="19" x2="66" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4c7c5d" />
            <stop offset="40%" stopColor="#315b42" />
            <stop offset="100%" stopColor="#173223" />
          </linearGradient>

          {/* Warm incandescent aura cast onto the study wall behind the lit tree */}
          <radialGradient id={ids.ambientGlow} cx="50%" cy="54%" r="50%">
            <stop offset="0%" stopColor="#ffcf6e" stopOpacity="0.48" />
            <stop offset="44%" stopColor="#eea83e" stopOpacity="0.22" />
            <stop offset="76%" stopColor="#d98b24" stopOpacity="0.07" />
            <stop offset="100%" stopColor="#d48926" stopOpacity="0" />
          </radialGradient>

          {/* Brushed antique brass star finial */}
          <linearGradient id={ids.starBrass} x1="46" y1="7" x2="58" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fff8dc" />
            <stop offset="40%" stopColor="#e8bf66" />
            <stop offset="82%" stopColor="#b28230" />
            <stop offset="100%" stopColor="#724f16" />
          </linearGradient>

          <radialGradient id={ids.starGlow} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff3c4" stopOpacity="0.78" />
            <stop offset="42%" stopColor="#f7c252" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#f2b84b" stopOpacity="0" />
          </radialGradient>

          {/* Studio-lit matte & satin ornaments */}
          <radialGradient id={ids.baubleCrimson} cx="35%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#df6a72" />
            <stop offset="32%" stopColor="#a42530" />
            <stop offset="76%" stopColor="#69121a" />
            <stop offset="100%" stopColor="#3d080d" />
          </radialGradient>

          <radialGradient id={ids.baubleBrass} cx="35%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#fff4cf" />
            <stop offset="36%" stopColor="#dcaf54" />
            <stop offset="78%" stopColor="#996d24" />
            <stop offset="100%" stopColor="#5e3f10" />
          </radialGradient>

          <radialGradient id={ids.baubleIvory} cx="36%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="40%" stopColor="#ece2cf" />
            <stop offset="80%" stopColor="#b8a890" />
            <stop offset="100%" stopColor="#7e6f5a" />
          </radialGradient>

          {/* Warm incandescent fairy-light halo & bright tungsten core */}
          <radialGradient id={ids.lightHalo} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff4cc" stopOpacity="0.96" />
            <stop offset="28%" stopColor="#ffd16b" stopOpacity="0.56" />
            <stop offset="62%" stopColor="#eda032" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#e59c2d" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={ids.lightCore} cx="42%" cy="38%" r="62%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="48%" stopColor="#fff2bf" />
            <stop offset="85%" stopColor="#f6b947" />
            <stop offset="100%" stopColor="#d9891f" />
          </radialGradient>

          {/* Soft vertical shadow cast between overlapping spruce tiers */}
          <filter id={ids.boughShadow} x="-12%" y="-12%" width="124%" height="132%">
            <feDropShadow dx="0.4" dy="1.4" stdDeviation="1.1" floodColor="#07110c" floodOpacity="0.48" />
          </filter>

          <clipPath id={ids.potClip}>
            <path d="M34 82.4 L39.5 99.2 C44 101.3 60 101.3 64.5 99.2 L70 82.4 Z" />
          </clipPath>
        </defs>

        <g className="christmas-tree-body">
          {/* 1. Warm Ambient Candlelight Aura Behind the Lit Tree */}
          <ellipse
            cx="52"
            cy="53"
            rx="44"
            ry="44"
            fill={`url(#${ids.ambientGlow})`}
            className="tree-ambient-glow"
          />

          {/* 2. Subtle Warm Light Reflection Pool Across the Wooden Crown Cornice */}
          <ellipse
            cx="52"
            cy="103"
            rx="34"
            ry="4.8"
            fill={`url(#${ids.crownGlow})`}
            className="tree-crown-glow"
          />

          {/* 3. Grounded Contact Shadow on Top of the Wooden Crown */}
          <ellipse cx="52" cy="102" rx="22" ry="3.4" fill={`url(#${ids.potShadow})`} />

          {/* 4. Hand-Thrown Terracotta & Glazed Linen-Stoneware Planter Pot */}
          <g className="tree-planter">
            {/* Unglazed raw foot ring */}
            <path
              d="M40 98.6 C44 100.9 60 100.9 64 98.6 L63 101.4 C58.6 102.7 45.4 102.7 41 101.4 Z"
              fill={`url(#${ids.potFoot})`}
            />

            {/* Main tapered terracotta vessel */}
            <path
              d="M34 82.4 L39.5 99.2 C44 101.3 60 101.3 64.5 99.2 L70 82.4 Z"
              fill={`url(#${ids.potBody})`}
            />

            {/* Hand-dipped linen-stoneware glaze collar & wheel-thrown ribs */}
            <g clipPath={`url(#${ids.potClip})`}>
              <path
                d="M31 81 L73 81 L73 88 C65 89.8 58 89.1 51.5 90 C45 90.8 38 89 31 88.2 Z"
                fill={`url(#${ids.potGlaze})`}
              />
              <path
                d="M33 89 C42 90.8 62 90.8 71 89"
                stroke="#633c23"
                strokeOpacity="0.22"
                strokeWidth="0.7"
              />
              <path
                d="M36 93.8 C45 95.6 59 95.6 68 93.8"
                stroke="#58301a"
                strokeOpacity="0.22"
                strokeWidth="0.75"
              />
              <path
                d="M37 94.6 C45 96.4 59 96.4 67 94.6"
                stroke="#f5cfb0"
                strokeOpacity="0.22"
                strokeWidth="0.65"
              />
              {/* Soft gallery-lamp specular edge on left shoulder */}
              <path
                d="M38.5 85.4 L42.5 98.2"
                stroke="#fff6e8"
                strokeOpacity="0.28"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              {/* Cast shadow under lowest pine skirt */}
              <ellipse cx="52" cy="83.1" rx="19" ry="4.2" fill="#180d06" fillOpacity="0.34" />
            </g>

            {/* Subtle ceramic contour hairline */}
            <path
              d="M34 82.4 L39.5 99.2 C44 101.3 60 101.3 64.5 99.2 L70 82.4"
              stroke="#462513"
              strokeOpacity="0.34"
              strokeWidth="0.85"
            />

            {/* Rolled glazed stoneware lip & recessed potting soil */}
            <ellipse
              cx="52"
              cy="81.9"
              rx="18.6"
              ry="3.7"
              fill={`url(#${ids.potRim})`}
              stroke="#6c5842"
              strokeOpacity="0.32"
              strokeWidth="0.75"
            />
            <ellipse cx="52" cy="81.5" rx="15.2" ry="2.5" fill={`url(#${ids.potSoil})`} />

            {/* Woody conifer stem anchored in moss */}
            <path
              d="M48.8 73.6 L55.2 73.6 L56 82.2 C53.8 83 50.2 83 48 82.2 Z"
              fill={`url(#${ids.trunk})`}
            />
            <path
              d="M50.3 74.6 L49.9 81.6"
              stroke="#9e7453"
              strokeOpacity="0.38"
              strokeWidth="0.85"
              strokeLinecap="round"
            />
          </g>

          {/* 5. Sculpted 5-Tier Botanical Nordic Spruce Boughs */}
          <g className="tree-foliage">
            {/* Tier 1: Fuller lower skirt */}
            <path
              d="M52 62 C41 66.4 33 70.6 25.5 73.2 C23 75 19.2 77 15.8 78.6 C22.2 80.6 30 81 37.5 79.9 C42.8 81.8 49.5 82.3 55 81.9 C61 82.4 68 81.3 73 79.8 C79 80.8 84.5 79.7 88.2 77.7 C83.4 75.4 79.8 73.5 76.2 71.8 C70 68.8 61.5 65.4 52 62 Z"
              fill={`url(#${ids.boughBack})`}
            />
            <g filter={`url(#${ids.boughShadow})`}>
              <path
                d="M52 60.4 C45.2 64.4 39.2 67.6 31.6 70.2 C29.8 71.8 23.4 74.8 17.6 77.2 C22.6 78.9 27.2 79 31.8 77.3 C30.6 79.6 34.8 80.8 40.6 79 C41.4 80.9 46.8 81.6 51.8 80.1 C56.2 81.6 61.8 81 63.4 78.9 C68.8 80.6 73.2 79.4 72.2 77.1 C76.8 78.6 81.8 78 86.4 76.1 C80.8 73.6 76.4 71.4 73.2 69.8 C67.2 67.2 59.6 64.2 52 60.4 Z"
                fill={`url(#${ids.boughFront})`}
              />
            </g>

            {/* Tier 2: Mid-lower boughs */}
            <path
              d="M52 50 C43.2 54.4 35.5 58.6 28.4 61.8 C25.6 63.4 23.4 64.8 21.2 66.2 C27.2 68 33.8 68.1 39.8 67 C46 69 58 69 64.2 67.1 C70.2 68.1 76.6 67.7 82.6 65.6 C78.6 63.2 75.2 61.4 71.8 59.8 C65.8 56.8 59 53.6 52 50 Z"
              fill={`url(#${ids.boughBack})`}
            />
            <g filter={`url(#${ids.boughShadow})`}>
              <path
                d="M52 48.6 C45.8 52.8 40.2 56.2 33.8 58.8 C31 60.8 26.8 63 22.8 64.8 C27.2 66.3 31.6 66.1 35.4 64.5 C34.8 66.7 39.2 67.6 44.4 65.7 C46.2 67.6 51.4 68 55.6 66.5 C59.8 67.8 65.2 67.1 66.6 65.2 C71.2 66.7 76.2 66.1 81 64.2 C76.6 61.8 73 59.8 70.2 58.4 C64.8 55.6 58.4 52.6 52 48.6 Z"
                fill={`url(#${ids.boughFront})`}
              />
            </g>

            {/* Tier 3: Mid-upper boughs */}
            <path
              d="M52 38.6 C45.2 42.8 39 46.8 33 49.8 C30.6 51.2 28.8 52.4 27.2 53.6 C32.8 55.4 38.8 55.4 44.5 54.2 C50 55.9 55 55.9 60.5 54.2 C66 55.4 71.8 55 76.8 53 C73.4 50.8 70.6 49.2 67.8 47.8 C62.8 45 57.6 42 52 38.6 Z"
              fill={`url(#${ids.boughBack})`}
            />
            <g filter={`url(#${ids.boughShadow})`}>
              <path
                d="M52 37.4 C46.6 41.6 41.4 45 35.8 47.8 C33.4 49.4 30.8 51 28.4 52.4 C32.6 53.8 36.5 53.6 39.8 52 C39.8 54 44.2 54.7 48.6 53 C51.2 54.7 56.2 54.7 59.6 53 C63.8 54.5 68.8 53.9 75.2 51.8 C71.6 49.6 68.8 47.8 66.2 46.6 C61.8 44 56.8 41.2 52 37.4 Z"
                fill={`url(#${ids.boughFront})`}
              />
            </g>

            {/* Tier 4: Upper crown boughs */}
            <path
              d="M52 28.8 C46.6 32.8 41.2 36.8 33.8 41.8 C39 43.3 45 43.3 52 42.5 C59 43.3 65 43.1 70.2 41.4 C64.2 37 58.2 33 52 28.8 Z"
              fill={`url(#${ids.boughBack})`}
            />
            <g filter={`url(#${ids.boughShadow})`}>
              <path
                d="M52 27.8 C47.6 31.8 43.4 35.2 39 37.8 C37.2 38.9 35.8 39.8 34.8 40.6 C38.6 41.7 42.2 41.4 45.2 40.2 C46.2 41.9 50.8 42.3 54.4 40.8 C58.2 42.1 63.6 41.7 69.2 40.2 C66.2 38.2 63.8 36.6 61.6 35.4 C58.4 33.2 55.2 30.6 52 27.8 Z"
                fill={`url(#${ids.boughTop})`}
              />
            </g>

            {/* Tier 5: Tapered spruce spire */}
            <g filter={`url(#${ids.boughShadow})`}>
              <path
                d="M52 18.6 C49.4 23 45.2 27.2 41.4 30.6 C44.8 31.6 48.2 31.2 51.8 30.3 C55.6 31.3 59.4 31.6 62.6 30.4 C58.8 27 54.6 23 52 18.6 Z"
                fill={`url(#${ids.boughTop})`}
              />
            </g>

            {/* Delicate botanical needle-sprig highlights catching the warm left gallery lamp */}
            <g stroke="#7fb088" strokeOpacity="0.3" strokeWidth="0.85" strokeLinecap="round">
              <path d="M47.4 25.6 C45.6 27.6 43.8 28.9 42.4 29.8" />
              <path d="M45.2 35.2 C42 37.5 39 39 36.6 40" />
              <path d="M42.8 45.6 C38.2 48.4 34 50.4 30.4 51.8" />
              <path d="M39.2 57.6 C33.8 60.6 28.8 62.8 24.8 64.2" />
              <path d="M36.2 69.6 C30 72.6 24.4 75 19.8 76.5" />
              <path d="M51 45.2 C49.8 48.2 48.6 50.6 47.4 52.6" />
              <path d="M48.5 57.2 C47.2 60.8 45.8 63.6 44.6 65.4" />
              <path d="M47 69.4 C45.8 73.2 44.5 76 43.4 78" />
            </g>
          </g>

          {/* 6. Fine Brushed-Brass Bead Garland & Dark Copper Fairy-Light Wire */}
          <g className="tree-garland" fill="none">
            <path
              d="M40.5 39.2 Q51 43.8 64 40.2"
              stroke="#9a742e"
              strokeOpacity="0.45"
              strokeWidth="0.65"
            />
            <path
              d="M40.5 39.2 Q51 43.8 64 40.2"
              stroke="#e5c174"
              strokeOpacity="0.72"
              strokeWidth="1.05"
              strokeLinecap="round"
              strokeDasharray="0.4 3.2"
            />

            <path
              d="M34 51.8 Q50.5 58.2 69.8 52.4"
              stroke="#9a742e"
              strokeOpacity="0.45"
              strokeWidth="0.65"
            />
            <path
              d="M34 51.8 Q50.5 58.2 69.8 52.4"
              stroke="#e5c174"
              strokeOpacity="0.72"
              strokeWidth="1.05"
              strokeLinecap="round"
              strokeDasharray="0.4 3.4"
            />

            <path
              d="M27 64.8 Q50.5 73.6 77 65.8"
              stroke="#9a742e"
              strokeOpacity="0.45"
              strokeWidth="0.65"
            />
            <path
              d="M27 64.8 Q50.5 73.6 77 65.8"
              stroke="#e5c174"
              strokeOpacity="0.72"
              strokeWidth="1.05"
              strokeLinecap="round"
              strokeDasharray="0.4 3.6"
            />
          </g>

          {/* 7. Restrained Matte & Satin Miniature Ornaments */}
          <g className="tree-ornaments">
            {BAUBLES.map((b, idx) => (
              <g key={idx}>
                {/* Subtle nestled contact shadow */}
                <circle cx={b.cx + 0.5} cy={b.cy + 0.8} r={b.r} fill="#08130d" fillOpacity="0.38" />
                {/* Tiny brushed-brass crown cap */}
                <rect
                  x={b.cx - 0.85}
                  y={b.cy - b.r - 0.8}
                  width={1.7}
                  height={1.1}
                  rx={0.35}
                  fill="#c99c46"
                />
                {/* Bauble sphere */}
                <circle cx={b.cx} cy={b.cy} r={b.r} fill={baubleFill(b.tone)} />
                {/* Crisp studio specular glint */}
                <circle
                  cx={b.cx - b.r * 0.34}
                  cy={b.cy - b.r * 0.34}
                  r={Math.max(0.55, b.r * 0.24)}
                  fill="#fffdf7"
                  fillOpacity="0.68"
                />
              </g>
            ))}
          </g>

          {/* 8. Warm Tungsten String Lighting with Subtle Optical Glints */}
          <g className="tree-lights">
            {FAIRY_LIGHTS.map((light, idx) => (
              <g key={idx} className={`tree-light tree-light-${light.group}`}>
                <circle
                  cx={light.cx}
                  cy={light.cy}
                  r={light.haloR}
                  fill={`url(#${ids.lightHalo})`}
                  className="tree-light-halo"
                />
                {light.sparkle && (
                  <g className="tree-light-sparkle" stroke="#fff7dc" strokeLinecap="round">
                    <path
                      d={`M${light.cx} ${light.cy - 3.6} L${light.cx} ${light.cy + 3.6} M${light.cx - 3.6} ${light.cy} L${light.cx + 3.6} ${light.cy}`}
                      strokeWidth="0.6"
                      strokeOpacity="0.72"
                    />
                  </g>
                )}
                <circle
                  cx={light.cx}
                  cy={light.cy}
                  r={1.85}
                  fill={isLit ? `url(#${ids.lightCore})` : '#7c6e58'}
                  stroke={isLit ? '#fffbe8' : '#4a4033'}
                  strokeOpacity={isLit ? 0.72 : 0.45}
                  strokeWidth="0.4"
                  className="tree-light-bulb"
                />
              </g>
            ))}
          </g>

          {/* 9. Illuminated Brushed-Brass Moravian Star Finial */}
          <g className="tree-star-finial">
            <circle
              cx="52"
              cy="12.6"
              r="11.5"
              fill={`url(#${ids.starGlow})`}
              className="tree-star-glow"
            />
            <path
              d="M52 16 L52 19.4"
              stroke="#b68734"
              strokeWidth="1.15"
              strokeLinecap="round"
            />
            {/* Secondary delicate diagonal rays */}
            <path
              d="M52 12.6 L54.8 9.8 M52 12.6 L54.8 15.4 M52 12.6 L49.2 15.4 M52 12.6 L49.2 9.8"
              stroke="#e3b65e"
              strokeWidth="0.95"
              strokeLinecap="round"
            />
            {/* Primary 4-point sculpted antique brass finial */}
            <path
              d="M52 6.6 L53.45 11.15 L57.6 12.6 L53.45 14.05 L52 18.5 L50.55 14.05 L46.4 12.6 L50.55 11.15 Z"
              fill={`url(#${ids.starBrass})`}
              stroke="#785317"
              strokeOpacity="0.38"
              strokeWidth="0.4"
            />
            <circle cx="51.9" cy="12.4" r="1.15" fill="#fffdf2" fillOpacity="0.92" />
          </g>
        </g>
      </svg>
    </div>
  );
}
