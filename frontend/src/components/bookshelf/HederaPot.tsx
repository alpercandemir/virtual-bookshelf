import React from 'react';

// Each leaf starts at the stem and points down. The same blades grow on the
// cabinet runners, with brighter greens at the tips of the new shoots.
const leafColors = [
  ['#83b166', '#367144', '#133c27'],
  ['#accd6b', '#588e3e', '#224f2c'],
  ['#64a676', '#2a6748', '#113628'],
  ['#d1db7b', '#89ad41', '#41672e'],
];

function IvyLeaves({ id }: { id: string }) {
  return (
    <defs>
      <path
        id={`${id}-blade`}
        d="M0 3 C-3 -1 -8 3 -12 1 Q-11 5 -8 7 Q-7 9 -14 11
           C-10 12 -9 16 -5 15 Q-2 14 0 25 C3 21 3 15 6 15
           Q10 15 14 10 Q7 10 9 7 Q12 4 12 1 C8 3 4 -1 0 3Z"
      />
      {leafColors.map(([light, mid, dark], index) => (
        <React.Fragment key={mid}>
          <linearGradient id={`${id}-green-${index}`} x2="0.8" y2="1">
            <stop stopColor={light} />
            <stop offset=".54" stopColor={mid} />
            <stop offset="1" stopColor={dark} />
          </linearGradient>
          <g id={`${id}-leaf-${index}`}>
            <path d="M0 -4 Q1 1 0 4" stroke="#94a957" strokeWidth="1.2" fill="none" />
            <use href={`#${id}-blade`} fill={`url(#${id}-green-${index})`} stroke={light} strokeWidth=".4" />
            <path d="M0 3 Q2 14 0 25 Q3 15 6 15 L13 10 Q6 10 9 7 L11 2Z" fill={dark} opacity=".32" />
            <path d="M0 3 Q1 10 0 22 M-11 11 Q-4 10 0 4 Q4 10 11 11 M-9 3 L0 4 L9 3
                     M-6 13 L-4 9 M6 13 L4 9 M-3 14 L.5 11 L3 14"
              stroke="#e1edab" strokeWidth=".64" strokeLinecap="round" opacity=".58" fill="none" />
          </g>
        </React.Fragment>
      ))}
      <g id={`${id}-flower`}>
        {[0, 72, 144, 216, 288].map(angle => (
          <ellipse key={angle} cy="-2.6" rx="1.9" ry="2.7" fill="#fff6d4" transform={`rotate(${angle})`} />
        ))}
        <circle r="2.1" fill="#f0a52b" />
        <circle cx="-.4" cy="-.6" r=".8" fill="#ffdb69" />
      </g>
      <g id={`${id}-cluster`}>
        <use href={`#${id}-flower`} transform="translate(5 -4) scale(.76)" />
        <use href={`#${id}-flower`} transform="translate(5 4) scale(.55)" />
        <use href={`#${id}-flower`} transform="translate(-3 1)" />
      </g>
    </defs>
  );
}

// x, y, angle, size, leaf color
const foliage = [
  [60, 43, 144, 1.18, 0], [54, 34, 114, .9, 1], [51, 29, 162, .93, 3],
  [68, 32, -160, 1.16, 1], [76, 33, -114, .94, 0], [94, 28, -140, .6, 3],
  [40, 39, 98, .98, 2], [31, 39, 143, .67, 1], [85, 44, -80, 1.12, 2],
  [65, 48, 172, 1.15, 2], [55, 43, 73, 1.1, 1], [74, 43, -131, .98, 1],
  [33, 45, 54, .81, 1], [96, 44, -36, .78, 3], [62, 47, 12, 1.06, 0],
  [46, 47, 23, .87, 2], [77, 48, -27, .97, 0], [29, 57, -23, .68, 3],
  [24, 66, 35, .84, 0], [25, 80, -21, .71, 1], [15, 93, 14, .57, 3],
  [100, 58, 12, .95, 1], [106, 67, -34, .81, 0], [110, 82, 35, .94, 2],
  [107, 94, -21, .9, 1], [105, 108, 36, .81, 0], [110, 122, -16, .74, 1],
  [110, 133, 12, .5, 3],
];

export function HederaPot({ id }: { id: string }) {
  return (
    <svg className="hedera-pot" viewBox="0 0 128 148" aria-hidden="true" fill="none">
      <IvyLeaves id={id} />
      <defs>
        <linearGradient id={`${id}-clay`}>
          <stop stopColor="#8b4026" />
          <stop offset=".18" stopColor="#e28a55" />
          <stop offset=".34" stopColor="#f2a871" />
          <stop offset=".68" stopColor="#c3643e" />
          <stop offset="1" stopColor="#64291d" />
        </linearGradient>
        <linearGradient id={`${id}-shade`} x2="0" y2="1">
          <stop stopColor="#361006" stopOpacity=".88" />
          <stop offset=".52" stopColor="#7b351a" stopOpacity="0" />
          <stop offset="1" stopColor="#401508" stopOpacity=".52" />
        </linearGradient>
      </defs>
      <ellipse cx="66" cy="92" rx="34" ry="3.5" fill="#180e06" opacity=".52" />
      <g fill={`url(#${id}-clay)`}>
        <path d="M40 86 Q64 90 90 86 L88 92 Q66 96 42 92Z" />
        <path d="M37 52 H93 L86 86 Q66 92 44 86Z" />
        <path d="M37 52 H93 L86 86 Q66 92 44 86Z" fill={`url(#${id}-shade)`} />
        <path d="M34 46 Q65 41 96 46 L95 56 Q66 62 35 56Z" />
        <ellipse cx="65" cy="46" rx="31" ry="5" fill="#432016" stroke="#f4b27b" strokeWidth="2" />
      </g>
      <g stroke="#ffe1af" strokeWidth="1.2" opacity=".86">
        <path d="M40 65 Q64 70 90 65 M42 77 Q64 82 88 77 M40 86 Q65 91 90 86" />
        <path d="M42 69 Q48 82 53 70 Q59 83 65 71 Q71 83 77 70 Q82 82 88 69" />
        <path d="M48 70h1 M59 71h1 M70 71h1 M81 70h1" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g stroke="#89a352" strokeWidth="2" strokeLinecap="round">
        <path d="M65 47 Q59 25 47 20 M65 47 Q70 25 96 26 M65 47 Q72 29 79 20" />
        <path d="M62 46 C40 33 30 35 25 61 S32 84 13 99 M68 46 C95 31 115 65 106 95 S117 115 109 136" />
      </g>
      <g className="hedera-foliage">
        {foliage.map(([x, y, angle, size, color], i) => (
          <use key={i} href={`#${id}-leaf-${color}`} transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`} />
        ))}
        <g className="hedera-blossoms" opacity="0">
          <use href={`#${id}-cluster`} transform="translate(37 36) scale(1.2)" />
          <use href={`#${id}-cluster`} transform="translate(70 20) rotate(55)" />
          <use href={`#${id}-cluster`} transform="translate(92 49) rotate(120)" />
          <use href={`#${id}-flower`} transform="translate(53 51) scale(.85)" />
        </g>
      </g>
    </svg>
  );
}
