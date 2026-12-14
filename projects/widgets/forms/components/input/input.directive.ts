import { IDS_INPUT_DEFAULT_CONFIG, IDS_INPUT_DEFAULT_CONFIG_FACTORY, IdsInputDefaultConfig } from './input-defaults';
import { IdsInputClearHandler } from './tokens/input-clear-handler';
import { IdsInputType } from './types/input.type';

import { IdsClearValueComponent } from '../../common/clear-value/clear-value.component';
import { AbstractErrorStateMatcher } from '../../common/error/error-state';
import { AbstractSuccessStateMatcher } from '../../common/success/success-state';
import { formFieldControlClass, IdsFormFieldControl } from '../form-field/form-field-control';
import { IdsFormFieldComponent } from '../form-field/form-field.component';
import { IDS_FORM_FIELD_CONTROL } from '../form-field/tokens/form-field-control';

import { AfterViewInit, booleanAttribute, ComponentRef, computed, Directive, effect, ElementRef, inject, input, isDevMode, OnDestroy, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlEvent, StatusChangeEvent, ValueChangeEvent } from '@angular/forms';

const defaultConfig = IDS_INPUT_DEFAULT_CONFIG_FACTORY();
const IDS_TEXTAREA_SCROLLBAR_WIDTH = '--ids-textarea-scrollbar-width';

const IDS_INPUT_INVALID_TYPES: IdsInputType[] = [
  'button',
  'checkbox',
  'file',
  'hidden',
  'image',
  'radio',
  'range',
  'reset',
  'submit',
];

@Directive({
  selector: `input[idsInput][ngModel]:not([formControl]):not([formControlName]),
             input[idsInput][formControl]:not([ngModel]):not([formControlName]),
             input[idsInput][formControlName]:not([ngModel]):not([formControl]),
             textarea[idsInput][ngModel]:not([formControl]):not([formControlName]),
             textarea[idsInput][formControl]:not([ngModel]):not([formControlName]),
             textarea[idsInput][formControlName]:not([ngModel]):not([formControl])`,
  exportAs: 'idsInput',
  standalone: true,
  providers: [
    {
      provide: IDS_FORM_FIELD_CONTROL,
      useExisting: IdsInputDirective,
    },
  ],
  host: {
    '[attr.placeholder]': 'placeholder()',
    '[attr.disabled]': 'disabled() ? "" : null',
    '[attr.readonly]': 'readonly() ? "" : null',
    '(focus)': '_focusChanged(true)',
    '(blur)': '_focusChanged(false)',
    '(input)': '_checkInputValue()',
  },
})
export class IdsInputDirective extends IdsFormFieldControl<IdsInputDefaultConfig> implements AfterViewInit, OnDestroy {
  protected override get _hostName(): string {
    return 'input';
  }

  protected readonly _elementRef = inject<ElementRef<HTMLInputElement> | ElementRef<HTMLTextAreaElement>>(ElementRef);

  protected readonly _defaultConfig = this._getDefaultConfig(defaultConfig, IDS_INPUT_DEFAULT_CONFIG);

  private readonly _clearHandler = inject(IdsInputClearHandler, { self: true, optional: true });
  private readonly _formField = inject(IdsFormFieldComponent, { optional: true });
  private _clearButtonRef: ComponentRef<IdsClearValueComponent> | null = null;
  private _scrollbarObserver: ResizeObserver | null = null;

  private _focused = false;
  private _hasInputValue = signal(false);

  public name = input<string>();
  public type = input<IdsInputType>('text');

  public readonly errorStateMatcher = input<AbstractErrorStateMatcher>(inject(this._defaultConfig.errorStateMatcher));
  public readonly successStateMatcher = input<AbstractSuccessStateMatcher>(inject(this._defaultConfig.successStateMatcher));

  public readonly clearable = input(this._defaultConfig.clearable, { transform: booleanAttribute });
  public readonly ariaLabelClear = input<string>('');
  public readonly hasInputValue = computed(() => (this._clearHandler ? this._clearHandler.hasInputValue() : this._hasInputValue()));
  public readonly showClearButton = computed(() => this.clearable() && !this.readonly() && this.hasInputValue());
  public readonly clearButtonLabel = computed(() => this.ariaLabelClear() || this._clearHandler?.clearButtonLabel || '');

