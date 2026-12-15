import { IdsTooltipVariantType } from '../types/tooltip-variant.type';

import { InjectionToken, Signal } from '@angular/core';
import { IdsSizeType } from '@i-cell/ids-angular/core';

/**
 * Lets the host element of an `idsTooltip` (e.g. an icon button) pass its own settings down to the tooltip.
 * A non-null value is used when the tooltip's own input is not set, and takes precedence over the default config.
 */
export interface IdsTooltipParent {
  size?: Signal<IdsSizeType | null>;
  variant?: Signal<IdsTooltipVariantType | null>;
  disabled?: Signal<boolean | null>;
}

export const IDS_TOOLTIP_PARENT = new InjectionToken<IdsTooltipParent>('IDS_TOOLTIP_PARENT');
