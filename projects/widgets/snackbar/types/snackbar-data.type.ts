import { IdsSnackbarVariantType } from './snackbar-variant.type';

import { IdsButtonAppearanceType } from '@i-cell/ids-angular/button';
import { IdsSizeType } from '@i-cell/ids-angular/core';
import { IdsIconButtonAppearanceType } from '@i-cell/ids-angular/icon-button';

export interface IdsSnackbarData {
  message: string
  actionButtonAppearance?: IdsButtonAppearanceType
  actionButtonSize?: IdsSizeType
  closeButtonSize?: IdsSizeType
  closeLabelButtonAppearance?: IdsButtonAppearanceType
  closeIconButtonAppearance?: IdsIconButtonAppearanceType
  variant?: IdsSnackbarVariantType
  icon?: string
  actions?: IdsSnackbarAction[]
  allowDismiss?: boolean
  closeButtonLabel?: string
  autoClose?: boolean
  urgent?: boolean
  clearOnNavigation?: boolean
}

export interface IdsSnackbarAction {
  label: string
  action: () => void
}
