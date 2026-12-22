import React, { useLayoutEffect, useRef, useState } from 'react';
import type { CabinetStyle } from '@bookshelf/shared';

interface VineProps {
  id: string;
  length: number;
  at: (distance: number) => [number, number];
  delay?: number;
  duration: number;
  vertical?: boolean;
  size?: number;
}

// Sample the stem and its leaves along the same curve. Each leaf unfurls as
// the growing tip passes it. Smaller, lighter leaves cluster at the ends.
function Vine({ id, length, at, delay = 0, duration, vertical, size = 1 }: VineProps) {
  const steps = Math.ceil(length / 4);
  const points = Array.from({ length: steps + 1 }, (_, i) =>
    at(length * i / steps).map(value => value.toFixed(1)).join(',')
  );
  const leaves = [];
  const angles = vertical ? [43, -61, 21, -38, 68, -24] : [34, 124, -14, 49, 152, 9, 72, -28];
  for (let d = 8, i = 0; d < length; i++) {
    const [x, y] = at(d);
    const angle = angles[i % angles.length] + 17 * Math.sin(i * 4);
    const scale = size * (.88 + .29 * Math.cos(i * 2.6)) * Math.min(1, .53 + (length - d) / 90);
    const tone = length - d < 35 ? 3 : [0, 1, 2, 0, 1, 2, 0, 3, 1][i % 9];
    const arrival = delay + duration * d / length;
    leaves.push(
      <g key={i} transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
        <g className="hedera-leaf" style={{ animationDelay: `${arrival}ms` }}>
          <use href={`#${id}-leaf-${tone}`} />
          {i % 6 === 2 && (
            <use
              className="hedera-blossoms"
              opacity="0"
              href={`#${id}-cluster`}
              style={{ animationDelay: `${arrival * .55}ms` }}
            />
          )}
        </g>
      </g>
    );
    d += size * (16 + 6 * Math.sin(i * 1.7));
  }

  return (
    <g>
      <polyline
        className="hedera-stem"
        points={points.join(' ')}
        fill="none"
        stroke="#879d4f"
        strokeWidth={2.2 * size}
        strokeLinecap="round"
        pathLength={1}
        style={{ animationDelay: `${delay}ms`, animationDuration: `${duration}ms` }}
      />
      {leaves}
    </g>
  );
}

function measureShelf(cabinet: HTMLElement, pot: SVGSVGElement) {
  const frame = cabinet.getBoundingClientRect();
  // Keep the attachment points in the pot's viewBox units at both icon sizes.
  const scale = pot.getBoundingClientRect().width / 128;
  const width = frame.width / scale;
  const height = frame.height / scale;
  const planks = Array.from(cabinet.querySelectorAll('.shelf-plank-fascia'))
    .filter(plank => plank.clientHeight > 0)
    .map(plank => {
      const rect = plank.getBoundingClientRect();
      const plaques = Array.from(plank.querySelectorAll('.shelf-brass-plaque'))
        .filter(label => label.clientWidth > 0)
        .map(label => label.getBoundingClientRect());
      return {
        y: (rect.top + rect.height / 2 - frame.top) / scale,
        left: ((plaques[0]?.left ?? frame.right) - frame.left) / scale,
        right: (frame.right - (plaques.at(-1)?.right ?? frame.left)) / scale,
      };
    });
  return { width, height, planks, compact: scale < 1 };
}

interface HederaVinesProps {
  id: string;
  cabinetStyle: CabinetStyle;
  forExport: boolean;
}

type ShelfLayout = ReturnType<typeof measureShelf> & { grow: boolean };

