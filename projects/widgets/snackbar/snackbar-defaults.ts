import { IdsSnackbarPosition, IdsSnackbarPositionType } from './types/snackbar-position.type';
import { IdsSnackbarVariant, IdsSnackbarVariantType } from './types/snackbar-variant.type';

import { InjectionToken } from '@angular/core';
import { IdsButtonAppearance, IdsButtonAppearanceType } from '@i-cell/ids-angular/button';
import { IdsSize, IdsSizeType } from '@i-cell/ids-angular/core';
import { IdsIconButtonAppearance, IdsIconButtonAppearanceType } from '@i-cell/ids-angular/icon-button';

export const READ_SPEED_PER_CHAR = 50;
export const MIN_DURATION = 2_000;
export const READ_SPEED_PER_ACTION = 2_000;

export interface IdsSnackbarDefaultConfig {
  size?: IdsSizeType
  actionButtonAppearance?: IdsButtonAppearanceType
  /** Null inherits the snackbar size. */
  actionButtonSize?: IdsSizeType | null
  /** Null inherits the snackbar size for either close button form. */
  closeButtonSize?: IdsSizeType | null
  closeLabelButtonAppearance?: IdsButtonAppearanceType
  closeIconButtonAppearance?: IdsIconButtonAppearanceType
  variant?: IdsSnackbarVariantType
  position?: IdsSnackbarPositionType
  newestAtStartPosition?: boolean
  viewportMargin?: number
}

export const IDS_SNACKBAR_DEFAULT_CONFIG = new InjectionToken<IdsSnackbarDefaultConfig>(
  'IDS_SNACKBAR_DEFAULT_CONFIG',
  {
    providedIn: 'root',
    factory: IDS_SNACKBAR_DEFAULT_CONFIG_FACTORY,
  },
);

export function IDS_SNACKBAR_DEFAULT_CONFIG_FACTORY(): (Required<IdsSnackbarDefaultConfig>) {
  return {
    size: IdsSize.COMFORTABLE,
    actionButtonAppearance: IdsButtonAppearance.OUTLINED,
    actionButtonSize: null,
    closeButtonSize: null,
    closeLabelButtonAppearance: IdsButtonAppearance.OUTLINED,
    closeIconButtonAppearance: IdsIconButtonAppearance.STANDARD,
    variant: IdsSnackbarVariant.DARK,
    position: IdsSnackbarPosition.BOTTOM_CENTER,
    newestAtStartPosition: false,
    viewportMargin: 0,
  };
}
