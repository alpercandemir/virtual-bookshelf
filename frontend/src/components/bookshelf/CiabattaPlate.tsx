import React, { useId } from 'react';

const crust = `M19 34 Q20 27 26 23 Q31 16 44 15 C51 11 60 13 67 10
  Q74 8 81 11 C89 11 91 15 98 17 Q109 21 113 29 Q117 35 117 40
  Q109 44 101 42 C88 41 83 38 72 38 L57 36 Q50 35 43 36 L30 35 Q23 37 19 34Z`;

// A scalloped edge cuts through the crust, fillings and contact shadow together.
const biteEdge = 'M-8 0 Q6 6 2 13 Q16 13 14 25 Q29 28 21 40 Q33 50 19 56 Q22 68 7 68 Q7 77 -5 80 H132 V0Z';
const crumbClusters = ['translate(34 68)', 'translate(63 66) scale(-.8 .85)', 'translate(97 68) rotate(13)'];

function Ciabatta({ id }: { id: string }) {
  return (
    <g className="may-ciabatta">
      <defs>
        <radialGradient id={`${id}-bread`} cx=".32" cy=".12" r=".85">
          <stop stopColor="#fff0bf" />
          <stop offset=".32" stopColor="#f6c377" />
          <stop offset=".62" stopColor="#d8893d" />
          <stop offset=".87" stopColor="#a5501d" />
          <stop offset="1" stopColor="#753714" />
        </radialGradient>
        <linearGradient id={`${id}-flour`} x2=".2" y2="1">
          <stop stopColor="#fffdf0" stopOpacity=".93" />
          <stop offset=".48" stopColor="#fff6db" stopOpacity=".2" />
          <stop offset=".78" stopColor="#fff2c7" stopOpacity=".05" />
          <stop offset="1" stopColor="#fff0c7" stopOpacity=".77" />
        </linearGradient>
        <pattern id={`${id}-specks`} width="17" height="14" patternUnits="userSpaceOnUse">
          <path d="M3 3h.6 M9 6h.1 M15 4h.3 M6 12h.2 M12 10h.7" stroke="#fffbea" strokeWidth="1.2" />
          <path d="M2 9h1 M7 2h.5 M11 12h.2 M14 7h.8" stroke="#874216" strokeWidth=".9" />
        </pattern>
        <linearGradient id={`${id}-lettuce`} x2=".35" y2="1">
          <stop stopColor="#465211" />
          <stop offset=".47" stopColor="#86a420" />
          <stop offset=".88" stopColor="#b9d845" />
          <stop offset="1" stopColor="#eaf68a" />
        </linearGradient>
        <linearGradient id={`${id}-tomato`} x2="0" y2="1">
          <stop stopColor="#771609" />
          <stop offset=".65" stopColor="#d52f13" />
          <stop offset=".9" stopColor="#ff6740" />
          <stop offset="1" stopColor="#992009" />
        </linearGradient>
      </defs>

      {/* Bottom crust and the cut side of the roll */}
      <ellipse cx="68" cy="70" rx="47" ry="4.8" fill="#54300d" opacity=".35" />
      <path d="M21 59 L113 54 Q120 56 114 64 Q107 70 79 71 L34 73 Q20 74 21 59Z" fill={`url(#${id}-bread)`} />
      <path d="M21 60 L109 53 Q118 53 116 58 Q113 63 95 64 L29 68 Q19 68 21 60" fill="#ffdfa0" />
      <path d="M24 64 L101 57 L107 63 L26 71Z" fill={`url(#${id}-specks)`} opacity=".6" />

      {/* Ruffled lettuce and folded deli slices */}
      <path d="M17 55 Q8 51 19 49 L109 39 Q122 42 113 49 Q121 54 108 56 Q106 62 96 59
               Q89 65 80 61 Q66 67 51 60 L31 60 Q24 67 19 62 Q7 62 17 55Z" fill="#536715" />
      <path d="M12 57 Q22 44 37 48 L104 45 L114 44 Q108 50 116 51 Q108 52 104 58
               Q97 55 89 60 Q82 56 80 62 Q69 58 57 59 L34 58 Q25 64 22 58 Q14 63 12 57Z"
        fill={`url(#${id}-lettuce)`} stroke="#b5cf58" strokeWidth=".8" />
      <path d="M66 51 Q82 57 98 54 M18 57 Q23 55 29 55" stroke="#d2e981" strokeWidth="1.3" />
      <path d="M23 46 Q45 39 97 42 Q114 50 98 53 Q94 57 79 55 Q76 63 64 56
               Q49 51 32 58 Q24 59 23 46Z" fill="#bd5f39" />
      <path d="M24 44 L96 43 Q114 48 98 52 C88 50 86 58 68 51 Q57 46 37 54 L26 56Z" fill="#ffd0a2" />
      <path d="M43 52 C58 40 72 47 87 52 Q95 55 87 57 Q81 55 77 59 Q58 50 43 55Z"
        fill="#f4a47e" stroke="#ffdbaf" strokeWidth="1.4" />

      {/* Tomato, a second frilly leaf, and the corners of the cheese */}
      <path d="M22 33 L104 32 Q117 39 107 47 C95 53 81 45 68 46 Q49 51 23 43Z" fill={`url(#${id}-tomato)`} />
      <path d="M83 44 Q88 46 94 46 M99 46 L102 45" stroke="#ffb982" strokeWidth="1.4" />
      <path d="M17 34 Q12 29 20 30 L67 34 Q78 37 70 43 Q80 46 74 51 L65 49
               Q62 56 55 51 Q52 58 46 52 Q40 49 37 55 Q31 52 26 54 Q28 48 19 49
               Q21 44 15 43 Q22 39 17 34Z" fill={`url(#${id}-lettuce)`} stroke="#cbe665" />
      <path d="M20 36 Q26 37 24 44 L34 41 L32 49 Q45 38 47 49 Q50 43 58 43 L55 48 L64 43"
        stroke="#536513" strokeWidth="2.4" opacity=".75" />
      <path d="M20 39 L25 45 L33 43 M39 49 Q44 46 46 51 M57 49 L62 46" stroke="#e0f58a" strokeWidth="1.3" />
      <path d="M33 33 L44 45 L63 38 L72 42 L77 38 L99 37 L92 31Z" fill="#e79923" />
      <path d="M33 32 L44 43 L63 37 L72 41 L77 37 L96 36 L86 29Z" fill="#ffe88d" />

      {/* Flour-dusted top with broken ridges along the crust */}
      <path d={crust} fill={`url(#${id}-bread)`} />
      <path d={crust} fill={`url(#${id}-flour)`} />
      <path d="M41 27 Q45 20 54 18 L62 15 Q49 17 44 19Z M66 14 L73 12 Q68 16 61 24Z
               M81 13 Q93 18 97 30 L88 20Z" fill="#a65522" opacity=".58" />
      <path d="M24 28 Q32 18 44 18 Q49 15 56 15 M43 27 Q47 21 55 19 M64 24 L74 13
               M78 12 Q86 14 91 19 M95 20 Q104 24 108 31" stroke="#fff6dd" opacity=".66" strokeWidth="1.8" />
      <path d={crust} fill={`url(#${id}-specks)`} opacity=".6" />
      <path d="M22 34 Q44 32 71 37 Q83 36 101 41" stroke="#ffedc1" strokeWidth="1.5" opacity=".74" />
    </g>
  );
}

