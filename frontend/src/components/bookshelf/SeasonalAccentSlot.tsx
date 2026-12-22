import React from 'react';
import type { CabinetStyle } from '@bookshelf/shared';
import type { SeasonalAccentId } from '../../utils/seasonalDecorations';
import { AprilJugAccent } from './AprilJugAccent';
import { BirthdayCakeAccent } from './BirthdayCakeAccent';
import { ChristmasTreeAccent } from './ChristmasTreeAccent';
import { FebruaryWaffleAccent } from './FebruaryWaffleAccent';
import { JanuaryCatAccent } from './JanuaryCatAccent';
import { MarchHederaAccent } from './MarchHederaAccent';
import { MaySandwichAccent } from './MaySandwichAccent';

interface SeasonalAccentSlotProps {
  accentId: SeasonalAccentId;
  cabinetStyle: CabinetStyle;
  forExport?: boolean;
  onDismiss?: () => void;
}

/**
 * Monthly upper-right cornice accent dispatcher.
 * Keeps every month's decoration aligned on the same physical shelf corner
 * with matching hover-to-hide and PNG export behavior.
 */
export function SeasonalAccentSlot({
  accentId,
  cabinetStyle,
  forExport = false,
  onDismiss,
}: SeasonalAccentSlotProps) {
  switch (accentId) {
    case 'christmas-tree':
      return (
        <ChristmasTreeAccent
          cabinetStyle={cabinetStyle}
          forExport={forExport}
          onDismiss={onDismiss}
        />
      );
    case 'january-cat':
      return (
        <JanuaryCatAccent
          cabinetStyle={cabinetStyle}
          forExport={forExport}
          onDismiss={onDismiss}
        />
      );
    case 'birthday-cake':
      return (
        <BirthdayCakeAccent
          cabinetStyle={cabinetStyle}
          forExport={forExport}
          onDismiss={onDismiss}
        />
      );
    case 'february-waffle':
      return (
        <FebruaryWaffleAccent
          cabinetStyle={cabinetStyle}
          forExport={forExport}
          onDismiss={onDismiss}
        />
      );
    case 'march-hedera':
      return (
        <MarchHederaAccent
          cabinetStyle={cabinetStyle}
          forExport={forExport}
          onDismiss={onDismiss}
        />
      );
    case 'april-jug':
      return (
        <AprilJugAccent
          cabinetStyle={cabinetStyle}
          forExport={forExport}
          onDismiss={onDismiss}
        />
      );
    case 'may-sandwich':
      return (
        <MaySandwichAccent
          cabinetStyle={cabinetStyle}
          forExport={forExport}
          onDismiss={onDismiss}
        />
      );
  }
}
