import React, { useId } from 'react';

const body = `M42.4 13.5 C42.5 22 44.3 31.8 39.6 35.7
  C34 40.1 27.5 41.6 27.1 54.5 C26.6 67.2 31.8 83 34.9 90.9
  C36.4 95.2 63.2 95.2 65 91 C68.2 81.4 73.4 68 72.7 54.3
  C72.1 42.9 66.6 40.4 60.5 35.9 C55.7 32.3 57.6 21.2 57.6 13.5 Z`;

/** Unglazed red clay, with the loop handle and two painted bands from the reference. */
export function CappadociaJug() {
  const id = useId();

  return (
    <g className="april-jug-vessel">
      <defs>
        <linearGradient id={`${id}-clay`}>
          <stop stopColor="#b95735" />
          <stop offset=".09" stopColor="#ed8e62" />
          <stop offset=".23" stopColor="#faab80" />
          <stop offset=".44" stopColor="#e8875e" />
          <stop offset=".73" stopColor="#bc5634" />
          <stop offset=".94" stopColor="#84341e" />
          <stop offset="1" stopColor="#a44829" />
        </linearGradient>
        <linearGradient id={`${id}-neck`}>
          <stop offset=".26" stopColor="#c76744" />
          <stop offset=".37" stopColor="#fba47b" />
          <stop offset=".55" stopColor="#df7953" />
          <stop offset=".72" stopColor="#873318" />
        </linearGradient>
        <linearGradient id={`${id}-paint`}>
          <stop stopColor="#f7cdab" />
          <stop offset=".3" stopColor="#fff4df" />
          <stop offset=".65" stopColor="#ffe6c7" />
          <stop offset="1" stopColor="#b57953" />
        </linearGradient>
        <linearGradient id={`${id}-shade`} x2="0" y2="1">
          <stop stopColor="#56200e" stopOpacity=".62" />
          <stop offset=".08" stopColor="#56200e" stopOpacity="0" />
          <stop offset=".69" stopColor="#56200e" stopOpacity="0" />
          <stop offset="1" stopColor="#56200e" stopOpacity=".54" />
        </linearGradient>
        <pattern id={`${id}-grain`} width="17" height="19" patternUnits="userSpaceOnUse">
          <path d="M2 7h.2 M11 4h.1 M7 15h.3 M16 12h.1" stroke="#ffdfb4" strokeWidth=".65" />
          <path d="M6 2h.1 M9 10h.3 M3 17h.1 M14 8h.2 M12 15h.1" stroke="#642912" strokeWidth=".55" />
        </pattern>
        <clipPath id={`${id}-outline`}><path d={body} /></clipPath>
      </defs>

      {/* Handle, with the inner edge in shadow */}
      <path d="M55 24 C64 14 74 20 72.7 33 L71.4 48 L66.8 44 L68 32
               C68.8 21.6 60.7 21.8 57 30Z" fill={`url(#${id}-clay)`} />
      <path d="M57 25 Q63.6 17.5 68 24 C70.3 27.6 69.3 34 68.3 42"
        stroke="#722910" strokeWidth="1.15" opacity=".52" />
      <path d="M58.6 21.7 C65.3 17.1 71.6 21.4 71.8 29.6" stroke="#ffbc90" opacity=".64" />

      <path d={body} fill={`url(#${id}-neck)`} />
      <g clipPath={`url(#${id}-outline)`}>
        <path d="M27 38.3 Q50 41.9 73 38.3 V95 H27Z" fill={`url(#${id}-clay)`} />
        <g stroke={`url(#${id}-paint)`}>
          <path d="M29 38.5 Q49 41.8 71 38.5" strokeWidth="2.1" />
          <path d="M29 41.3 Q50 44.4 71 41.3" strokeWidth=".95" />
        </g>
        <path d="M28.4 58 Q28.2 48 34 44" stroke="#ffdfb6" strokeWidth="1" opacity=".3" />
        <path d="M34 89.7 Q49 94 66 89.7 V95 H34Z" fill="#71260f" opacity=".47" />
        <path d={body} fill={`url(#${id}-shade)`} />
        <path d={body} fill={`url(#${id}-grain)`} strokeLinecap="round" opacity=".53" />
      </g>

      {/* Rolled lip and recessed mouth */}
      <path d="M41.5 11 Q40.8 13.2 42.3 15 Q50 17.2 57.7 15 Q59.2 13.2 58.5 11Z"
        fill={`url(#${id}-clay)`} />
      <ellipse cx="50" cy="11" rx="8.55" ry="2.05" fill="#e5885e" />
      <ellipse cx="50" cy="11" rx="6.6" ry="1.22" fill="#652715" />
      <path d="M42 11 Q43 12.9 50.4 12.7" stroke="#ffd7ac" strokeWidth=".8" />
    </g>
  );
}
