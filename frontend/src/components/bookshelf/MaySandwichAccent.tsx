import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { CabinetStyle } from '@bookshelf/shared';
import { CiabattaPlate } from './CiabattaPlate';

interface MaySandwichAccentProps {
  cabinetStyle: CabinetStyle;
  forExport?: boolean;
  onDismiss?: () => void;
}

const biteStatus = [
  'A fresh sandwich is ready.',
  'Two bites left.',
  'One bite left.',
  'Just crumbs!',
];

export function MaySandwichAccent({ cabinetStyle, forExport = false, onDismiss }: MaySandwichAccentProps) {
  const [bites, setBites] = useState(0);
  const [closing, setClosing] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const empty = bites === 3;

  useEffect(() => {
    if (!bites) return;
    const timer = window.setTimeout(() => setBites(0), empty ? 1600 : 4000);
    return () => window.clearTimeout(timer);
  }, [bites, empty]);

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
  const action = empty ? 'Serve another May sandwich' : 'Take a bite of the May sandwich';

  return (
    <div
      className="may-sandwich"
      data-testid="bookshelf-may-sandwich"
      data-cabinet-style={cabinetStyle}
      data-static={forExport || undefined}
      data-closing={(!forExport && closing) || undefined}
    >
      <CiabattaPlate bites={forExport ? 0 : bites} />
      {!forExport && (
        <>
          <button
            type="button"
            className="may-sandwich-trigger"
            data-testid="may-sandwich-trigger"
            aria-label={action}
            title={action}
            onClick={() => setBites(empty ? 0 : bites + 1)}
          />
          <span role="status" className="sr-only">{biteStatus[bites]}</span>
          <button
            type="button"
            className="may-sandwich-dismiss"
            data-testid="may-sandwich-close-btn"
            aria-label="Hide May sandwich"
            title="Hide May sandwich"
            onClick={() => setClosing(true)}
          >
            <X size={14} strokeWidth={1.75} />
          </button>
        </>
      )}
    </div>
  );
}
