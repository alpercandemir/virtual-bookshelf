import React, { useId, useState } from 'react';
import { CornicePlate, type PlateAccentProps } from './CornicePlate';

const candles = [
  { x: 38, y: 44, wax: '#dc5369' },
  { x: 60, y: 42, wax: '#349f9d' },
  { x: 82, y: 44, wax: '#dc5369' },
];

function Candles({ blownOut }: { blownOut: boolean }) {
  const glow = useId();
  return (
    <g>
      <defs>
        <radialGradient id={glow}>
          <stop stopColor="#fff49b" stopOpacity=".95" />
          <stop offset=".38" stopColor="#ffa326" stopOpacity=".45" />
          <stop offset="1" stopColor="#ff9515" stopOpacity="0" />
        </radialGradient>
      </defs>
      {candles.map(({ x, y, wax }, index) => (
        <g key={x} transform={`translate(${x} ${y})`} style={{ '--order': index } as React.CSSProperties}>
          <ellipse cx="1" rx="5" ry="1.4" fill="#995638" opacity=".45" />
          <rect x="-3" y="-19" width="6" height="19" rx="1.3" fill={wax} />
          <path d="M-2 -12l4 -4 M-2 -6l4 -4 M-2 0l4 -4" stroke="#fff6d8" strokeWidth="2.4" />
          <path d="M-2 -18v16" stroke="#fff" opacity=".6" />
          <path d="M2 -18v17" stroke="#761527" opacity=".26" strokeWidth="1.6" />
          <ellipse cy="-18.6" rx="3" ry="1" fill="#fff2c7" />
          <path d="M0 -19q-1 -2 0 -4" stroke="#49241a" strokeWidth="1.4" />
          <g transform="translate(0 -22)">
            <g className="cake-flame">
              <circle cy="-5" r="18" fill={`url(#${glow})`} />
              <path d="M0 1C-8 -1 -2 -8 1 -13C1 -8 9 -2 0 1" fill="#ff9316" />
              <path d="M0 0Q-5 -1 0 -9Q5 -2 0 0" fill="#fffbb2" />
              <ellipse cy="-2" rx="1.3" ry="2" fill="white" />
            </g>
            {blownOut && (
              <path className="cake-smoke" d="M0 0C-3 -7 11 -6 6 -12S5 -20 12 -21"
                stroke="#fff4de" strokeWidth="1.7" pathLength="1" />
            )}
          </g>
        </g>
      ))}
    </g>
  );
}

function Wish() {
  const heart = useId();
  return (
    <g className="cake-wish">
      <defs>
        <radialGradient id={heart} cx=".35" cy=".22" r=".8">
          <stop stopColor="#ff9282" />
          <stop offset=".55" stopColor="#f6455a" />
          <stop offset="1" stopColor="#bc143c" />
        </radialGradient>
      </defs>
      <path d="M60 17C57 15 47 9 51 4Q55 -1 60 5Q65 -1 69 4C73 9 63 15 60 17Z"
        fill={`url(#${heart})`} stroke="#ffca99" strokeWidth="1.2" />
      <path d="M53 7q0 -2 2 -2" stroke="#fff7cc" strokeWidth="1.6" />
      <g fill="#ffda79">
        {[[17, 26], [29, 11], [90, 10], [102, 26]].map(([x, y]) => (
          <path key={x} transform={`translate(${x} ${y})`}
            d="M0 -5Q.6 -.6 4 0Q.6 .6 0 5Q-.6 .6 -4 0Q-.6 -.6 0 -5" />
        ))}
      </g>
    </g>
  );
}

