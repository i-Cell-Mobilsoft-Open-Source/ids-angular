import { IdsCalendarComponent } from './calendar/calendar.component';
import { IDS_DATEPICKER_DEFAULT_CONFIG, IDS_DATEPICKER_DEFAULT_CONFIG_FACTORY, IdsDatepickerDefaultConfig } from './datepicker-defaults';
import { IdsDatepickerIntl } from './datepicker-intl';
import { datepickerConnectedPositions } from './datepicker-positions';
import { IDS_DATE_FORMATTER } from './tokens/date-formatter';
import { IDS_DATE_PARSER } from './tokens/date-parser';
import { IdsDatepickerViewType } from './types/datepicker-view';

import { afterNextRender, booleanAttribute, ComponentRef, computed, Directive, effect, ElementRef, forwardRef, inject, Injector, input, OnChanges, OnDestroy, output, signal, SimpleChanges, ViewContainerRef } from '@angular/core';
import { AbstractControl, ControlValueAccessor, NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator, ValidatorFn, Validators } from '@angular/forms';
import { compareDates, deserializeDate, DirectiveBaseWithDefaults, equalDates, getValidDateOrNull, isValidDate } from '@i-cell/ids-angular/core';
import { IdsFormFieldComponent, IdsInputClearHandler } from '@i-cell/ids-angular/forms';
import { IdsOverlayPanelAppearanceType, IdsOverlayRef, IdsOverlayService } from '@i-cell/ids-angular/overlay-panel';
import { filter, Observable, Subscription } from 'rxjs';

const defaultConfig = IDS_DATEPICKER_DEFAULT_CONFIG_FACTORY();

