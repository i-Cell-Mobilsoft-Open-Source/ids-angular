import { Signal } from '@angular/core';

/**
 * Lets a directive placed on the same element as `idsInput` (e.g. `idsDatepicker`)
 * take over how a clearable input reports and clears its value.
 */
export abstract class IdsInputClearHandler {
  /** Whether the input currently shows any text (including unparsable text) */
  public abstract readonly hasInputValue: Signal<boolean>;
  /** Fallback label for the clear button, used when `ariaLabelClear` is empty */
  public abstract readonly clearButtonLabel: string;
  public abstract clear(): void;
}