function Runners({ id, cabinetStyle, shelf }: Omit<HederaVinesProps, 'forExport'> & { shelf: ShelfLayout }) {
  const { width, height, planks, compact } = shelf;
  const modern = cabinetStyle === 'modern';
  const narrow = compact || modern;
  const topLength = width - 118;
  const topTime = Math.min(1900, topLength * 2.6);
  const top: VineProps['at'] = d => [
    width - 104 - d,
    8 + (modern ? .45 : 1) * (10 * Math.sin(d / 30) + 16 * Math.sin(d / 103) ** 2),
  ];
  const right: VineProps['at'] = d => [
    width - 9 - (narrow ? 4 : 7) * Math.sin(d / 26) - 3 * Math.sin(d / 11),
    39 + d,
  ];
  const [leftX, leftY] = top(topLength);
  const left: VineProps['at'] = d => [leftX + 7 * Math.sin(d / 28) + 4 * Math.sin(d / 12), leftY + d];
  const rightLength = height - 57;
  const rightTime = Math.min(2900, rightLength * 3.1);
  const leftLength = (planks[0]?.y ?? height / 2) - leftY + 16;

  return (
    <svg className="hedera-runners" data-growing={shelf.grow || undefined}
      viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <Vine id={id} at={top} length={topLength} duration={topTime} />
      <Vine id={id} at={right} length={rightLength} vertical duration={rightTime} size={narrow ? .78 : 1} />
      <Vine id={id} at={left} length={leftLength} vertical delay={topTime} duration={900} size={narrow ? .72 : .87} />
      {/* A second shoot spills over the corner, then winds around the right post. */}
      <Vine id={id} length={154} duration={680} vertical size={.72}
        at={d => [width - 9 - (narrow ? 9 : 17) * Math.sin(d / 35), 39 + d]} />
      {[.11, .32, .71].map((fraction, i) => {
        const [x, y] = top(fraction * topLength);
        return (
          <Vine key={i} id={id} length={(modern ? [32, 18, 25] : [62, 34, 46])[i]}
            delay={fraction * topTime} duration={460} size={.8} vertical
            at={d => [x - 10 * Math.sin(d / 14) - d * .23, y + d]} />
        );
      })}
      {/* Split at the visible planks and stop short of their brass labels. */}
      {planks.map(({ y, right: space }, i) => {
        const [x] = right(y - 39);
        const length = Math.min(space - 40, width * (i % 2 ? .28 : .18));
        if (length < 25) return null;
        return (
          <Vine key={i} id={id} length={length} delay={rightTime * (y - 39) / rightLength}
            duration={length * 4} size={.77}
            at={d => [x - d, y + 4 * Math.sin(d / 16) + 3 * Math.sin(d / 33)]} />
        );
      })}
      {planks[0]?.left > 64 && (
        <Vine id={id} length={Math.min(planks[0].left - 42, width * .13)}
          delay={topTime + 840} duration={500} size={.7}
          at={d => [left(leftLength - 16)[0] + d, planks[0].y - 5 * Math.sin(d / 18)]} />
      )}
    </svg>
  );
}

export const HederaVines = React.memo(function HederaVines({
  id, cabinetStyle, forExport,
}: HederaVinesProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [shelf, setShelf] = useState<ShelfLayout>();

  useLayoutEffect(() => {
    const cabinet = ref.current?.closest<HTMLElement>('.bookshelf-cabinet');
    const pot = cabinet?.querySelector<SVGSVGElement>('.hedera-pot');
    if (!cabinet || !pot) return;

    const measure = () => {
      if (pot.clientWidth && cabinet.clientWidth && cabinet.clientHeight) {
        const layout = measureShelf(cabinet, pot);
        // Resizing and switching compartments should reposition established vines.
        setShelf(previous => ({ ...layout, grow: !previous && !forExport }));
      }
    };
    if (forExport || typeof ResizeObserver === 'undefined') return measure();

    // Only one level is visible on phones. Observe the levels too, since
    // switching compartments can leave the cabinet's outer size unchanged.
    const observer = new ResizeObserver(measure);
    observer.observe(cabinet);
    observer.observe(pot);
    cabinet.querySelectorAll('.shelf-level').forEach(level => observer.observe(level));
    return () => observer.disconnect();
  }, [cabinetStyle, forExport]);

  return (
    <div className="hedera-vines" ref={ref} aria-hidden="true">
      {shelf && <Runners id={id} cabinetStyle={cabinetStyle} shelf={shelf} />}
    </div>
  );
});
