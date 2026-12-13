import React from 'react';

/** A rating drawn as hedera leaves, the printer's ornament, instead of stars. */
export function Leaves({ value, label = true }: { value: number; label?: boolean }) {
  if (!value) return null;
  return (
    <span className="v2-leaves" role="img" aria-label={label ? `Rated ${value} of 5` : undefined}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg
          key={n}
          className={`v2-leaf${n > value ? ' is-off' : ''}`}
          viewBox="0 0 24 24"
          aria-hidden
          style={{ transform: 'rotate(-16deg)' }}
        >
          <path
            d="M12 21.5c-1.2-2.7-7.6-6.1-8.6-10.4C2.6 7.6 5 5 7.7 5.3c2 .2 3.4 1.6 4.3 3.4.9-1.8 2.3-3.2 4.3-3.4 2.7-.3 5.1 2.3 4.3 5.8-1 4.3-7.4 7.7-8.6 10.4z"
            fill="currentColor"
          />
          <path
            d="M12 8.6c-.5-2.7.7-5.3 3.5-6.7"
            stroke="currentColor"
            strokeWidth="1.3"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      ))}
    </span>
  );
}