function StrawberryCake({ blownOut }: { blownOut: boolean }) {
  const id = useId();
  return (
    <svg viewBox="0 0 120 96" fill="none" strokeLinecap="round" strokeLinejoin="round"
      data-blown-out={blownOut || undefined} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-shade`}>
          <stop stopColor="#65271b" stopOpacity=".44" />
          <stop offset=".21" stopColor="#fff6bf" stopOpacity=".16" />
          <stop offset=".48" stopColor="#fff5ce" stopOpacity="0" />
          <stop offset=".92" stopColor="#682028" stopOpacity=".45" />
          <stop offset="1" stopColor="#a15130" stopOpacity=".13" />
        </linearGradient>
        <radialGradient id={`${id}-cream`} cx=".35" cy=".25" r=".78">
          <stop stopColor="#fffef0" />
          <stop offset=".65" stopColor="#ffeac5" />
          <stop offset="1" stopColor="#d49973" />
        </radialGradient>
        <radialGradient id={`${id}-berry`} cx=".32" cy=".25" r=".78">
          <stop stopColor="#ff8474" />
          <stop offset=".5" stopColor="#e9333c" />
          <stop offset="1" stopColor="#8f112a" />
        </radialGradient>
        <pattern id={`${id}-crumb`} width="10" height="6" patternUnits="userSpaceOnUse">
          <path d="M2 1h.8 M6 5h1.2" stroke="#9d4825" />
          <path d="M5 2h.3 M1 4h.8 M9 1h.6" stroke="#fff5bf" />
        </pattern>
      </defs>

      {/* A gold-rimmed porcelain plate */}
      <ellipse cx="60" cy="93" rx="44" ry="3" fill="#28140b" opacity=".7" />
      <path d="M5 82Q6 94 60 94T115 82Z" fill="#d8c4b5" />
      <path d="M5 82Q6 94 60 94T115 82Z" fill={`url(#${id}-shade)`} />
      <ellipse cx="60" cy="82" rx="55" ry="9" fill="#fff7e3" stroke="#e0ab57" strokeWidth="1.8" />
      <ellipse cx="60" cy="82" rx="46" ry="6.8" fill="#995134" opacity=".5" />

      {/* Sponge, raspberry filling and whipped cream */}
      <path d="M18 46H102V78C102 90 18 90 18 78Z" fill="#e8a55f" />
      <path d="M18 46H102V78C102 90 18 90 18 78Z" fill={`url(#${id}-crumb)`} opacity=".5" />
      <path d="M18 59C18 71 102 71 102 59V67C102 79 18 79 18 67Z" fill="#ffebcc" />
      <path d="M18 60C18 72 102 72 102 60V64C102 76 18 76 18 64Z" fill="#ca3247" />
      <path d="M18 46H102V78C102 90 18 90 18 78Z" fill={`url(#${id}-shade)`} />
      {Array.from({ length: 15 }, (_, i) => (
        <ellipse key={i} cx={18 + 6 * i} cy={86 - 8 * ((i - 7) / 7) ** 2}
          rx="3.9" ry="2.6" fill={`url(#${id}-cream)`} />
      ))}

      {/* Icing overhangs the layers in soft drips */}
      <path d="M16 46C16 34 104 34 104 46V54Q101 60 98 55Q94 52 93 58
               C92 67 85 65 85 59Q84 55 80 58Q77 61 73 59T67 61
               C66 68 59 68 59 61Q58 58 55 60Q51 64 47 59Q44 56 41 60
               C40 66 33 64 33 58Q33 54 29 55Q25 57 23 54Q21 52 21 55
               Q18 60 16 54Z" fill={`url(#${id}-cream)`} stroke="#c97b52" strokeWidth=".7" />
      <ellipse cx="60" cy="46" rx="44" ry="9" fill="#fff5da" />
      <path d="M21 48Q50 60 98 49" stroke="#fffef6" strokeWidth="2" />
      <Candles blownOut={blownOut} />
      {[[24, 47], [42, 51], [60, 52], [78, 51], [96, 47]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${(x - 60) * .4})`}>
          <ellipse rx="7.5" ry="3" fill={`url(#${id}-cream)`} />
          <path d="M-1 -3Q-10 -4 -9 -10Q-2 -10 -1 -3M1 -4Q3 -10 8 -9Q8 -4 1 -4" fill="#597431" />
          <path d="M-5 -2Q-5 -11 0 -12Q5 -11 5 -2C5 2 -5 2 -5 -2" fill={`url(#${id}-berry)`} />
          <path d="M-2 -6v.6 M1 -8v.5 M2 -4v.5 M-1 -3v.6" stroke="#ffd78c" />
        </g>
      ))}
      {blownOut && <Wish />}
    </svg>
  );
}

export function BirthdayCakeAccent(props: PlateAccentProps) {
  const [blownOut, setBlownOut] = useState(false);
  return (
    <CornicePlate
      {...props}
      id="birthday-cake"
      action={blownOut ? 'Relight the birthday candles' : 'Blow out the birthday candles'}
      status={blownOut ? 'Happy birthday! The candles are out.' : 'The birthday candles are lit.'}
      hideLabel="Hide birthday cake"
      onActivate={() => setBlownOut(value => !value)}
    >
      <StrawberryCake blownOut={blownOut && !props.forExport} />
    </CornicePlate>
  );
}
