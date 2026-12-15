import { Injectable } from '@angular/core';

/**
 * Keeps track of the open tooltip, so only one tooltip is visible at a time:
 * the last interaction (hover or keyboard focus) decides which tooltip is shown.
 */
@Injectable({ providedIn: 'root' })
export class IdsTooltipRegistry {
  private _owner: object | null = null;
  private _close: (() => void) | null = null;

  /** Registers `owner` as the open tooltip and closes the previously open one. */
  public activate(owner: object, close: () => void): void {
    if (this._owner && this._owner !== owner) {
      this._close?.();
    }
    this._owner = owner;
    this._close = close;
  }

  public deactivate(owner: object): void {
    if (this._owner === owner) {
      this._owner = null;
      this._close = null;
    }
  }
}
