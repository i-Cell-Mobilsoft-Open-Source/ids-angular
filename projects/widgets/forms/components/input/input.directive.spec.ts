import { IDS_INPUT_DEFAULT_CONFIG } from './input-defaults';
import { IdsInputDirective } from './input.directive';
import { IdsInputClearHandler } from './tokens/input-clear-handler';
import { IdsInputType } from './types/input.type';

import { AbstractErrorStateMatcher, ErrorStateMatcher } from '../../common/error/error-state';
import { SuccessStateMatcher } from '../../common/success/success-state';
import { IdsLabelDirective } from '../../directives/label.directive';
import { IdsFormFieldComponent } from '../form-field/form-field.component';
import { IdsErrorDefinitionDirective } from '../message/error-message/error-definition.directive';
import { IdsErrorMessageComponent } from '../message/error-message/error-message.component';
import { IdsHintMessageComponent } from '../message/hint-message/hint-message.component';
import { IdsSuccessMessageComponent } from '../message/success-message/success-message.component';

import { Component, Directive, Injectable, Provider, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, StatusChangeEvent, Validators } from '@angular/forms';
import { axe } from 'jest-axe';

@Injectable({ providedIn: 'root' })
class AlwaysErrorStateMatcher extends AbstractErrorStateMatcher {
  public isErrorState(): boolean {
    return true;
  }
}

@Component({
  imports: [
    ReactiveFormsModule,
    IdsFormFieldComponent,
    IdsLabelDirective,
    IdsInputDirective,
    IdsHintMessageComponent,
    IdsErrorMessageComponent,
    IdsErrorDefinitionDirective,
    IdsSuccessMessageComponent,
  ],
  template: `
    <ids-form-field>
      <ids-label>Name</ids-label>
      <input
        idsInput
        ariaLabelClear="Clear"
        [type]="type"
        [placeholder]="placeholder"
        [readonly]="readonly"
        [canHandleSuccessState]="canHandleSuccessState"
        [formControl]="control"
      />
      <ids-hint-message>Enter your full name</ids-hint-message>
      <ids-error-message>
        <ids-error-def code="required">Name is required</ids-error-def>
      </ids-error-message>
      <ids-success-message>Looks good</ids-success-message>
    </ids-form-field>
  `,
})
class TestHostComponent {
  public directive = viewChild.required(IdsInputDirective);
  public control = new FormControl<string | null>('');
  public type: IdsInputType = 'text';
  public placeholder = '';
  public readonly = false;
  public canHandleSuccessState = false;
}

@Component({
  imports: [
    FormsModule,
    IdsInputDirective,
  ],
  template: '<textarea idsInput aria-label="Comment" [disabled]="disabled" [(ngModel)]="value"></textarea>',
})
class TextareaHostComponent {
  public directive = viewChild.required(IdsInputDirective);
  public value = '';
  public disabled = false;
}

