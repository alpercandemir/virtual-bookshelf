import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { CabinetStyle } from '@bookshelf/shared';

export interface PlateAccentProps {
  cabinetStyle: CabinetStyle;
  forExport?: boolean;
  onDismiss?: () => void;
}

interface CornicePlateProps extends PlateAccentProps {
  id: 'may-sandwich' | 'birthday-cake';
  action: string;
  status: string;
  hideLabel: string;
  onActivate: () => void;
  children: React.ReactNode;
}

export function CornicePlate({
  id, cabinetStyle, forExport, onDismiss, action, status, hideLabel, onActivate, children,
}: CornicePlateProps) {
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
      className={`cornice-plate ${id}`}
      data-testid={`bookshelf-${id}`}
      data-cabinet-style={cabinetStyle}
      data-static={forExport || undefined}
      data-closing={(!forExport && closing) || undefined}
    >
      {children}
      {!forExport && (
        <>
          <button
            type="button"
            className="cornice-plate-trigger"
            data-testid={`${id}-trigger`}
            aria-label={action}
            title={action}
            onClick={onActivate}
          />
          <span role="status" className="sr-only">{status}</span>
          <button
            type="button"
            className="cornice-plate-dismiss"
            data-testid={`${id}-close-btn`}
            aria-label={hideLabel}
            title={hideLabel}
            onClick={() => setClosing(true)}
          >
            <X size={14} strokeWidth={1.75} />
          </button>
        </>
      )}
    </div>
  );
}
