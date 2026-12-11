import { IdsDatepickerView, IdsDatepickerViewType } from './types/datepicker-view';

import { Injectable } from '@angular/core';
import { isValidDate } from '@i-cell/ids-angular/core';
import { Subject } from 'rxjs';

const dayAriaLabelFormat = new Intl.DateTimeFormat('en-GB', { year: 'numeric', month: 'long', day: 'numeric' });
const monthLabelFormat = new Intl.DateTimeFormat('en-GB', { month: 'short' });
const monthAriaLabelFormat = new Intl.DateTimeFormat('en-GB', { year: 'numeric', month: 'long' });
const daySelectorHeaderLabelFormat = new Intl.DateTimeFormat('en-GB', { year: 'numeric', month: 'long' });
const weekdayLabelFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'narrow' });
const weekdayAriaLabelFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long' });

@Injectable({ providedIn: 'root' })
export class IdsDatepickerIntl {
  public readonly changes: Subject<void> = new Subject<void>();

  public triggerButtonLabel = 'Open calendar';
  public clearButtonLabel = 'Clear';

  public calendarLabel = 'Choose date';

  public prevMonthLabel = 'Previous month';
  public nextMonthLabel = 'Next month';

  public prevYearLabel = 'Previous year';
  public nextYearLabel = 'Next year';

  public prevYearsPageLabel = 'Previous page of years';
  public nextYearsPageLabel = 'Next page of years';

  public dayViewLabel = 'day view';
  public monthViewLabel = 'month view';
  public yearViewLabel = 'year view';
  public switchToDayViewLabel = `switch to ${this.dayViewLabel}`;
  public switchToYearViewLabel = `switch to ${this.yearViewLabel}`;

  /**
   * Returns the label for the button that switches the calendar view to the specified target view.
   */
  public getSwitchViewLabel(periodLabel: string, targetView: IdsDatepickerViewType): string {
    const action = targetView === IdsDatepickerView.DAY ? this.switchToDayViewLabel : this.switchToYearViewLabel;
    return periodLabel ? `${periodLabel}, ${action}` : action;
  }

  /**
   * Text of the calendar's polite live region, announced when the displayed period or the view changes.
   */
  public getViewChangeAnnouncement(periodLabel: string, view: IdsDatepickerViewType, viewChanged: boolean): string {
    if (!viewChanged) {
      return periodLabel;
    }

    const viewLabels: Record<IdsDatepickerViewType, string> = {
      [IdsDatepickerView.DAY]: this.dayViewLabel,
      [IdsDatepickerView.MONTH]: this.monthViewLabel,
      [IdsDatepickerView.YEAR]: this.yearViewLabel,
    };

    return `${viewLabels[view]}, ${periodLabel}`;
  }

  public getDayAriaLabel(date: Date): string | null {
    return this._formatDate(date, dayAriaLabelFormat);
  }

  public getMonthLabel(date: Date): string | null {
    return this._formatDate(date, monthLabelFormat);
  }

  public getMonthAriaLabel(date: Date): string | null {
    return this._formatDate(date, monthAriaLabelFormat);
  }

  public getDaySelectorHeaderLabel(date: Date): string | null {
    return this._formatDate(date, daySelectorHeaderLabelFormat);
  }

  public getWeekdayHeaderLabel(date: Date): string | null {
    return this._formatDate(date, weekdayLabelFormat);
  }

  public getWeekdayAriaLabel(date: Date): string | null {
    return this._formatDate(date, weekdayAriaLabelFormat);
  }

  protected _formatDate(date: unknown, dateFormat: Intl.DateTimeFormat): string | null {
    return isValidDate(date) ? dateFormat.format(date) : null;
  }
}
