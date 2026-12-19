import React, { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { CabinetStyle } from '@bookshelf/shared';

interface JanuaryCatAccentProps {
  cabinetStyle: CabinetStyle;
  forExport?: boolean;
  onDismiss?: () => void;
}

const GRUMPY_REACTION_DURATION_MS = 2050;

/**
 * Grumpy fluffy tuxedo cat perched on the upper-right cornice of the wooden
 * bookcase throughout January. Features an idle Grinch-like heavy-lidded glare,
 * suspicious side-eye glance, reluctant slow-blink, irritated ear flicks, and
 * impatient tail-tip twitch. Click to disturb him for a full airplane-ears
 * scowl and tail double-thump; hover or focus to reveal the close button.
 */
export function JanuaryCatAccent({
  cabinetStyle,
  forExport = false,
  onDismiss,
}: JanuaryCatAccentProps) {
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
    whiteBody: `${uid}-white-body`,
    whiteRuff: `${uid}-white-ruff`,
    ruffShade: `${uid}-ruff-shade`,
    whiteHead: `${uid}-white-head`,
    blackCoat: `${uid}-black-coat`,
    blackCap: `${uid}-black-cap`,
    blackTail: `${uid}-black-tail`,
    earInner: `${uid}-ear-inner`,
    iris: `${uid}-iris`,
    chinShadow: `${uid}-chin-shadow`,
    grumpBrass: `${uid}-grump-brass`,
    headClip: `${uid}-head-clip`,
    bodyClip: `${uid}-body-clip`,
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

  return (
    <div
      className="january-cat-accent"
      data-cabinet-style={cabinetStyle}
      data-grumpy={isGrumpy ? 'true' : 'false'}
      data-grumpy-cycle={grumpyCycle}
      data-static={forExport ? 'true' : undefined}
      data-closing={closing ? 'true' : undefined}
      data-testid="bookshelf-january-cat"
    >
      {/* Interactive region: click cat to disturb him, hover/focus to reveal close button */}
      {!forExport && (
        <div className="january-cat-controls">
          <button
            type="button"
            onClick={triggerGrump}
            aria-label="Disturb grumpy January cat"
            title="Disturb grumpy cat"
            data-testid="january-cat-trigger"
            className="january-cat-trigger"
          />
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Hide January cat"
            title="Hide January cat"
            data-testid="january-cat-close-btn"
            className="january-cat-dismiss"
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
        className="january-cat-svg"
      >
        <defs>
          {/* Grounded contact shadow on top of the wooden cornice */}
          <radialGradient id={ids.ground} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#110803" stopOpacity="0.72" />
            <stop offset="56%" stopColor="#110803" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#110803" stopOpacity="0" />
          </radialGradient>

          {/* Snowy-white longhair body fur lit from upper-left gallery lamp */}
          <radialGradient id={ids.whiteBody} cx="30%" cy="26%" r="74%">
            <stop offset="0%" stopColor="#fffef9" />
            <stop offset="44%" stopColor="#f4ede1" />
            <stop offset="76%" stopColor="#dcd1bf" />
            <stop offset="100%" stopColor="#b9ab96" />
          </radialGradient>

          {/* Billowing plush chest ruff gradient */}
          <linearGradient id={ids.whiteRuff} x1="22" y1="48" x2="60" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fffefa" />
            <stop offset="42%" stopColor="#f6f0e5" />
            <stop offset="78%" stopColor="#e0d5c4" />
            <stop offset="100%" stopColor="#c3b5a1" />
          </linearGradient>

          {/* Subtle sculpted ruff tuft shadow */}
          <linearGradient id={ids.ruffShade} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#cfc3b0" stopOpacity="0.54" />
            <stop offset="100%" stopColor="#efe8dc" stopOpacity="0" />
          </linearGradient>

          {/* Head snowy-white face fur */}
          <radialGradient id={ids.whiteHead} cx="38%" cy="38%" r="64%">
            <stop offset="0%" stopColor="#fffefb" />
            <stop offset="52%" stopColor="#f5eee2" />
            <stop offset="84%" stopColor="#ddd2c0" />
            <stop offset="100%" stopColor="#bfb19d" />
          </radialGradient>

          {/* Velvety warm-charcoal black coat */}
          <radialGradient id={ids.blackCoat} cx="32%" cy="22%" r="76%">
            <stop offset="0%" stopColor="#433c36" />
            <stop offset="32%" stopColor="#282320" />
            <stop offset="72%" stopColor="#191614" />
            <stop offset="100%" stopColor="#0f0d0c" />
          </radialGradient>

          {/* Black head hood & ears */}
          <linearGradient id={ids.blackCap} x1="20" y1="16" x2="64" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3e3833" />
            <stop offset="40%" stopColor="#24201d" />
            <stop offset="82%" stopColor="#161412" />
            <stop offset="100%" stopColor="#0f0d0c" />
          </linearGradient>

          {/* Plush bottle-brush tail velvety charcoal fur */}
          <radialGradient id={ids.blackTail} cx="34%" cy="24%" r="76%">
            <stop offset="0%" stopColor="#4b443d" />
            <stop offset="36%" stopColor="#2b2623" />
            <stop offset="76%" stopColor="#181513" />
            <stop offset="100%" stopColor="#0f0d0c" />
          </radialGradient>

          {/* Inner ear soft slate-taupe */}
          <linearGradient id={ids.earInner} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#76685f" />
            <stop offset="58%" stopColor="#4e443e" />
            <stop offset="100%" stopColor="#2c2623" />
          </linearGradient>

          {/* Warm golden-olive / amber-hazel iris */}
          <radialGradient id={ids.iris} cx="46%" cy="58%" r="60%">
            <stop offset="0%" stopColor="#e8cf78" />
            <stop offset="48%" stopColor="#be9f44" />
            <stop offset="84%" stopColor="#836f29" />
            <stop offset="100%" stopColor="#4f4116" />
          </radialGradient>

          {/* Under-chin soft shadow */}
          <radialGradient id={ids.chinShadow} cx="50%" cy="28%" r="65%">
            <stop offset="0%" stopColor="#766756" stopOpacity="0.38" />
            <stop offset="65%" stopColor="#8a7a68" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#8a7a68" stopOpacity="0" />
          </radialGradient>

          {/* Antique copper-brass grumpy glyph tone */}
          <linearGradient id={ids.grumpBrass} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f7d78c" />
            <stop offset="55%" stopColor="#d49342" />
            <stop offset="100%" stopColor="#9e5b24" />
          </linearGradient>

          {/* Clip for facial markings inside fluffy wide-cheeked head */}
          <clipPath id={ids.headClip}>
            <path d="M43 22.4 C51 22.4 57.6 26 60.8 31.2 C62.4 33.8 64.8 36.2 64.8 39 C64.8 41 63.4 42.6 61.8 43.8 C62.4 45 61 46.6 58.2 47.8 C54.8 50.6 49.6 53 43 53.2 C36.4 53 31.2 50.6 27.8 47.8 C25 46.6 23.6 45 24.2 43.8 C22.6 42.6 21.2 41 21.2 39 C21.2 36.2 23.6 33.8 25.2 31.2 C28.4 26 35 22.4 43 22.4 Z" />
          </clipPath>

          {/* Clip for lush fluffy seated body */}
          <clipPath id={ids.bodyClip}>
            <path d="M31.5 49.8 C27.2 53.6 24.8 59.4 24.6 64.4 C23.2 66.8 23.8 70.6 26.2 73.2 C25.2 76.2 26.8 80.2 30.2 83 C31.4 87.6 34.4 92.4 37.8 97 C40.8 99.6 54.8 100.2 63.5 99.2 C75 99 85.4 96.4 90.4 89.8 C92.4 87.2 93.4 84 93.2 80.6 C94.6 76.8 94.2 71.2 91.6 66 C87.8 57.4 79.4 49.4 68.6 46.8 C64.2 45.6 59.2 45.8 54.6 47.2 C50 47.6 46.4 48 43 48.2 Z" />
          </clipPath>

          {/* Eye clips so pupils move cleanly inside the heavy-lidded grumpy eyes */}
          <clipPath id={ids.eyeLClip}>
            <path d="M29.4 36.2 L38.6 38 C37.2 40 32.8 40.4 30.1 38.6 Z" />
          </clipPath>
          <clipPath id={ids.eyeRClip}>
            <path d="M47.2 38 L56.4 36.2 C55.8 38.6 51.4 40.4 48.2 39.4 Z" />
          </clipPath>
        </defs>

        <g className="january-cat-body">
          {/* 1. Grounded Contact Shadow on Top of Wooden Cornice */}
          <ellipse cx="56" cy="100.8" rx="35" ry="3.8" fill={`url(#${ids.ground})`} />
          <ellipse cx="29" cy="101.6" rx="16" ry="2.8" fill={`url(#${ids.ground})`} />

          {/* Interactive animated figure (keyed on grumpyCycle while grumpy to replay cleanly) */}
          <g key={isGrumpy ? `grump-${grumpyCycle}` : 'idle'}>
            {/* 2. Plush Seated Fluffy Body, White Mantle, Velvety Charcoal Saddle & Neat Paws */}
            <g className="cat-torso-breath">
              <path
                d="M31.5 49.8 C27.2 53.6 24.8 59.4 24.6 64.4 C23.2 66.8 23.8 70.6 26.2 73.2 C25.2 76.2 26.8 80.2 30.2 83 C31.4 87.6 34.4 92.4 37.8 97 C40.8 99.6 54.8 100.2 63.5 99.2 C75 99 85.4 96.4 90.4 89.8 C92.4 87.2 93.4 84 93.2 80.6 C94.6 76.8 94.2 71.2 91.6 66 C87.8 57.4 79.4 49.4 68.6 46.8 C64.2 45.6 59.2 45.8 54.6 47.2 C50 47.6 46.4 48 43 48.2 Z"
                fill={`url(#${ids.whiteBody})`}
              />

              {/* Clipped charcoal-black saddle patch */}
              <g clipPath={`url(#${ids.bodyClip})`}>
                <path
                  d="M66.2 45.6 C68.4 48 66.4 51.6 62.6 53.6 C64.2 55 61.6 57.4 58.6 58.6 C60.2 60.8 58 63.4 56 65.2 C58.2 67.2 57.4 70.2 56.8 72.8 C59.4 74.6 59.6 78 58.6 80.8 C61.2 83.2 64.4 85.4 68.6 85.6 C72.6 85.8 75.8 83.8 79.4 82.6 C83.8 81.2 88.2 81.6 93.4 84.4 L98 51 L75 43 Z"
                  fill={`url(#${ids.blackCoat})`}
                />
                <path
                  d="M62.4 54.2 C60 55.6 58 57.4 56.6 59.6 M57.8 63.8 C55.6 66.2 55.2 68.8 56.4 71.2 M59.2 76.2 C57.8 78.8 58.6 81.4 61 83.2"
                  stroke="#221e1c"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <path
                  d="M69 50.8 C74.4 52.6 79.6 56.2 83.8 61.2 M75.8 54.8 C80.2 58 84 62.4 86.8 67.6 M80.5 60.4 C84.2 64.4 86.8 69.2 88.4 74.2 M67.2 55.6 C71.6 58.2 75.4 61.8 78.2 66.2"
                  stroke="#dcd2c4"
                  strokeOpacity="0.22"
                  strokeWidth="0.55"
                  strokeLinecap="round"
                />
                <path
                  d="M59 85.5 C68 88.5 79.5 87 90 83.4 C89.5 90.6 84 96.8 74.5 98.4 C65.5 99.6 60.2 94.8 59 85.5 Z"
                  fill="#8e7f6d"
                  fillOpacity="0.16"
                />
              </g>

              {/* Soft integrated fur contour along back */}
              <path
                d="M73.5 47.2 C77 48.2 81.2 50.8 84.4 54.4 C86.4 56 88.2 58.6 89.6 61.6 C91.6 64.2 93 67.8 93.4 71.8 C94.2 74.6 94 78 93 80.8"
                fill="none"
                stroke="#2a2522"
                strokeOpacity="0.32"
                strokeWidth="1.2"
                strokeLinecap="round"
              />

              {/* Subtle warm-umber body contour hairline (keeps white fur crisp on light rooms) */}
              <path
                d="M31.5 49.8 C27.2 53.6 24.8 59.4 24.6 64.4 C23.2 66.8 23.8 70.6 26.2 73.2 C25.2 76.2 26.8 80.2 30.2 83 C31.4 87.6 34.4 92.4 37.8 97 C40.8 99.6 54.8 100.2 63.5 99.2 C75 99 85.4 96.4 90.4 89.8 C92.4 87.2 93.4 84 93.2 80.6 C94.6 76.8 94.2 71.2 91.6 66 C87.8 57.4 79.4 49.4 68.6 46.8 C64.2 45.6 59.2 45.8 54.6 47.2"
                stroke="#5c4f42"
                strokeOpacity="0.26"
                strokeWidth="0.8"
              />

              {/* Billowing Layered Snowy-White Angora Chest Ruff */}
              <g className="cat-chest-ruff">
                <path
                  d="M30.5 51.2 C26.6 56.6 25.8 63.6 28.4 69.8 C27.6 72.6 29.4 76.4 33 78.6 C34.8 82.6 38.6 85.2 42.6 86.2 C46.4 85.8 50.4 83.6 52.8 80.2 C56.2 78.4 58.6 74.2 58.2 69.2 C59.4 65 58 59.4 54.8 55 C52.2 51.6 48 50.4 43 50.4 C38 50.4 33.4 50.2 30.5 51.2 Z"
                  fill={`url(#${ids.whiteRuff})`}
                />
                <path
                  d="M31.6 66.2 C33.4 71.4 36.2 75.4 38.6 77.6 C36.2 76.8 33.4 73.6 31.2 69.4 Z"
                  fill={`url(#${ids.ruffShade})`}
                />
                <path
                  d="M38.6 64.2 C39.6 70.6 41.2 76.6 43.2 81.4 C40.4 78.2 38.2 72.8 37.4 66.8 Z"
                  fill={`url(#${ids.ruffShade})`}
                />
                <path
                  d="M47.4 63.8 C47.8 70.2 46.8 76.2 44.8 81 C48 77.6 49.8 71.8 49.4 65.8 Z"
                  fill={`url(#${ids.ruffShade})`}
                />
                <path
                  d="M53.2 62.4 C54.2 68.2 53.2 73.4 50.4 77.2 C54.2 74.6 56.2 69.2 55.2 63.4 Z"
                  fill={`url(#${ids.ruffShade})`}
                />
                <path
                  d="M29.4 58.8 C28.6 63.8 29.8 68.8 32.8 73.2 M35.6 59.6 C35 65.2 36.6 70.8 39.6 75.4 M43 60.2 C42.8 66.2 43.4 72.2 44.2 77.2"
                  stroke="#ffffff"
                  strokeOpacity="0.46"
                  strokeWidth="1"
                  strokeLinecap="round"
                />
                <ellipse cx="43.2" cy="54" rx="14.2" ry="4.6" fill={`url(#${ids.chinShadow})`} />
              </g>

              {/* Neat Plump Snowy-White Front Paws Resting on Cornice */}
              <g className="cat-paws">
                <path
                  d="M47.8 83.4 C47.6 88 47.6 92.8 48 97.6"
                  stroke="#b0a18e"
                  strokeOpacity="0.56"
                  strokeWidth="1"
                  strokeLinecap="round"
                />
                <path
                  d="M39.4 92.8 C37.8 94.8 37.8 98.2 40.4 99.4 C43.2 100.6 46.8 100.2 48.2 98.4 C49.2 97 48.8 94.2 47.6 92.6 Z"
                  fill={`url(#${ids.whiteBody})`}
                  stroke="#6b5d4e"
                  strokeOpacity="0.3"
                  strokeWidth="0.72"
                />
                <path
                  d="M48.4 92.8 C47.4 94.8 47.8 98.4 50.2 99.6 C53.2 100.8 57 100.2 58.6 98.4 C59.8 97 59.4 94.2 57.8 92.6 Z"
                  fill={`url(#${ids.whiteBody})`}
                  stroke="#6b5d4e"
                  strokeOpacity="0.3"
                  strokeWidth="0.72"
                />
                <ellipse cx="42.2" cy="95.4" rx="2.4" ry="1.2" fill="#ffffff" fillOpacity="0.55" />
                <ellipse cx="52.4" cy="95.4" rx="2.5" ry="1.2" fill="#ffffff" fillOpacity="0.52" />
                <path
                  d="M41.6 96.8 C41.4 98.1 41.6 99.1 42 99.7 M44.8 96.8 C44.7 98.1 44.9 99.1 45.2 99.6 M51.8 96.9 C51.7 98.2 51.9 99.2 52.3 99.8 M55.2 96.7 C55.2 98 55.4 99 55.7 99.5"
                  stroke="#958573"
                  strokeOpacity="0.68"
                  strokeWidth="0.72"
                  strokeLinecap="round"
                />
              </g>
            </g>

            {/* 3. Plush Bottle-Brush Charcoal-Black Tail (Impatient Grumpy Flick) */}
            <g className="cat-tail-group">
              <path
                d="M86.2 88 C88 92 85.4 97.2 79.4 100.2 C73.2 103 64.4 104 55.2 103.8 C47.6 103.6 39.8 103.4 33.4 102 C30.4 101.2 30.8 96.4 35.4 96.6 C42.8 98.2 51.6 99 59.6 98.2 C67.6 97.4 74.2 95.4 78.4 91.6 C80.2 89.8 81.2 87.6 82.6 86.6 C84.2 86.2 85.6 86.8 86.2 88 Z"
                fill={`url(#${ids.blackTail})`}
              />
              <g className="cat-tail-tip">
                <path
                  d="M40.6 97.2 C35.8 96.4 30.8 94.2 27.2 91.2 C25.2 89.4 22.8 87.6 20 87.6 C17.6 87.6 16 89.4 16 91.8 C15.8 94.4 17.6 97.6 20.6 99.8 C24.4 102.4 30.4 103.6 37.2 103.4 C40.4 103.2 42.4 101.6 42.2 99.6 C42 98.2 41.4 97.4 40.6 97.2 Z"
                  fill={`url(#${ids.blackTail})`}
                />
                <path
                  d="M21 90.2 C24.4 92.2 28.6 94.4 33.6 96.6 M19.6 94.4 C23.8 97.2 29.2 99.2 35.6 100"
                  stroke="#6b625a"
                  strokeOpacity="0.42"
                  strokeWidth="0.85"
                  strokeLinecap="round"
                />
              </g>
              <path
                d="M82.4 91.2 C76.4 96.2 66.8 99 56.2 99.8"
                stroke="#685f57"
                strokeOpacity="0.4"
                strokeWidth="1.05"
                strokeLinecap="round"
              />
            </g>

            {/* 4. Grumpy / Grinch Fluffy Head with Exact Markings */}
            <g className="cat-head-group">
              {/* Viewer's Left Ear */}
              <g className="cat-ear-left">
                <path
                  d="M25.4 32.4 C22.4 27.6 19.8 22.4 19.6 18 C19.6 16.5 21 15.9 22.8 16.4 C27.6 17.8 32.8 20.2 37.2 23.6 Z"
                  fill={`url(#${ids.blackCap})`}
                  stroke="#5c534b"
                  strokeOpacity="0.34"
                  strokeWidth="0.65"
                />
                <path
                  d="M26.2 29.6 C24 25.8 22.2 21.8 22.2 19.1 C25.8 20.2 29.8 22 33.4 24.6 Z"
                  fill={`url(#${ids.earInner})`}
                />
                <path
                  d="M31.8 26 C28.8 25 26.2 23.6 24.4 22.2 C26.8 22.6 29.6 23.2 32.4 24.6 Z"
                  fill="#f6f0e6"
                  fillOpacity="0.78"
                />
                <path
                  d="M30.4 27.4 C27.6 26 25.2 24.6 23.8 23.2 M32 25.2 C29.4 23.4 27 21.8 25.4 20.4 M28.8 28.4 C26.8 27 25.2 25.6 24.2 24.4"
                  stroke="#fbf7f0"
                  strokeOpacity="0.86"
                  strokeWidth="0.68"
                  strokeLinecap="round"
                />
              </g>

              {/* Viewer's Right Ear */}
              <g className="cat-ear-right">
                <path
                  d="M60.6 32.2 C63.6 27.4 66.2 22.2 66.4 17.8 C66.4 16.3 65 15.7 63.2 16.2 C58.4 17.6 53.2 20 48.8 23.4 Z"
                  fill={`url(#${ids.blackCap})`}
                  stroke="#5c534b"
                  strokeOpacity="0.34"
                  strokeWidth="0.65"
                />
                <path
                  d="M59.8 29.4 C62 25.6 63.8 21.6 63.8 18.9 C60.2 20 56.2 21.8 52.6 24.4 Z"
                  fill={`url(#${ids.earInner})`}
                />
                <path
                  d="M54.2 25.8 C57.2 24.8 59.8 23.4 61.6 22 C59.2 22.4 56.4 23 53.6 24.4 Z"
                  fill="#f6f0e6"
                  fillOpacity="0.78"
                />
                <path
                  d="M55.6 27.2 C58.4 25.8 60.8 24.4 62.2 23 M54 25 C56.6 23.2 59 21.6 60.6 20.2 M57.2 28.2 C59.2 26.8 60.8 25.4 61.8 24.2"
                  stroke="#fbf7f0"
                  strokeOpacity="0.86"
                  strokeWidth="0.68"
                  strokeLinecap="round"
                />
              </g>

              {/* Base Fluffy Wide-Cheeked Head Silhouette */}
              <path
                d="M43 22.4 C51 22.4 57.6 26 60.8 31.2 C62.4 33.8 64.8 36.2 64.8 39 C64.8 41 63.4 42.6 61.8 43.8 C62.4 45 61 46.6 58.2 47.8 C54.8 50.6 49.6 53 43 53.2 C36.4 53 31.2 50.6 27.8 47.8 C25 46.6 23.6 45 24.2 43.8 C22.6 42.6 21.2 41 21.2 39 C21.2 36.2 23.6 33.8 25.2 31.2 C28.4 26 35 22.4 43 22.4 Z"
                fill={`url(#${ids.whiteHead})`}
              />

              {/* Clipped Authentic Facial Markings */}
              <g clipPath={`url(#${ids.headClip})`}>
                <path
                  d="M19 19 L67 19 L67 41.2 C63.8 40.2 60.8 37.4 58.4 34.4 C56.2 31.6 53.6 29.2 50.2 28 C47.8 27.2 45.4 27 44.2 25 C43.4 23.6 42.8 22.6 42.2 24 C41.2 26 39.6 27.4 37.4 28.2 C33.8 29.2 30.4 31 27.8 34 C26.2 36 25.2 38.6 24.6 41.6 L19 41.2 Z"
                  fill={`url(#${ids.blackCap})`}
                />
                <path
                  d="M19 32 L28 33.8 C27.2 36.6 27.4 39.4 28.6 41.8 C26.4 42.6 23.6 42.8 20.6 41.8 Z"
                  fill={`url(#${ids.blackCap})`}
                />
                <path
                  d="M55.4 29.4 C58.6 31.4 61 34.4 62.6 38 C61.2 39.8 59.2 40.4 57 40.2 C57.2 37.2 56.4 34.4 54.6 32 Z"
                  fill={`url(#${ids.blackCap})`}
                />
                <path
                  d="M32 24.2 C37 23 48 23 53.5 24.6"
                  stroke="#6b625a"
                  strokeOpacity="0.44"
                  strokeWidth="1"
                  strokeLinecap="round"
                />
                {/* Signature dark patch at inner-upper corner of viewer's right eye */}
                <path
                  d="M46.4 29.6 C47.2 30 48 30.8 48.6 31.8 C49.4 33 50.2 34.4 50.4 36 C50.5 37.4 49.6 38.6 48.2 39 C46.8 39.2 45.6 37.8 45.4 35.8 C45.2 34 45.5 31.6 46.4 29.6 Z"
                  fill="#1d1a18"
                />
                <path
                  d="M46.6 30.2 C47 29 47.8 28.2 48.6 27.8 M45.8 33.2 C45.2 34.2 45.2 35.6 45.6 36.6 M48.8 32 C49.6 32.8 50.2 33.8 50.6 34.8"
                  stroke="#2a2623"
                  strokeOpacity="0.58"
                  strokeWidth="0.95"
                  strokeLinecap="round"
                />
                {/* Furrowed brow shadow */}
                <path
                  d="M29.4 34.8 L39.2 37 M46.4 37 L56.4 34.8"
                  stroke="#9a8b78"
                  strokeOpacity="0.48"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                {/* Sculpted cheek & jaw shading */}
                <path
                  d="M26.8 46.2 C32 50.8 38 52.4 43 52.6 C48.2 52.4 54.2 50.8 59.4 46.2 C55.6 50.6 49.6 53.4 43 53.6 C36.4 53.4 30.4 50.6 26.8 46.2 Z"
                  fill="#a39480"
                  fillOpacity="0.34"
                />
              </g>

              {/* Delicate head contour hairline */}
              <path
                d="M60.8 31.2 C62.4 33.8 64.8 36.2 64.8 39 C64.8 41 63.4 42.6 61.8 43.8 C62.4 45 61 46.6 58.2 47.8 C54.8 50.6 49.6 53 43 53.2 C36.4 53 31.2 50.6 27.8 47.8 C25 46.6 23.6 45 24.2 43.8 C22.6 42.6 21.2 41 21.2 39 C21.2 36.2 23.6 33.8 25.2 31.2"
                stroke="#5c4f42"
                strokeOpacity="0.26"
                strokeWidth="0.72"
              />

              {/* 5. Grumpy Heavy-Lidded Golden-Olive Eyes + Side-Eye Glance */}
              <g className="cat-eyes-open">
                <g>
                  <path
                    d="M29.4 36.2 L38.6 38 C37.2 40.1 32.8 40.4 30.1 38.6 Z"
                    fill={`url(#${ids.iris})`}
                  />
                  <g clipPath={`url(#${ids.eyeLClip})`}>
                    <g className="cat-pupils">
                      <ellipse cx="34.6" cy="38.2" rx="1.35" ry="2.1" fill="#12100e" />
                      <circle cx="33.5" cy="37.6" r="0.62" fill="#fffdf4" fillOpacity="0.92" />
                    </g>
                    <path d="M29 36.2 L39 38.1" stroke="#1a1612" strokeOpacity="0.45" strokeWidth="1.3" />
                  </g>
                  <path d="M28.8 35.8 L39.2 38" stroke="#171412" strokeWidth="1.55" strokeLinecap="round" />
                  <path
                    d="M30.2 38.7 C32.8 40.1 36.4 40 38.2 38.5"
                    stroke="#362f29"
                    strokeOpacity="0.68"
                    strokeWidth="0.65"
                    strokeLinecap="round"
                  />
                </g>

                <g>
                  <path
                    d="M47.2 38 L56.4 36.2 C55.8 38.6 51.4 40.4 48.2 39.4 Z"
                    fill={`url(#${ids.iris})`}
                  />
                  <g clipPath={`url(#${ids.eyeRClip})`}>
                    <g className="cat-pupils">
                      <ellipse cx="51.2" cy="38.2" rx="1.35" ry="2.1" fill="#12100e" />
                      <circle cx="50.1" cy="37.6" r="0.62" fill="#fffdf4" fillOpacity="0.92" />
                    </g>
                    <path d="M46.8 38.1 L56.8 36.2" stroke="#1a1612" strokeOpacity="0.45" strokeWidth="1.3" />
                  </g>
                  <path d="M46.6 38 L57 35.8" stroke="#171412" strokeWidth="1.55" strokeLinecap="round" />
                  <path
                    d="M47.8 38.6 C49.8 40 53.2 40.1 55.6 38.6"
                    stroke="#362f29"
                    strokeOpacity="0.68"
                    strokeWidth="0.65"
                    strokeLinecap="round"
                  />
                </g>
              </g>

              {/* Closed Unimpressed Flat Eyes for Idle Reluctant Blink */}
              <g className="cat-eyes-closed" stroke="#1e1a18" strokeWidth="1.45" strokeLinecap="round">
                <path d="M29.4 37.8 L38.6 38.6" />
                <path d="M47.2 38.6 L56.4 37.8" />
              </g>

              {/* Extra-Fierce Narrowed Grinch Glare Eyes for Click-to-Disturb */}
              <g className="cat-eyes-glare">
                <path
                  d="M29.4 36.6 L38.6 38.9 C36.8 40.1 32.8 40.1 30.4 38.7 Z"
                  fill={`url(#${ids.iris})`}
                />
                <ellipse cx="34.7" cy="38.5" rx="1.05" ry="1.4" fill="#12100e" />
                <circle cx="33.8" cy="38.1" r="0.48" fill="#fffdf4" />
                <path d="M28.6 35.8 L39.4 38.9" stroke="#151210" strokeWidth="1.85" strokeLinecap="round" />

                <path
                  d="M47.2 38.9 L56.4 36.6 C55.4 38.7 51.4 40.1 48.4 39.6 Z"
                  fill={`url(#${ids.iris})`}
                />
                <ellipse cx="51.1" cy="38.5" rx="1.05" ry="1.4" fill="#12100e" />
                <circle cx="50.2" cy="38.1" r="0.48" fill="#fffdf4" />
                <path d="M46.4 38.9 L57.2 35.8" stroke="#151210" strokeWidth="1.85" strokeLinecap="round" />

                <path
                  d="M41.2 36.2 L41.8 38.2 M44.6 36.2 L44 38.2"
                  stroke="#6c5d4c"
                  strokeOpacity="0.72"
                  strokeWidth="0.75"
                  strokeLinecap="round"
                />
              </g>

              {/* 6. Black Nose, Left Speck, Right Half-Mustache Smudge & Grumpy Pout */}
              <g className="cat-muzzle">
                <path
                  d="M39.3 41 C40 40.9 40.6 41.6 40.4 42.4 C40.1 43 39.3 43.2 38.8 42.6 C38.4 42 38.7 41.1 39.3 41 Z"
                  fill="#221e1c"
                />
                <path
                  d="M43.8 43.7 C45.4 43 47.4 43.8 48.2 45.2 C48.8 46.2 48 47.7 46.4 48 C44.9 48.3 43.5 47.3 43.2 45.8 C43 44.9 43.2 44 43.8 43.7 Z"
                  fill="#1f1c1a"
                />
                <path
                  d="M47.8 44.8 C48.4 45.2 48.6 46 48.2 46.6"
                  stroke="#36302c"
                  strokeOpacity="0.55"
                  strokeWidth="0.8"
                  strokeLinecap="round"
                />
                <path
                  d="M40.1 43.1 C41.2 42.6 43.4 42.6 44.5 43.1 C45 43.5 44.8 44.4 43.9 45 C43.2 45.5 42.6 45.8 42.3 45.8 C42 45.8 41.4 45.5 40.7 45 C39.8 44.4 39.6 43.5 40.1 43.1 Z"
                  fill="#171413"
                />
                <path
                  d="M41.1 43.4 C41.9 43.1 42.8 43.1 43.5 43.4"
                  stroke="#6b6159"
                  strokeOpacity="0.72"
                  strokeWidth="0.58"
                  strokeLinecap="round"
                />
                <path
                  d="M42.3 45.7 L42.3 46.9 M38.8 47.9 C40.2 46.7 41.4 46.8 42.3 46.9 C43.2 46.8 44.4 46.7 45.8 47.9"
                  stroke="#332a24"
                  strokeOpacity="0.88"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <ellipse cx="44.8" cy="50.1" rx="1.15" ry="0.62" fill="#2b2623" fillOpacity="0.62" />
              </g>

              {/* 7. Delicate Silky Arching White Whiskers & Eyebrow Whiskers */}
              <g className="cat-whiskers-left" strokeLinecap="round">
                <g stroke="#3d332a" strokeOpacity="0.2" strokeWidth="0.95">
                  <path d="M35 44.8 C28 44 20.6 44.8 13.8 46.8" />
                  <path d="M35.2 46.2 C28.4 46.8 21.6 48.6 15.6 51.6" />
                  <path d="M35.8 47.5 C30.2 49.2 24.4 51.8 19.8 54.8" />
                </g>
                <g stroke="#fcf9f2" strokeOpacity="0.92" strokeWidth="0.52">
                  <path d="M35 44.8 C28 44 20.6 44.8 13.8 46.8" />
                  <path d="M35.2 46.2 C28.4 46.8 21.6 48.6 15.6 51.6" />
                  <path d="M35.8 47.5 C30.2 49.2 24.4 51.8 19.8 54.8" />
                  <path d="M32.4 32.6 C28.2 29.8 24.4 28.8 20.8 29" strokeOpacity="0.72" strokeWidth="0.45" />
                  <path d="M33.6 32 C30.4 29.2 27.6 27.8 24.4 27.4" strokeOpacity="0.58" strokeWidth="0.4" />
                </g>
              </g>

              <g className="cat-whiskers-right" strokeLinecap="round">
                <g stroke="#3d332a" strokeOpacity="0.2" strokeWidth="0.95">
                  <path d="M50.4 44.8 C57.4 44 64.6 44.8 71.2 46.8" />
                  <path d="M50.2 46.2 C57 46.8 63.6 48.6 69.6 51.6" />
                  <path d="M49.6 47.5 C55.2 49.2 60.8 51.8 65.4 54.8" />
                </g>
                <g stroke="#fcf9f2" strokeOpacity="0.92" strokeWidth="0.52">
                  <path d="M50.4 44.8 C57.4 44 64.6 44.8 71.2 46.8" />
                  <path d="M50.2 46.2 C57 46.8 63.6 48.6 69.6 51.6" />
                  <path d="M49.6 47.5 C55.2 49.2 60.8 51.8 65.4 54.8" />
                  <path d="M53.4 32.6 C57.6 29.8 61.4 28.8 65 29" strokeOpacity="0.72" strokeWidth="0.45" />
                  <path d="M52.2 32 C55.4 29.2 58.2 27.8 61.4 27.4" strokeOpacity="0.58" strokeWidth="0.4" />
                </g>
              </g>
            </g>

            {/* 8. Understated Antique-Brass Grumpy Irritation Mark & Huff Wisps (Shown on Click) */}
            <g className="cat-grumpy-puff" strokeLinecap="round" strokeLinejoin="round">
              <g stroke={`url(#${ids.grumpBrass})`} strokeWidth="1.35">
                <path d="M71.4 17.6 C72.6 18.8 72.6 20 71.4 21.2" />
                <path d="M77 17.6 C75.8 18.8 75.8 20 77 21.2" />
                <path d="M72.4 16.6 C73.6 17.8 74.8 17.8 76 16.6" />
                <path d="M72.4 22.2 C73.6 21 74.8 21 76 22.2" />
              </g>
              <path
                d="M80.8 26.8 C82.6 25.8 84.4 26.2 85.4 27.6 M80 29.6 C81.6 29.2 83 29.8 83.8 31"
                stroke="#e5be6a"
                strokeOpacity="0.82"
                strokeWidth="1.05"
              />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