@Directive({
  selector: 'input[idsDatepicker]',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => IdsDatepickerDirective),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => IdsDatepickerDirective),
      multi: true,
    },
    {
      provide: IdsInputClearHandler,
      useExisting: forwardRef(() => IdsDatepickerDirective),
    },
  ],
  host: {
    '(input)': '_handleInput($event)',
    '(blur)': '_handleBlur()',
    '(keydown)': '_handleKeydown($event)',
  },
  exportAs: 'idsDatepicker',
})
export class IdsDatepickerDirective extends DirectiveBaseWithDefaults<IdsDatepickerDefaultConfig>
  implements OnChanges, OnDestroy, ControlValueAccessor, Validator, IdsInputClearHandler {

  protected override _defaultConfig = this._getDefaultConfig(defaultConfig, IDS_DATEPICKER_DEFAULT_CONFIG);
  protected override _hostClasses = signal('');

  private _viewContainerRef = inject(ViewContainerRef);
  private _elementRef = inject(ElementRef);
  private _parent = inject(IdsFormFieldComponent);
  private _overlay = inject(IdsOverlayService);
  private _injector = inject(Injector);
  private _intl = inject(IdsDatepickerIntl);

  public formatter = input(inject(IDS_DATE_FORMATTER));
  public parser = input(inject(IDS_DATE_PARSER));

  public allowAdjacentMonthSelection = input(this._defaultConfig.allowAdjacentMonthSelection, { transform: booleanAttribute });
  public view = input<IdsDatepickerViewType>(this._defaultConfig.view);
  public appearance = input<IdsOverlayPanelAppearanceType>(this._defaultConfig.appearance);
  public minDate = input(null, { transform: (value: unknown) => getValidDateOrNull(deserializeDate(value)) });
  public maxDate = input(null, { transform: (value: unknown) => getValidDateOrNull(deserializeDate(value)) });
  public yearsPerPage = input(this._validateYearsPerPage(this._defaultConfig.yearsPerPage), { transform: this._validateYearsPerPage });
  public hasInputValue = computed(() => this._hasInputValue());

  private _hasInputValue = signal(false);

  private _inputChanges = effect(() => {
    const min = this.minDate();
    const max = this.maxDate();
    const allowAdjacentMonthSelection = this.allowAdjacentMonthSelection();
    const view = this.view();
    const yearsPerPage = this.yearsPerPage();
    const size = this._parent.size();
    const calendar = this._componentRef?.instance;

    if (!calendar) {
      return;
    }

    if (min?.getTime() !== calendar.min()?.getTime()) {
      this._componentRef?.setInput('min', min);
    }
    if (max?.getTime() !== calendar.max()?.getTime()) {
      this._componentRef?.setInput('max', max);
    }
    if (allowAdjacentMonthSelection !== calendar.allowAdjacentMonthSelection()) {
      this._componentRef?.setInput('allowAdjacentMonthSelection', allowAdjacentMonthSelection);
    }
    if (view !== calendar.view()) {
      this._componentRef?.setInput('view', view);
    }
    if (yearsPerPage !== calendar.yearsPerPage()) {
      this._componentRef?.setInput('yearsPerPage', yearsPerPage);
    }
    if (size !== calendar.size()) {
      this._componentRef?.setInput('size', size);
    }
  });

  public openedInput = input<boolean, unknown>(false, { transform: booleanAttribute, alias: 'opened' });
  private _opened = signal(this.openedInput());
  public opened = this._opened.asReadonly();

  public monthSelected = output<Date>();
  public yearSelected = output<Date>();

  private _onChange: (value: unknown) => void = () => {};
  private _onTouched: () => void = () => {};
  private _onValidatorChange: () => void = () => {};

  private _overlayRef: IdsOverlayRef<IdsCalendarComponent> | null = null;
  private _componentRef: ComponentRef<IdsCalendarComponent> | null = null;

  private _overlayCloseSub = Subscription.EMPTY;

  public get clearButtonLabel(): string {
    return this._intl.clearButtonLabel;
  }

  public get value(): Date | null {
    return deserializeDate(this._parent.controlDir()?.value);
  }

  private _isValid = signal(false);

  private _dateFormatValidator: ValidatorFn = (): ValidationErrors | null => (this._isValid() ? null : { idsDateFormat: true });

  private _minValidator: ValidatorFn = (): ValidationErrors | null => {
    const current = getValidDateOrNull(deserializeDate(this.value));
    const min = this.minDate();
    return !min || !current || compareDates(min, current) <= 0 ? null : { 'idsDateMin': { min, current } };
  };

  private _maxValidator: ValidatorFn = (): ValidationErrors | null => {
    const current = getValidDateOrNull(deserializeDate(this.value));
    const max = this.maxDate();
    return !max || !current || compareDates(max, current) >= 0 ? null : { 'idsDateMax': { max, current } };
  };

  // eslint-disable-next-line @stylistic/js/array-bracket-newline, @stylistic/js/array-element-newline
  private _validator = Validators.compose([this._dateFormatValidator, this._minValidator, this._maxValidator]) as ValidatorFn;

  public ngOnChanges(changes: SimpleChanges): void {
    if ('openedInput' in changes) {
      if (this.openedInput()) {
        this.open();
      } else {
        this.close();
      }
    }
    if (('minDate' in changes && !changes['minDate'].firstChange) || ('maxDate' in changes && !changes['maxDate'].firstChange)) {
      this._onValidatorChange();
    }
  }

  public ngOnDestroy(): void {
    this._overlayCloseSub.unsubscribe();
    this._disposeOverlay();
  }

  // #region Value accessor implementation
  public writeValue(obj: unknown): void {
    this._isValid.set(this._isValidValue(deserializeDate(obj)));
    this._setInputValue(obj);
  }

  public registerOnChange(fn: () => void): void {
    this._onChange = fn;
  }

  public registerOnTouched(fn: () => void): void {
    this._onTouched = fn;
  }
  // #endregion

  // #region Validator implementation
  public validate(control: AbstractControl): ValidationErrors | null {
    return this._validator(control);
  }

  public registerOnValidatorChange?(fn: () => void): void {
    this._onValidatorChange = fn;
  }
  // #endregion

  public clear(): void {
    if (this._parent.disabled() || this._parent.readonly()) {
      return;
    }

    this._setInputValue(null);
    this._isValid.set(true);
    this._onChange(null);
    this._onTouched();
    this._parent.controlDir()?.control?.updateValueAndValidity();
    this._componentRef?.setInput('value', null);
  }

  public open(): void {
    if (this.opened() || this._parent.disabled() || this._parent.readonly()) {
      return;
    }

    this._overlayRef = this._overlay.openComponent(IdsCalendarComponent, {
      origin: this._parent.getConnectedOverlayOrigin(),
      positions: datepickerConnectedPositions,
      transformOriginSelector: '.mat-datepicker-content',
      flexibleDimensions: false,
      viewportMargin: 8,
      lockedPosition: true,
      hasBackdrop: true,
      backdropClass: [],
      direction: 'ltr',
      panelClass: 'ids-datepicker-panel',
      viewContainerRef: this._viewContainerRef,
    });

    this._overlayCloseSub = this._overlayRef.closed.subscribe((event) => {
      event?.preventDefault();
      this.close();
    });
    this._overlayCloseSub.add(
      this._onPageNavigationKeydown(this._overlayRef).subscribe((event) => event?.preventDefault()),
    );

    const componentRef = this._overlayRef.componentRef!;

    this._componentRef = componentRef;
    componentRef.setInput('value', this.value);
    componentRef.setInput('min', this.minDate());
    componentRef.setInput('max', this.maxDate());
    componentRef.setInput('allowAdjacentMonthSelection', this.allowAdjacentMonthSelection());
    componentRef.setInput('view', this.view());
    componentRef.setInput('yearsPerPage', this.yearsPerPage());
    componentRef.setInput('appearance', this.appearance());
    componentRef.setInput('size', this._parent.size());

    componentRef.instance.selected.subscribe((selectedDate: Date) => {
      this._onChange(selectedDate);
      this._setInputValue(this.value);
      this._isValid.set(this._isValidValue(this.value));
      this._parent.controlDir()?.control?.updateValueAndValidity();
      this.close();
    });
    componentRef.instance.monthSelected.subscribe((selectedMonth: Date) => this.monthSelected.emit(selectedMonth));
    componentRef.instance.yearSelected.subscribe((selectedYear: Date) => this.yearSelected.emit(selectedYear));

    this._opened.set(true);
  }

  public close(): void {
    if (!this._opened()) {
      return;
    }

    this._overlayCloseSub.unsubscribe();
    this._overlayCloseSub = Subscription.EMPTY;

    this._disposeOverlay();

    this._opened.set(false);

    afterNextRender(() => this._elementRef.nativeElement.focus(), { injector: this._injector });
  }

  protected _handleInput(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    this._hasInputValue.set(text.length > 0);

    const parsed = this.parser()(text);
    this._isValid.set(this._isValidValue(parsed));

    const date = getValidDateOrNull(parsed);
    const valueChanged = !equalDates(date, this.value);

    if (!date || valueChanged) {
      this._onChange(date);
    }
  }

  protected _handleBlur(): void {
    this._onTouched();

    const date = getValidDateOrNull(this.parser()(this._elementRef.nativeElement.value));
    if (date) {
      this._setInputValue(date);
    }
  }

  protected _handleKeydown(event: KeyboardEvent): void {
    if (event.code === 'ArrowDown' && event.altKey && !event.ctrlKey && !event.shiftKey && !event.metaKey) {
      this.open();
    }
  }

  private _isValidValue(value: unknown): boolean {
    return !value || isValidDate(value);
  }

  private _setInputValue(value: unknown): void {
    const text = isValidDate(value) ? this.formatter()(value) : '';
    this._elementRef.nativeElement.value = text;
    this._hasInputValue.set(text.length > 0);
  }

  private _disposeOverlay(): void {
    if (this._overlayRef) {
      this._overlayRef.close();
      this._overlayRef = null;
      this._componentRef = null;
    }
  }

  private _onPageNavigationKeydown(overlayRef: IdsOverlayRef<IdsCalendarComponent>): Observable<KeyboardEvent> {
    return overlayRef.keydownEvents().pipe(filter((event) => [
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'PageUp',
      'PageDown',
    ].includes(event.code)));
  }

  private _validateYearsPerPage(value: number): number {
    if (!Number.isSafeInteger(value) || value <= 0) {
      throw new RangeError('yearsPerPage must be a positive safe integer.');
    }

    return value;
  }
}
