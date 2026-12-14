import { IdsCalendarPage } from './calendar-page';

import { IdsDatepickerIntl } from '../datepicker-intl';
import { IdsDaySelectorComponent } from '../day-selector/day-selector.component';
import { IdsMonthSelectorComponent } from '../month-selector/month-selector.component';
import { IdsDatepickerView, IdsDatepickerViewType } from '../types/datepicker-view';
import { IdsYearSelectorComponent } from '../year-selector/year-selector.component';

import { CdkTrapFocus } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, computed, effect, inject, input, linkedSignal, OnInit, output, signal, untracked, viewChild, ViewEncapsulation } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { IdsButtonComponent } from '@i-cell/ids-angular/button';
import { clampDate, ComponentBaseWithDefaults, IdsSize, IdsSizeType, isValidDate, startOfMonth, startOfYear } from '@i-cell/ids-angular/core';
import { IdsIconComponent } from '@i-cell/ids-angular/icon';
import { IdsIconButtonComponent } from '@i-cell/ids-angular/icon-button';
import { IdsOverlayPanelAppearanceType } from '@i-cell/ids-angular/overlay-panel';
import { map, startWith } from 'rxjs';

@Component({
  selector: 'ids-calendar',
  imports: [
    IdsButtonComponent,
    IdsIconComponent,
    IdsIconButtonComponent,
    IdsDaySelectorComponent,
    IdsMonthSelectorComponent,
    IdsYearSelectorComponent,
  ],
  templateUrl: './calendar.component.html',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [CdkTrapFocus],
  host: {
    'class': 'ids-calendar-surface',
    'role': 'dialog',
    'aria-modal': 'true',
    '[attr.aria-label]': '_intl.calendarLabel',
  },
})
export class IdsCalendarComponent extends ComponentBaseWithDefaults<object> implements OnInit {
  protected readonly _defaultConfig = {};
  protected override get _hostName(): string {
    return 'calendar';
  }

  private _cdRef = inject(ChangeDetectorRef);
  protected _intl = inject(IdsDatepickerIntl);

  public value = input<Date | null>(null);
  public size = input.required<IdsSizeType>();
  public view = input.required<IdsDatepickerViewType>();
  public appearance = input.required<IdsOverlayPanelAppearanceType>();
  public min = input<Date | null>(null);
  public max = input<Date | null>(null);
  public allowAdjacentMonthSelection = input.required<boolean>();
  public yearsPerPage = input.required<number>();

  public selected = output<Date>();
  public monthSelected = output<Date>();
  public yearSelected = output<Date>();

  private _calendarPage = viewChild(IdsCalendarPage);

  protected _view = linkedSignal(() => this.view());

  protected _hostClasses = computed(() => this._getHostClasses([
    this.size(),
    this.appearance(),
  ]));

  protected _headerButtonSize = computed(() => (this.size() === IdsSize.DENSE ? IdsSize.COMPACT : this.size()));
  protected _headerLabel = computed<string>(() => this._calendarPage()?.headerLabel() ?? '');

  protected _prevPageLabel = computed<string>(() => {
    this._intlChangeIndex();
    switch (this._view()) {
      case IdsDatepickerView.DAY:
        return this._intl.prevMonthLabel;
      case IdsDatepickerView.MONTH:
        return this._intl.prevYearLabel;
      case IdsDatepickerView.YEAR:
        return this._intl.prevYearsPageLabel;
    }
  });

  protected _nextPageLabel = computed<string>(() => {
    this._intlChangeIndex();
    switch (this._view()) {
      case IdsDatepickerView.DAY:
        return this._intl.nextMonthLabel;
      case IdsDatepickerView.MONTH:
        return this._intl.nextYearLabel;
      case IdsDatepickerView.YEAR:
        return this._intl.nextYearsPageLabel;
    }
  });

  protected _switchViewTarget = computed<IdsDatepickerViewType>(() => (
    this._view() === IdsDatepickerView.DAY ? IdsDatepickerView.YEAR : IdsDatepickerView.DAY
  ));

  protected _switchViewLabel(): string {
    return this._intl.getSwitchViewLabel(this._headerLabel(), this._switchViewTarget());
  }

  protected _focusedDate = linkedSignal<{ min: Date | null; max: Date | null }, Date>({
    source: () => ({
      min: this.min(),
      max: this.max(),
    }),
    computation: ({ min, max }, previous): Date => {
      const date = previous ? previous.value : untracked(() => this.value());
      const safeValue = isValidDate(date) ? date : new Date();
      return clampDate(safeValue, min, max);
    },
    equal: (previous, current) => previous.getTime() === current.getTime(),
  });

  protected _liveAnnouncement = signal('');
  private _lastAnnouncedPage: { label: string; view: IdsDatepickerViewType; intlChangeIndex: number } | null = null;
  private _announcePageChanges = effect(() => {
    const view = this._view();
    const page = this._calendarPage();

    // While the view is switching, the previous page (and its label) is still rendered: wait for the new one
    if (!page || page.pageView !== view) {
      return;
    }

    const label = page.headerLabel();
    if (!label) {
      return;
    }

    const intlChangeIndex = this._intlChangeIndex();
    const last = this._lastAnnouncedPage;
    this._lastAnnouncedPage = { label, view, intlChangeIndex };

    // Nothing is announced when the calendar opens, only on later changes.
    // A label that only changed because of new intl texts is not a page change either.
    if (!last || (last.label === label && last.view === view) || last.intlChangeIndex !== intlChangeIndex) {
      return;
    }

    this._liveAnnouncement.set(untracked(() => this._intl.getViewChangeAnnouncement(label, view, last.view !== view)));
  });

  private _intlChangeIndex = toSignal(this._intl.changes.pipe(startWith(null), map((_nil, index) => index)), { requireSync: true });

  public ngOnInit(): void {
    this._intl.changes.pipe(takeUntilDestroyed(this._destroyRef)).subscribe(() => this._cdRef.markForCheck());
  }

  protected _selectYear(selectedYear: Date): void {
    this._setFocusedDate(selectedYear);
    this.yearSelected.emit(startOfYear(selectedYear));
    this._view.set(IdsDatepickerView.MONTH);
  }

  protected _selectMonth(selectedMonth: Date): void {
    this._setFocusedDate(selectedMonth);
    this.monthSelected.emit(startOfMonth(selectedMonth));
    this._view.set(IdsDatepickerView.DAY);
  }

  protected _selectDate(date: Date): void {
    this.selected.emit(date);
  }

  protected _hasPrevPage(): boolean {
    return this._calendarPage()?.hasPreviousPage() ?? true;
  }

  protected _gotoPrevPage(): void {
    this._calendarPage()!.gotoPreviousPage();
  }

  protected _hasNextPage(): boolean {
    return this._calendarPage()?.hasNextPage() ?? true;
  }

  protected _gotoNextPage(): void {
    this._calendarPage()!.gotoNextPage();
  }

  protected _switchView(): void {
    this._view.set(this._switchViewTarget());
  }

  private _setFocusedDate(date: Date | null): void {
    const safeValue = isValidDate(date) ? date : new Date();
    this._focusedDate.set(clampDate(safeValue, this.min(), this.max()));
    this._cdRef.markForCheck();
  }
}