export function CiabattaPlate({ bites }: { bites: number }) {
  const id = useId();
  return (
    <svg viewBox="0 0 132 86" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-china`}>
          <stop stopColor="#b4a799" />
          <stop offset=".22" stopColor="#fffdf4" />
          <stop offset=".55" stopColor="#e2ded5" />
          <stop offset=".88" stopColor="#a7998e" />
          <stop offset="1" stopColor="#e1dbcc" />
        </linearGradient>
        <clipPath id={`${id}-bite`}>
          <path d={biteEdge} transform={`translate(${bites === 1 ? 31 : 65} 0)`} />
        </clipPath>
      </defs>
      <ellipse cx="66" cy="83" rx="43" ry="3" fill="#261609" opacity=".56" />
      <path d="M4 66 H128 Q124 84 66 84 Q8 84 4 66Z" fill={`url(#${id}-china)`} />
      <ellipse cx="66" cy="66" rx="62" ry="11" fill="#ebe5da" stroke="#fffdf5" strokeWidth="1.6" />
      <ellipse cx="66" cy="66" rx="55" ry="8.5" fill="#fffcf1" stroke="#c8bfae" />
      {bites < 3 ? (
        <g key={bites} clipPath={bites ? `url(#${id}-bite)` : undefined}>
          <Ciabatta id={id} />
        </g>
      ) : (
        <g className="may-heart">
          <path d="M66 53 C59 47 48 41 52 32 Q58 22 66 32 Q75 22 80 32 C85 41 72 49 66 53Z"
            fill="#e44629" stroke="#a92d17" />
          <path d="M55 36 Q56 31 60 31" stroke="#ffc9a0" strokeWidth="2.5" />
        </g>
      )}
      {crumbClusters.slice(0, bites).map(position => (
        <g key={position} transform={position}>
          <path className="may-crumb" d="M-10 -1q1 -3 4 -2l1 3-3 1Z" fill="#ba6625" />
          <path className="may-crumb" d="M-1 3l2 -3 2 3-2 1Z" fill="#de9132" />
          <path className="may-crumb" d="M5 -4q3 -3 4 1l-3 1Z" fill="#edb861" />
        </g>
      ))}
    </svg>
  );
}
