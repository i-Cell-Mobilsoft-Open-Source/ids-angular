import { IDS_INPUT_DEFAULT_CONFIG } from './input-defaults';
import { IdsInputDirective } from './input.directive';
import { IdsInputType } from './types/input.type';

import { AbstractErrorStateMatcher, ErrorStateMatcher } from '../../common/error/error-state';
import { SuccessStateMatcher } from '../../common/success/success-state';
import { IdsLabelDirective } from '../../directives/label.directive';
import { IdsFormFieldComponent } from '../form-field/form-field.component';
import { IdsErrorDefinitionDirective } from '../message/error-message/error-definition.directive';
import { IdsErrorMessageComponent } from '../message/error-message/error-message.component';
import { IdsHintMessageComponent } from '../message/hint-message/hint-message.component';
import { IdsSuccessMessageComponent } from '../message/success-message/success-message.component';

import { Component, Injectable, Provider, signal, viewChild } from '@angular/core';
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