  protected _hostClasses = computed(() => this._getHostClasses([], [formFieldControlClass]));

  private _validateTypeEffect = effect(() => {
    this._validateType(this.type());
  });

  /** Renders the clear button into the form field's infix container (after the input) */
  private _clearButtonEffect = effect(() => {
    const container = this._formField?.infixContainer();
    const show = this.showClearButton();
    const label = this.clearButtonLabel();
    const disabled = this.disabled();

    if (!container) {
      return;
    }

    untracked(() => {
      if (show && !this._clearButtonRef) {
        this._clearButtonRef = container.createComponent(IdsClearValueComponent);
        this._clearButtonRef.instance.clear.subscribe(() => this.clear());
        this._observeScrollbar();
      } else if (!show && this._clearButtonRef) {
        this._destroyClearButton();
      }

      this._clearButtonRef?.setInput('label', label);
      this._clearButtonRef?.setInput('disabled', disabled);
    });
  });

  public ngAfterViewInit(): void {
    queueMicrotask(() => {
      const control = this.ngControl()?.control;
      this._checkInputValue();
      if (control) {
        this._disabled.set(control.status === 'DISABLED');
        control.events.pipe(takeUntilDestroyed(this._destroyRef)).subscribe((event) => this.updateControlState(event));
      }
    });
  }

  public ngOnDestroy(): void {
    this._destroyClearButton();
  }

  private _validateType(type: IdsInputType): void {
    if (isDevMode() && IDS_INPUT_INVALID_TYPES.indexOf(type) > -1) {
      throw this._createHostError(`Input type ${type} is not supportedby idsInput`);
    }
  }

  public focus(options?: FocusOptions): void {
    this._elementRef.nativeElement.focus(options);
  }

  public clear(): void {
    if (this.disabled() || this.readonly()) {
      return;
    }

    if (this._clearHandler) {
      this._clearHandler.clear();
    } else {
      const element = this._elementRef.nativeElement;
      element.value = '';
      // let the element's value accessor (DefaultValueAccessor, NumberValueAccessor, ...) propagate the change
      element.dispatchEvent(new Event('input'));
      this.ngControl()?.control?.markAsTouched();
    }
    this.focus();
  }

  private _destroyClearButton(): void {
    this._unobserveScrollbar();
    this._clearButtonRef?.destroy();
    this._clearButtonRef = null;
  }

  // Textarea only! The calculated width is exposed as a CSS variable on the infix.
  private _observeScrollbar(): void {
    const element = this._elementRef.nativeElement;
    const infix = element.parentElement;
    if (!(element instanceof HTMLTextAreaElement) || !infix || typeof ResizeObserver === 'undefined') {
      return;
    }

    this._scrollbarObserver = new ResizeObserver(() => {
      const scrollbarWidth = element.offsetWidth - element.clientWidth;
      infix.style.setProperty(IDS_TEXTAREA_SCROLLBAR_WIDTH, `${scrollbarWidth}px`);
    });
    this._scrollbarObserver.observe(element);
  }

  private _unobserveScrollbar(): void {
    if (!this._scrollbarObserver) {
      return;
    }
    this._scrollbarObserver.disconnect();
    this._scrollbarObserver = null;
    this._elementRef.nativeElement.parentElement?.style.removeProperty(IDS_TEXTAREA_SCROLLBAR_WIDTH);
  }

  protected _checkInputValue(): void {
    this._hasInputValue.set(this._elementRef.nativeElement.value.length > 0);
  }

  protected _focusChanged(isFocused: boolean): void {
    if (isFocused !== this._focused) {
      this._focused = isFocused;
    }
  }

  public updateControlState(event: ControlEvent): void {
    this._errorStateTracker?.updateErrorState();
    this._successStateTracker?.updateSuccessState();

    if (event instanceof StatusChangeEvent) {
      this._disabled.set(event.status === 'DISABLED');
    }
    if (event instanceof ValueChangeEvent) {
      this._checkInputValue();
    }
  }

  /**
   * Should be an arrow function in order to handle `this` outside of this class
   */
  public onContainerClick = (): void => {
    if (!this._focused && !this.readonly() && !this.disabled()) {
      this.focus();
    }
  };
}
