import React, { useEffect, useState } from 'react';
import { CornicePlate, type PlateAccentProps } from './CornicePlate';
import { CiabattaPlate } from './CiabattaPlate';

const biteStatus = [
  'A fresh sandwich is ready.',
  'Two bites left.',
  'One bite left.',
  'Just crumbs!',
];

export function MaySandwichAccent(props: PlateAccentProps) {
  const [bites, setBites] = useState(0);
  const empty = bites === 3;

  useEffect(() => {
    if (!bites) return;
    const timer = window.setTimeout(() => setBites(0), empty ? 1600 : 4000);
    return () => window.clearTimeout(timer);
  }, [bites, empty]);

  return (
    <CornicePlate
      {...props}
      id="may-sandwich"
      action={empty ? 'Serve another May sandwich' : 'Take a bite of the May sandwich'}
      status={biteStatus[bites]}
      hideLabel="Hide May sandwich"
      onActivate={() => setBites(empty ? 0 : bites + 1)}
    >
      <CiabattaPlate bites={props.forExport ? 0 : bites} />
    </CornicePlate>
  );
}
