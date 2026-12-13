import React from 'react';
import type { Volume } from '../lib';

type CSSVars = React.CSSProperties & Record<`--${string}`, string | number>;

/** A plain typeset cover for volumes that have no artwork. */
export function TypeCover({ v, size }: { v: Volume; size: number }) {
  const title = v.sb.book.title;
  const titleSize = Math.max(11, Math.min(size * 0.14, size * (1.9 / Math.max(6, Math.sqrt(title.length) * 2.4))));
  const style: CSSVars = {
    '--c': v.appearance.primaryColor,
    '--t': v.appearance.textColor,
  };
  return (
    <span className="v2-typecover" style={style} aria-hidden>
      <span className="v2-typecover-title" style={{ fontSize: titleSize }}>
        {title}
      </span>
      <span className="v2-typecover-rule" />
      <span className="v2-typecover-author" style={{ fontSize: Math.max(9, size * 0.065) }}>
        {v.sb.book.authors.join(' & ') || 'Anonymous'}
      </span>
    </span>
  );
}
