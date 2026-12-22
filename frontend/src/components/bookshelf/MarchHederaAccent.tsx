import React, { useEffect, useId, useState } from 'react';
import { X } from 'lucide-react';
import type { CabinetStyle } from '@bookshelf/shared';
import { HederaPot } from './HederaPot';
import { HederaVines } from './HederaVines';

interface MarchHederaAccentProps {
  cabinetStyle: CabinetStyle;
  forExport?: boolean;
  onDismiss?: () => void;
}

function VisitingBee() {
  return (
    <svg className="hedera-bee" viewBox="0 0 40 32" aria-hidden="true">
      <g className="hedera-wings" fill="#e7faf7" stroke="#fff8d9" fillOpacity=".75">
        <path d="M20 17 C14 3 28 -4 28 6 Q28 12 20 17Z" />
        <path d="M19 17 C1 14 3 1 10 3 Q17 4 19 17Z" />
      </g>
      <g fill="#342016" stroke="#342016" strokeLinecap="round" strokeWidth="1.5">
        <path d="M6 21 L2 20 L7 19 M14 25 L12 29 M22 25 L23 29 M29 17 Q29 9 33 10 M32 17 Q34 12 37 14" fill="none" />
        <ellipse cx="17" cy="20" rx="12" ry="8" fill="#f5b536" />
        <path d="M11 14 Q7 19 11 26 L14 27 Q11 19 15 13Z M20 13 Q16 20 20 27 L23 26 Q20 20 24 14Z" />
        <circle cx="29" cy="20" r="6.5" />
      </g>
      <circle cx="31" cy="18.5" r="1.45" fill="#fff7db" />
      <ellipse cx="29" cy="22.5" rx="1.9" ry="1" fill="#ed9560" />
    </svg>
  );
}

export function MarchHederaAccent({
  cabinetStyle,
  forExport = false,
  onDismiss,
}: MarchHederaAccentProps) {
  const id = useId();
  const [blooming, setBlooming] = useState(false);
  const [closing, setClosing] = useState(false);
  const [dismissed, setDismissed] = useState(false);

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

  return (
    <div
      className="march-hedera"
      data-testid="bookshelf-march-hedera"
      data-static={forExport || undefined}
      data-closing={(!forExport && closing) || undefined}
      data-blooming={(!forExport && blooming) || undefined}
    >
      <HederaVines id={id} cabinetStyle={cabinetStyle} forExport={forExport} />
      {blooming && !forExport && <VisitingBee />}
      <div className="hedera-planter">
        <HederaPot id={id} />
        {!forExport && (
          <>
            <button
              className="hedera-trigger"
              type="button"
              data-testid="march-hedera-trigger"
              aria-label="Bloom March Hedera"
              aria-pressed={blooming}
              title={blooming ? 'Close the flowers' : 'Make the ivy bloom'}
              onClick={() => setBlooming(value => !value)}
            />
            <button
              className="hedera-dismiss"
              type="button"
              data-testid="march-hedera-close-btn"
              aria-label="Hide March Hedera"
              title="Hide March Hedera"
              onClick={() => setClosing(true)}
            >
              <X size={14} strokeWidth={1.75} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