const unsupportedTypes: IdsInputType[] = [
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

let fixture: ComponentFixture<TestHostComponent>;
let host: TestHostComponent;
let element: HTMLElement;

async function configure(providers: Provider[] = []): Promise<void> {
  await TestBed.configureTestingModule({
    imports: [
      TestHostComponent,
      TextareaHostComponent,
    ],
    providers,
  }).compileComponents();
}

async function renderFixture<T>(target: ComponentFixture<T>): Promise<void> {
  target.detectChanges();
  await target.whenStable();
  target.detectChanges();
}

async function render(): Promise<void> {
  await renderFixture(fixture);
}

async function set(props: Partial<TestHostComponent>): Promise<void> {
  Object.assign(host, props);
  await render();
}

/** Some states, like a control that starts disabled, can only be set before the first render. */
async function createHost(props: Partial<TestHostComponent> = {}): Promise<void> {
  fixture = TestBed.createComponent(TestHostComponent);
  host = fixture.componentInstance;
  element = fixture.nativeElement as HTMLElement;
  await set(props);
}

async function createTextareaHost(): Promise<ComponentFixture<TextareaHostComponent>> {
  const textareaFixture = TestBed.createComponent(TextareaHostComponent);
  await renderFixture(textareaFixture);
  return textareaFixture;
}

async function disable(): Promise<void> {
  host.control.disable();
  await render();
}

async function touchWith(value: string | null): Promise<void> {
  host.control.setValue(value);
  host.control.markAsTouched();
  await render();
}

function input(): HTMLInputElement {
  return element.querySelector<HTMLInputElement>('input')!;
}

function container(): HTMLElement {
  return element.querySelector<HTMLElement>('.ids-form-field__field-wrapper__container')!;
}

function messageTexts(): string {
  return element.querySelector('.ids-form-field__message-container')?.textContent ?? '';
}

beforeEach(async() => {
  await configure();
  await createHost();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('IdsInputDirective rendering', () => {
  it('should render with the default configuration', () => {
    const directive = host.directive();

    expect(Array.from(input().classList)).toEqual(expect.arrayContaining([
      'ids-input',
      'ids-form-field-control',
    ]));
    expect(input().id).toMatch(/^ids-input-\d+$/);
    expect(directive.type()).toBe('text');
    expect(directive.disabled()).toBe(false);
    expect(directive.errorStateMatcher()).toBeInstanceOf(ErrorStateMatcher);
    expect(directive.successStateMatcher()).toBeInstanceOf(SuccessStateMatcher);
  });

  it('should use the matchers of a provided default configuration', async() => {
    TestBed.resetTestingModule();
    await configure([
      {
        provide: IDS_INPUT_DEFAULT_CONFIG,
        useValue: { errorStateMatcher: AlwaysErrorStateMatcher },
      },
    ]);
    await createHost();

    expect(host.directive().errorStateMatcher()).toBeInstanceOf(AlwaysErrorStateMatcher);
    expect(host.directive().successStateMatcher()).toBeInstanceOf(SuccessStateMatcher);
    expect(host.directive().hasErrorState()).toBe(true);
  });

  it('should reflect the placeholder and the readonly state on the native element', async() => {
    await set({ placeholder: 'John Doe', readonly: true });

    expect(input().getAttribute('placeholder')).toBe('John Doe');
    expect(input().getAttribute('readonly')).toBe('');
  });

  it('should accept a supported type', async() => {
    await set({ type: 'email' });

    expect(host.directive().type()).toBe('email');
  });

  it.each(unsupportedTypes)('should throw for the unsupported "%s" type', (type) => {
    host.type = type;

    expect(() => fixture.detectChanges()).toThrow(`ids-input: Input type ${type} is not supportedby idsInput`);
  });
});

describe('IdsInputDirective form control integration', () => {
  it('should follow the disabled state of the control', async() => {
    await disable();
    expect(host.directive().disabled()).toBe(true);
    expect(input().hasAttribute('disabled')).toBe(true);

    host.control.enable();
    await render();
    expect(host.directive().disabled()).toBe(false);
    expect(input().hasAttribute('disabled')).toBe(false);
  });

  it('should update the error and the success states on control events', async() => {
    await set({ canHandleSuccessState: true });
    host.control.setValidators(Validators.required);

    await touchWith(null);
    expect(host.directive().hasErrorState()).toBe(true);
    expect(host.directive().hasSuccessState()).toBe(false);

    await touchWith('John');
    expect(host.directive().hasErrorState()).toBe(false);
    expect(host.directive().hasSuccessState()).toBe(true);
  });

  it('should handle control events before the state trackers are initialized', () => {
    const earlyFixture = TestBed.createComponent(TestHostComponent);
    earlyFixture.detectChanges();
    const directive = earlyFixture.componentInstance.directive();

    directive.updateControlState(new StatusChangeEvent('DISABLED', earlyFixture.componentInstance.control));

    expect(directive.disabled()).toBe(true);
  });

  it('should skip the control subscription without a control', async() => {
    const directive = host.directive();
    directive.ngControl.set(null);
    directive.ngAfterViewInit();
    await fixture.whenStable();

    expect(directive.disabled()).toBe(false);
  });

  it('should work as a textarea with ngModel', async() => {
    const textareaFixture = await createTextareaHost();
    const textarea = (textareaFixture.nativeElement as HTMLElement).querySelector('textarea')!;

    textarea.value = 'Hello';
    textarea.dispatchEvent(new Event('input'));
    expect(textareaFixture.componentInstance.value).toBe('Hello');

    textareaFixture.componentInstance.disabled = true;
    await renderFixture(textareaFixture);
    expect(textareaFixture.componentInstance.directive().disabled()).toBe(true);
    expect(textarea.disabled).toBe(true);
  });
});

describe('IdsInputDirective focus handling', () => {
  it('should forward the focus options to the native element', () => {
    const nativeFocus = jest.spyOn(input(), 'focus');

    host.directive().focus({ preventScroll: true });

    expect(nativeFocus).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(input());
  });

  it('should focus the input on a container click only when it is not focused yet', () => {
    const focus = jest.spyOn(host.directive(), 'focus');
    input().dispatchEvent(new Event('blur'));

    container().click();
    expect(focus).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(input());

    container().click();
    expect(focus).toHaveBeenCalledTimes(1);

    input().blur();
    container().click();
    expect(focus).toHaveBeenCalledTimes(2);
  });

  it.each<[string, () => Promise<void>]>([
    [
      'readonly',
      (): Promise<void> => set({ readonly: true }),
    ],
    [
      'disabled',
      disable,
    ],
  ])('should not focus the input on a container click when %s', async(_name, apply) => {
    await apply();

    container().click();

    expect(document.activeElement).not.toBe(input());
  });
});

describe('IdsInputDirective accessibility', () => {
  it('should be labelled by the form field label', () => {
    const label = element.querySelector('label')!;

    expect(label.htmlFor).toBe(input().id);
    expect(label.textContent).toContain('Name');
  });

  it('should expose the disabled state natively', async() => {
    await disable();

    expect(input().disabled).toBe(true);
    expect(input().getAttribute('disabled')).toBe('');
  });

  it('should display the error message only for an invalid touched input', async() => {
    host.control.setValidators(Validators.required);
    host.control.updateValueAndValidity();
    await render();
    expect(messageTexts()).not.toContain('Name is required');

    await touchWith(null);
    expect(messageTexts()).toContain('Name is required');
  });

  it('should set and remove the described by ids', () => {
    host.directive().setDescribedByIds([
      'hint',
      'error',
    ]);
    expect(input().getAttribute('aria-describedby')).toBe('hint error');

    host.directive().setDescribedByIds([]);
    expect(input().hasAttribute('aria-describedby')).toBe(false);
  });

  it.each<[string, () => Promise<void>]>([
    [
      'by default',
      (): Promise<void> => render(),
    ],
    [
      'with a placeholder and a value',
      (): Promise<void> => {
        host.control.setValue('John'); return set({ placeholder: 'John Doe' });
      },
    ],
    [
      'when readonly',
      (): Promise<void> => set({ readonly: true }),
    ],
    [
      'when disabled',
      disable,
    ],
    [
      'with an error message',
      (): Promise<void> => {
        host.control.setValidators(Validators.required); return touchWith(null);
      },
    ],
    [
      'with a success message',
      async(): Promise<void> => {
        await set({ canHandleSuccessState: true }); await touchWith('John');
      },
    ],
  ])('should have no axe violations %s', async(_name, setup) => {
    await setup();

    expect(await axe(element)).toHaveNoViolations();
  });

  it('should have no axe violations as a labelled textarea', async() => {
    const textareaFixture = await createTextareaHost();

    expect(await axe(textareaFixture.nativeElement as HTMLElement)).toHaveNoViolations();
  });
});

@Component({
  imports: [
    IdsFormFieldComponent,
    IdsInputDirective,
    ReactiveFormsModule,
  ],
  template: `
    <ids-form-field>
      <input
        idsInput
        aria-label="Name"
        ariaLabelClear="Clear name"
        [formControl]="control"
        [clearable]="clearable()"
        [readonly]="readonly()"
      />
    </ids-form-field>
  `,
})
class ClearableTestHostComponent {
  public control = new FormControl<string | null>('John');
  public clearable = signal(true);
  public readonly = signal(false);
}

describe('IdsInputDirective clearable', () => {
  let fixture: ComponentFixture<ClearableTestHostComponent>;
  let host: ClearableTestHostComponent;
  let input: HTMLInputElement;

  const clearButton = (): HTMLButtonElement | null => fixture.nativeElement.querySelector('.ids-form-field__infix ids-clear-value button');

  beforeEach(async() => {
    fixture = TestBed.createComponent(ClearableTestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    input = fixture.nativeElement.querySelector('input');
  });

  it('should not render the clear button when clearable is off', () => {
    host.clearable.set(false);
    fixture.detectChanges();

    expect(clearButton()).toBeNull();
    expect(fixture.nativeElement.querySelector('ids-clear-value')).toBeNull();
  });

  it('should render the clear button in the infix right after the input when it has a value', () => {
    expect(clearButton()).not.toBeNull();
    expect(input.nextElementSibling?.matches('ids-clear-value')).toBe(true);
    expect(clearButton()!.getAttribute('aria-label')).toBe('Clear name');
  });

  it('should hide the clear button when readonly or empty', () => {
    host.readonly.set(true);
    fixture.detectChanges();
    expect(clearButton()).toBeNull();

    host.readonly.set(false);
    host.control.setValue('');
    fixture.detectChanges();
    expect(clearButton()).toBeNull();
  });

  it('should show the clear button after typing', () => {
    host.control.setValue('');
    fixture.detectChanges();

    input.value = 'a';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(clearButton()).not.toBeNull();
  });

  it('should clear the value, mark the control as touched and keep focus', () => {
    clearButton()!.click();
    fixture.detectChanges();

    expect(input.value).toBe('');
    expect(host.control.value).toBe('');
    expect(host.control.touched).toBe(true);
    expect(document.activeElement).toBe(input);
    expect(clearButton()).toBeNull();
  });

  it('should disable the clear button when the control is disabled', async() => {
    host.control.disable();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(clearButton()!.disabled).toBe(true);
  });
});

const INITIAL_AGE = 42;

@Directive({
  selector: 'input[appFakeClearHandler]',
  providers: [
    {
      provide: IdsInputClearHandler,
      useExisting: FakeClearHandlerDirective,
    },
  ],
})
class FakeClearHandlerDirective implements IdsInputClearHandler {
  public readonly hasInputValue = signal(true);
  public readonly clearButtonLabel = 'Handler label';
  public clear = jest.fn();
}

@Component({
  imports: [
    IdsFormFieldComponent,
    IdsInputDirective,
    FormsModule,
    ReactiveFormsModule,
    FakeClearHandlerDirective,
  ],
  template: `
    <input idsInput aria-label="No field" ariaLabelClear="Clear" [formControl]="noFieldControl" />

    <ids-form-field class="default-config-field">
      <input idsInput aria-label="Default config" ariaLabelClear="Clear" [formControl]="defaultConfigControl" />
    </ids-form-field>

    <ids-form-field class="ng-model-field">
      <input idsInput aria-label="Name" name="name" ariaLabelClear="Clear" [(ngModel)]="name" />
    </ids-form-field>

    <ids-form-field class="number-field">
      <input idsInput type="number" aria-label="Age" ariaLabelClear="Clear" [formControl]="numberControl" />
    </ids-form-field>

    <ids-form-field class="textarea-field">
      <textarea idsInput aria-label="Comment" ariaLabelClear="Clear" [formControl]="textareaControl"></textarea>
    </ids-form-field>

    <ids-form-field class="handler-field">
      <input
        #handlerInput="idsInput"
        idsInput
        appFakeClearHandler
        aria-label="Date"
        [ariaLabelClear]="handlerAriaLabelClear()"
        [formControl]="handlerControl"
      />
    </ids-form-field>

    <ids-form-field class="swap-field">
      @if (showFirst()) {
        <input idsInput class="first" aria-label="First" ariaLabelClear="Clear" [formControl]="firstControl" />
      } @else {
        <input idsInput class="second" aria-label="Second" ariaLabelClear="Clear" [formControl]="secondControl" />
      }
    </ids-form-field>
  `,
})
class ClearableScenariosHostComponent {
  public handlerInput = viewChild.required<IdsInputDirective>('handlerInput');
  public handler = viewChild.required(FakeClearHandlerDirective);

  public noFieldControl = new FormControl<string | null>('value');
  public defaultConfigControl = new FormControl<string | null>('value');
  public name = 'John';
  public numberControl = new FormControl<number | null>(INITIAL_AGE);
  public textareaControl = new FormControl<string | null>('Some comment');
  public handlerControl = new FormControl<string | null>(null);
  public handlerAriaLabelClear = signal('');
  public showFirst = signal(true);
  public firstControl = new FormControl<string | null>('first');
  public secondControl = new FormControl<string | null>('second');
}

let scenarioFixture: ComponentFixture<ClearableScenariosHostComponent>;
let scenarioHost: ClearableScenariosHostComponent;

const field = (name: string): HTMLElement => scenarioFixture.nativeElement.querySelector(`.${name}-field`);
const clearButtonIn = (name: string): HTMLButtonElement | null => field(name).querySelector('ids-clear-value button');
const controlIn = <T extends HTMLElement = HTMLInputElement>(name: string): T => field(name).querySelector('input, textarea') as T;

async function createScenarios(providers: Provider[] = []): Promise<void> {
  TestBed.resetTestingModule();
  await TestBed.configureTestingModule({ providers }).compileComponents();
  scenarioFixture = TestBed.createComponent(ClearableScenariosHostComponent);
  scenarioHost = scenarioFixture.componentInstance;
  await renderFixture(scenarioFixture);
}

async function clickClear(name: string): Promise<void> {
  clearButtonIn(name)!.click();
  await renderFixture(scenarioFixture);
}

describe('IdsInputDirective clearable scenarios', () => {
  describe('with the default config', () => {
    beforeEach(async() => {
      await createScenarios();
    });

    it('should not render a clear button and not throw outside of a form field', () => {
      const input = scenarioFixture.nativeElement.querySelector('input[aria-label="No field"]') as HTMLInputElement;

      expect(input.nextElementSibling?.matches('ids-clear-value') ?? false).toBe(false);
      expect(input.parentElement?.querySelector(':scope > ids-clear-value')).toBeNull();
    });

    it('should clear an ngModel bound input', async() => {
      await clickClear('ng-model');

      expect(controlIn('ng-model').value).toBe('');
      expect(scenarioHost.name).toBe('');
      expect(clearButtonIn('ng-model')).toBeNull();
    });

    it('should set a number input\'s control value to null', async() => {
      await clickClear('number');

      expect(controlIn('number').value).toBe('');
      expect(scenarioHost.numberControl.value).toBeNull();
      expect(scenarioHost.numberControl.touched).toBe(true);
    });

    it('should clear a textarea and render the button right after it', async() => {
      const textarea = controlIn<HTMLTextAreaElement>('textarea');
      expect(textarea.nextElementSibling?.matches('ids-clear-value')).toBe(true);

      await clickClear('textarea');

      expect(textarea.value).toBe('');
      expect(scenarioHost.textareaControl.value).toBe('');
      expect(document.activeElement).toBe(textarea);
    });

    it('should delegate value detection, clearing and the fallback label to an IdsInputClearHandler', async() => {
      // the control is empty, but the handler reports text in the input (e.g. an unparsable date)
      expect(clearButtonIn('handler')).not.toBeNull();
      expect(clearButtonIn('handler')!.getAttribute('aria-label')).toBe('Handler label');

      await clickClear('handler');

      expect(scenarioHost.handler().clear).toHaveBeenCalledTimes(1);
      expect(document.activeElement).toBe(controlIn('handler'));

      scenarioHost.handler().hasInputValue.set(false);
      await renderFixture(scenarioFixture);
      expect(clearButtonIn('handler')).toBeNull();
    });

    it('should prefer ariaLabelClear over the clear handler\'s label', async() => {
      scenarioHost.handlerAriaLabelClear.set('Clear date');
      await renderFixture(scenarioFixture);

      expect(clearButtonIn('handler')!.getAttribute('aria-label')).toBe('Clear date');
    });

    it('should ignore clear() while disabled or readonly', async() => {
      const directive = scenarioHost.handlerInput();
      const handler = scenarioHost.handler();

      scenarioHost.handlerControl.disable();
      await renderFixture(scenarioFixture);
      directive.clear();
      expect(handler.clear).not.toHaveBeenCalled();

      scenarioHost.handlerControl.enable();
      await renderFixture(scenarioFixture);
      directive.clear();
      expect(handler.clear).toHaveBeenCalledTimes(1);
    });

    it('should remove its clear button when the input is destroyed', async() => {
      expect(field('swap').querySelectorAll('ids-clear-value').length).toBe(1);

      scenarioHost.showFirst.set(false);
      await renderFixture(scenarioFixture);

      const clearValues = field('swap').querySelectorAll('ids-clear-value');
      expect(clearValues.length).toBe(1);
      expect(field('swap').querySelector('input.first')).toBeNull();
      expect(field('swap').querySelector('input.second')!.nextElementSibling).toBe(clearValues[0]);
    });

    it('should have no axe violations while the clear button is shown', async() => {
      expect(clearButtonIn('textarea')).not.toBeNull();
      expect(await axe(field('textarea'))).toHaveNoViolations();
    });
  });
});

describe('IdsInputDirective clearable default config', () => {
  describe('with clearable turned off in IDS_INPUT_DEFAULT_CONFIG', () => {
    beforeEach(async() => {
      await createScenarios([
        {
          provide: IDS_INPUT_DEFAULT_CONFIG,
          useValue: { clearable: false },
        },
      ]);
    });

    it('should not render a clear button', () => {
      expect(clearButtonIn('default-config')).toBeNull();
      expect(clearButtonIn('textarea')).toBeNull();
    });
  });
});

const SCROLLBAR_WIDTH_VAR = '--ids-textarea-scrollbar-width';
const TEXTAREA_OFFSET_WIDTH = 300;
const TEXTAREA_CLIENT_WIDTH = 285;

class ResizeObserverMock {
  public static instances: ResizeObserverMock[] = [];
  public readonly observed: Element[] = [];
  public readonly disconnect = jest.fn();

  constructor(private readonly _callback: ResizeObserverCallback) {
    ResizeObserverMock.instances.push(this);
  }

  public observe(element: Element): void {
    this.observed.push(element);
  }

  public unobserve(): void {
    // not used by the directive
  }

  public trigger(): void {
    this._callback([], this as unknown as ResizeObserver);
  }
}

describe('IdsInputDirective textarea scrollbar width', () => {
  const originalResizeObserver = globalThis.ResizeObserver;

  const textareaObserver = (): ResizeObserverMock | undefined =>
    ResizeObserverMock.instances.find((observer) => observer.observed.includes(controlIn('textarea')));

  beforeEach(async() => {
    ResizeObserverMock.instances = [];
    globalThis.ResizeObserver = ResizeObserverMock as unknown as typeof ResizeObserver;
    await createScenarios();
  });

  afterEach(() => {
    globalThis.ResizeObserver = originalResizeObserver;
  });

  it('should observe only the clearable textarea, not the inputs', () => {
    const observedElements = ResizeObserverMock.instances.flatMap((observer) => observer.observed);

    expect(observedElements).toEqual([controlIn('textarea')]);
  });

  it('should expose the textarea scrollbar width on the infix', () => {
    const textarea = controlIn<HTMLTextAreaElement>('textarea');
    Object.defineProperty(textarea, 'offsetWidth', { configurable: true, value: TEXTAREA_OFFSET_WIDTH });
    Object.defineProperty(textarea, 'clientWidth', { configurable: true, value: TEXTAREA_CLIENT_WIDTH });

    textareaObserver()!.trigger();

    expect(textarea.parentElement!.style.getPropertyValue(SCROLLBAR_WIDTH_VAR)).toBe(`${TEXTAREA_OFFSET_WIDTH - TEXTAREA_CLIENT_WIDTH}px`);
  });

  it('should stop observing and remove the variable when the clear button is removed', async() => {
    const textarea = controlIn<HTMLTextAreaElement>('textarea');
    const observer = textareaObserver()!;
    observer.trigger();
    expect(textarea.parentElement!.style.getPropertyValue(SCROLLBAR_WIDTH_VAR)).not.toBe('');

    await clickClear('textarea');

    expect(clearButtonIn('textarea')).toBeNull();
    expect(observer.disconnect).toHaveBeenCalled();
    expect(textarea.parentElement!.style.getPropertyValue(SCROLLBAR_WIDTH_VAR)).toBe('');
  });
});
