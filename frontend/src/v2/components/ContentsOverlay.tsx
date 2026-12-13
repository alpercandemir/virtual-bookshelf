import React from 'react';
import type { BookshelfDto } from '@bookshelf/shared';
import { metres, roman, volumesProse, words, type Volume } from '../lib';

interface ContentsOverlayProps {
  username: string;
  shelves: BookshelfDto[];
  volumes: Volume[];
  currentId: string;
  onClose: () => void;
  onPick: (shelfId: string) => void;
}

export function ContentsOverlay({ username, shelves, volumes, currentId, onClose, onPick }: ContentsOverlayProps) {
  const totalMm = volumes.reduce((s, v) => s + v.sb.book.physicalDimensions.thicknessMm, 0);
  return (
    <div className="v2-overlay" data-anim="true" role="dialog" aria-modal="true" aria-label="Contents">
      <button type="button" className="v2-overlay-close" onClick={onClose}>
        Close <span aria-hidden>×</span>
      </button>
      <div className="v2-contents">
        <h2>Contents</h2>
        <p className="v2-contents-sub">
          The library of {username}: {volumesProse(volumes.length, false)} on {words(shelves.length)}{' '}
          {shelves.length === 1 ? 'shelf' : 'shelves'}
          {volumes.length ? `, ${metres(totalMm)} of spines` : ''}.
        </p>
        <ol>
          {shelves.map((s, i) => {
            const count = volumes.filter((v) => v.shelf.id === s.id).length;
            return (
              <li key={s.id} data-current={s.id === currentId}>
                <button type="button" onClick={() => onPick(s.id)}>
                  <span className="v2-contents-n">{roman(i + 1)}.</span>
                  <span className="v2-contents-name">
                    {s.name}
                    {s.tag && <span className="v2-contents-tag">{s.tag}</span>}
                  </span>
                  <span className="v2-leader" aria-hidden />
                  <span className="v2-contents-count num">{count || '—'}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
