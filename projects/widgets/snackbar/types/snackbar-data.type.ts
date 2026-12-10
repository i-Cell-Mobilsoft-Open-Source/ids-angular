import { IdsSnackbarVariantType } from './snackbar-variant.type';

import { IdsButtonAppearanceType } from '@i-cell/ids-angular/button';
import { IdsSizeType } from '@i-cell/ids-angular/core';

export interface IdsSnackbarData {
  message: string
  /** Snackbar size; defaults to the application-wide size. All buttons inherit it. */
  size?: IdsSizeType
  /** Shared appearance of all action and close buttons. */
  buttonAppearance?: IdsButtonAppearanceType
  variant?: IdsSnackbarVariantType
  icon?: string
  /** Use the variant's default icon when no icon is provided. Defaults to true. */
  useDefaultIcon?: boolean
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
