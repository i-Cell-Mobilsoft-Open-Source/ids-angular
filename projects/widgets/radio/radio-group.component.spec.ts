import { IdsRadioGroupComponent } from './radio-group.component';
import { IdsRadioComponent } from './radio.component';
import { IdsRadioChangeEvent } from './types/radio-events.class';
import { IdsRadioVariant, IdsRadioVariantType } from './types/radio-variant.type';

import { Component, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';
import {
  IdsOrientation,
  IdsOrientationType,
  IdsPosition,
  IdsPositionType,
  IdsSize,
  IdsSizeType,
} from '@i-cell/ids-angular/core';
import { IdsErrorMessageComponent, IdsHintMessageComponent, IdsValidators } from '@i-cell/ids-angular/forms';
import { axe } from 'jest-axe';

const { computeAccessibleName } = jest.requireActual<{
  computeAccessibleName: (element: Element) => string,
}>('dom-accessibility-api');

interface Fruit {
  value: string;
  label: string;
  disabled?: boolean;
}

const defaultFruits: Fruit[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
];

function withDisabled(...indexes: number[]): Fruit[] {
  return defaultFruits.map((fruit, index) => ({ ...fruit, disabled: indexes.includes(index) }));
}

/** A radio group bound to a standalone form control, outside of any form. */
@Component({
  imports: [
    ReactiveFormsModule,
    IdsRadioGroupComponent,
    IdsRadioComponent,
    IdsHintMessageComponent,
    IdsErrorMessageComponent,
  ],
  template: `
    <span id="external-label">External label</span>
    <ids-radio-group
      name="fruit"
      [label]="label"
      [aria-label]="ariaLabel"
      [aria-labelledby]="ariaLabelledBy"
      [size]="size"
      [variant]="variant"
      [orientation]="orientation"
      [labelPosition]="labelPosition"
      [valueCompareFn]="valueCompareFn"
      [formControl]="control"
      (itemChanges)="change = $event"
    >
      <ids-hint-message>Pick a fruit</ids-hint-message>
      @for (fruit of fruits; track fruit.value) {
        <ids-radio [value]="fruit.value" [disabled]="fruit.disabled ?? false">{{ fruit.label }}</ids-radio>
      }
      <ids-error-message>Fruit is required</ids-error-message>
    </ids-radio-group>
  `,
})
class ControlHostComponent {
  public control = new FormControl<string | null>(null);
  public fruits: Fruit[] = [...defaultFruits];
  public label = 'Fruit';
  public ariaLabel = '';
  public ariaLabelledBy = '';
  public size: IdsSizeType = IdsSize.COMPACT;
  public variant: IdsRadioVariantType = IdsRadioVariant.SURFACE;
  public orientation: IdsOrientationType = IdsOrientation.VERTICAL;
  public labelPosition: IdsPositionType = IdsPosition.RIGHT;
  public valueCompareFn?: (o1: IdsRadioComponent, o2: IdsRadioComponent) => boolean;
  public change?: IdsRadioChangeEvent;
}

/** A radio group without any form directive, configured through its own inputs and host attributes. */
@Component({
  imports: [
    IdsRadioGroupComponent,
    IdsRadioComponent,
  ],
  template: `
    <ids-radio-group name="plain" label="Fruit" [required]="required" [disabled]="disabled"
      [attr.aria-label]="hostAriaLabel || null" [attr.aria-labelledby]="hostAriaLabelledBy || null">
      <ids-radio value="apple">Apple</ids-radio>
      <ids-radio value="banana">Banana</ids-radio>
    </ids-radio-group>
    <span id="external-label">External label</span>
  `,
})
class PlainHostComponent {
  public required = false;
  public disabled = false;
  public hostAriaLabel = '';
  public hostAriaLabelledBy = '';
}

/** A radio group inside a reactive form. */
@Component({
  imports: [
    ReactiveFormsModule,
    IdsRadioGroupComponent,
    IdsRadioComponent,
  ],
  template: `
    <form [formGroup]="form">
      <ids-radio-group name="fruit" label="Fruit" formControlName="fruit" [required]="required">
        <ids-radio value="apple">Apple</ids-radio>
        <ids-radio value="banana">Banana</ids-radio>
      </ids-radio-group>
    </form>
  `,
})
class FormHostComponent {
  public form = new FormGroup({ fruit: new FormControl<string | null>(null, Validators.required) });
  public required = false;
}

/** A required radio group inside a template-driven form. */
@Component({
  imports: [
    FormsModule,
    IdsRadioGroupComponent,
    IdsRadioComponent,
  ],
  template: `
    <form>
      <ids-radio-group name="fruit" label="Fruit" required ngModel>
        <ids-radio value="apple">Apple</ids-radio>
        <ids-radio value="banana">Banana</ids-radio>
      </ids-radio-group>
    </form>
  `,
})
class TemplateFormHostComponent {}

let fixture: ComponentFixture<unknown>;
let element: HTMLElement;

async function render(): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

/** Some inputs, like the ones validated in `ngOnInit`, can only be set before the first render. */
function createFixture<T extends object>(type: Type<T>, props: Partial<T> = {}): T {
  fixture = TestBed.createComponent(type);
  element = fixture.nativeElement as HTMLElement;
  return Object.assign(fixture.componentInstance as T, props);
}

async function createHost<T extends object>(type: Type<T>, props: Partial<T> = {}): Promise<T> {
  const host = createFixture(type, props);
  await render();
  return host;
}

async function set<T extends object>(host: T, props: Partial<T>): Promise<void> {
  Object.assign(host, props);
  await render();
}

function group(): IdsRadioGroupComponent {
  return fixture.debugElement.query(By.directive(IdsRadioGroupComponent)).componentInstance;
}

function groupElement(): HTMLElement {
  return element.querySelector<HTMLElement>('ids-radio-group')!;
}

function radios(): IdsRadioComponent[] {
  return fixture.debugElement.queryAll(By.directive(IdsRadioComponent)).map((debugElement) => debugElement.componentInstance);
}

function fieldset(): HTMLFieldSetElement {
  return element.querySelector('fieldset')!;
}

function nativeInputs(): HTMLInputElement[] {
  return Array.from(element.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
}

function selectedValues(): unknown[] {
  return radios().filter((radio) => radio.selected())
    .map((radio) => radio.value());
}

function requiredMarker(): HTMLElement | null {
  return element.querySelector('.ids-radio-group__required-marker');
}

/** The arrow keys only move the internal selection; the native radios update the checked state in the browser. */
function keyboardSelection(): unknown[] {
  return group()['_selectionModel']!.selected.map((radio) => radio.value());
}

function press(key: string, target: EventTarget): void {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
}

beforeEach(async() => {
  await TestBed.configureTestingModule({
    imports: [
      ControlHostComponent,
      PlainHostComponent,
      FormHostComponent,
      TemplateFormHostComponent,
    ],
  }).compileComponents();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('IdsRadioGroupComponent rendering', () => {
  it('should render a fieldset with the default configuration, the legend, the hint and the error message', async() => {
    await createHost(ControlHostComponent);

    expect(Array.from(groupElement().classList)).toEqual(expect.arrayContaining([
      'ids-radio-group',
      'ids-radio-group-compact',
      'ids-radio-group-vertical',
      'ids-radio-group-right',
      'ids-radio-group-surface',
    ]));
    expect(element.querySelector('legend')?.textContent?.trim()).toBe('Fruit');
    expect(fieldset().classList).toContain('ids-radio-group__fieldset--has-hint');
    expect(element.querySelector('.ids-radio-group__hint ids-hint-message')).not.toBeNull();
    expect(element.querySelector('.ids-radio-group__error-container ids-error-message')).not.toBeNull();
    expect(element.querySelectorAll('.ids-radio-group__list ids-radio').length).toBe(defaultFruits.length);
    expect(requiredMarker()).toBeNull();
  });

  it('should apply its size, variant, orientation and label position', async() => {
    await createHost(ControlHostComponent, {
      size: IdsSize.SPACIOUS,
      variant: IdsRadioVariant.DARK,
      orientation: IdsOrientation.HORIZONTAL,
      labelPosition: IdsPosition.TOP,
    });

    expect(Array.from(groupElement().classList)).toEqual(expect.arrayContaining([
      'ids-radio-group-spacious',
      'ids-radio-group-dark',
      'ids-radio-group-horizontal',
      'ids-radio-group-top',
    ]));
  });

  it('should render neither a legend without a label nor a hint container without a hint', async() => {
    await createHost(ControlHostComponent, { label: '' });
    expect(element.querySelector('legend')).toBeNull();

    await createHost(PlainHostComponent);
    expect(fieldset().classList).not.toContain('ids-radio-group__fieldset--has-hint');
    expect(element.querySelector('.ids-radio-group__hint')).toBeNull();
  });

  it('should pass its size, variant and disabled state to its messages', async() => {
    const host = await createHost(ControlHostComponent, { size: IdsSize.SPACIOUS, variant: IdsRadioVariant.LIGHT });
    host.control.disable();
    await render();

    const messages = Array.from(element.querySelectorAll('ids-hint-message, ids-error-message'));
    expect(messages.length).toBe(2);
    messages.forEach((message) => {
      expect(Array.from(message.classList)).toEqual(expect.arrayContaining([
        'ids-message-spacious',
        'ids-message-light',
        'ids-message-disabled',
      ]));
    });
  });
});

describe('IdsRadioGroupComponent invalid configuration', () => {
  it.each<[string, () => void, string | RegExp]>([
    [
      'a vertical orientation with a vertical label position',
      (): void => {
        createFixture(ControlHostComponent, { labelPosition: IdsPosition.TOP });
      },
      'ids-radio-group: invalid `orientation` + `labelPosition` combination.',
    ],
    [
      'less than two radios',
      (): void => {
        createFixture(ControlHostComponent, { fruits: defaultFruits.slice(0, 1) });
      },
      'ids-radio-group: invalid count of radio items. Minimum item count is 2.',
    ],
    [
      'the required input with formControlName',
      (): void => {
        createFixture(FormHostComponent, { required: true });
      },
      /`\[required\]` input cannot be used on `ids-radio-group` with `formControlName`/,
    ],
  ])('should throw for %s', (_name, create, error) => {
    create();

    expect(() => fixture.detectChanges()).toThrow(error);
  });
});

describe('IdsRadioGroupComponent form control integration', () => {
  let host: ControlHostComponent;

  beforeEach(async() => {
    host = await createHost(ControlHostComponent, { control: new FormControl<string | null>('banana') });
  });

  it('should select the radio of the initial and the written values', async() => {
    expect(selectedValues()).toEqual(['banana']);

    host.control.setValue('cherry');
    await render();
    expect(selectedValues()).toEqual(['cherry']);
    expect(nativeInputs()[2].checked).toBe(true);

    host.control.setValue('kiwi');
    await render();
    expect(selectedValues()).toEqual([]);
  });

  it('should update the control, emit the item change and mark the control touched on a radio change', async() => {
    nativeInputs()[0].dispatchEvent(new Event('change'));
    await render();

    expect(host.control.value).toBe('apple');
    expect(host.control.dirty).toBe(true);
    expect(host.control.touched).toBe(true);
    expect(host.change).toEqual(new IdsRadioChangeEvent(radios()[0], 'apple'));
    expect(selectedValues()).toEqual(['apple']);
  });

  it('should disable every radio with the control', async() => {
    host.control.disable();
    await render();

    expect(group().isDisabled()).toBe(true);
    expect(groupElement().classList).toContain('ids-radio-group-disabled');
    expect(nativeInputs().every((input) => input.disabled)).toBe(true);

    host.control.enable();
    await render();
    expect(nativeInputs().some((input) => input.disabled)).toBe(false);
  });

  it('should compare the selected radios with valueCompareFn', async() => {
    const valueCompareFn = jest.fn((o1: IdsRadioComponent, o2: IdsRadioComponent) => o1.value() === o2.value());
    await createHost(ControlHostComponent, { control: new FormControl<string | null>('banana'), valueCompareFn });

    expect(valueCompareFn).toHaveBeenCalledWith(radios()[1], radios()[1]);
  });
});

describe('IdsRadioGroupComponent without a form control', () => {
  let host: PlainHostComponent;

  beforeEach(async() => {
    host = await createHost(PlainHostComponent);
  });

  it('should be invalid while it is required and has no selection', async() => {
    expect(group().hasErrorState()).toBe(false);

    await set(host, { required: true });
    expect(group().hasErrorState()).toBe(true);
    expect(group().hasRequiredValidator()).toBe(true);
    expect(requiredMarker()).not.toBeNull();

    nativeInputs()[0].dispatchEvent(new Event('change'));
    await render();
    expect(group().hasErrorState()).toBe(false);
  });

  it('should be disabled with its disabled input', async() => {
    await set(host, { disabled: true });

    expect(group().isDisabled()).toBe(true);
    expect(nativeInputs().every((input) => input.disabled)).toBe(true);
  });

  it('should mark itself touched without a control', () => {
    const onTouched = jest.fn();
    group().registerOnTouched(onTouched);

    nativeInputs()[0].dispatchEvent(new Event('blur'));

    expect(onTouched).toHaveBeenCalled();
  });
});

describe('IdsRadioGroupComponent validation', () => {
  it.each<[string, ValidatorFn | null, boolean]>([
    [
      'Validators.required',
      Validators.required,
      true,
    ],
    [
      'IdsValidators.required',
      IdsValidators.required,
      true,
    ],
    [
      'no required validator',
      null,
      false,
    ],
  ])('should detect the required state with %s', async(_name, validator, required) => {
    const host = await createHost(ControlHostComponent);
    host.control.setValidators(validator);
    host.control.updateValueAndValidity();
    await render();

    expect(group().hasRequiredValidator()).toBe(required);
    expect(group().hasErrorState()).toBe(required);
    expect(requiredMarker() !== null).toBe(required);
  });

  it('should show the error state of a standalone control immediately', async() => {
    await createHost(ControlHostComponent, { control: new FormControl<string | null>(null, Validators.required) });

    expect(groupElement().classList).toContain('ids-radio-group-invalid');
  });

  it('should hide the error state in a form until the control is dirty or touched', async() => {
    const { form } = await createHost(FormHostComponent);
    expect(group().hasErrorState()).toBe(false);

    form.controls.fruit.markAsDirty();
    await render();
    expect(group().hasErrorState()).toBe(true);

    form.controls.fruit.markAsPristine();
    form.controls.fruit.markAsTouched();
    await render();
    expect(group().hasErrorState()).toBe(true);
  });

  it.each<[string, Type<object>]>([
    [
      'reactive',
      FormHostComponent,
    ],
    [
      'template-driven',
      TemplateFormHostComponent,
    ],
  ])('should mark the control touched and show the error state on submitting a %s form', async(_name, type) => {
    await createHost(type);
    expect(group().hasErrorState()).toBe(false);

    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await render();

    expect(group().controlDir()?.control?.touched).toBe(true);
    expect(groupElement().classList).toContain('ids-radio-group-invalid');
  });
});

describe('IdsRadioGroupComponent keyboard interaction', () => {
  it.each([
    { key: 'ArrowDown', from: 0, to: 1, fruits: defaultFruits },
    { key: 'ArrowRight', from: 2, to: 0, fruits: defaultFruits },
    { key: 'ArrowUp', from: 0, to: 2, fruits: defaultFruits },
    { key: 'ArrowLeft', from: 2, to: 0, fruits: withDisabled(1) },
  ])('should select the next enabled radio with "$key" from radio $from', async({ key, from, to, fruits }) => {
    await createHost(ControlHostComponent, { fruits });

    nativeInputs()[from].focus();
    press(key, nativeInputs()[from]);

    expect(keyboardSelection()).toEqual([defaultFruits[to].value]);
  });

  it('should start from the selected radio when the event does not come from a radio', async() => {
    await createHost(ControlHostComponent, { control: new FormControl<string | null>('banana') });

    press('ArrowDown', fieldset());

    expect(keyboardSelection()).toEqual(['cherry']);
  });

  it('should ignore other keys, keys without a focused or selected radio and keys before the radios are rendered', async() => {
    createFixture(ControlHostComponent);
    press('ArrowDown', groupElement());
    await render();

    press('Enter', nativeInputs()[0]);
    press('ArrowDown', groupElement());

    expect(keyboardSelection()).toEqual([]);
  });

  it('should ignore the keys while disabled', async() => {
    const host = await createHost(ControlHostComponent);
    host.control.disable();
    await render();

    press('ArrowDown', nativeInputs()[0]);

    expect(keyboardSelection()).toEqual([]);
  });
});

describe('IdsRadioGroupComponent accessibility', () => {
  it('should name the fieldset by its legend, without the required marker and the hint', async() => {
    const host = await createHost(ControlHostComponent);
    host.control.setValidators(Validators.required);
    host.control.updateValueAndValidity();
    await render();

    expect(fieldset().firstElementChild?.tagName).toBe('LEGEND');
    expect(requiredMarker()?.getAttribute('aria-hidden')).toBe('true');
    expect(computeAccessibleName(fieldset())).toBe('Fruit');
    expect(element.querySelector('[role="radiogroup"]')).toBeNull();
    expect(nativeInputs().map((input) => computeAccessibleName(input))).toEqual([
      'Apple',
      'Banana',
      'Cherry',
    ]);
  });

  it('should forward the aria-label and aria-labelledby inputs to the fieldset', async() => {
    const host = await createHost(ControlHostComponent, { label: '' });
    expect(computeAccessibleName(fieldset())).toBe('');
    expect(fieldset().hasAttribute('aria-labelledby')).toBe(false);

    await set(host, { ariaLabel: 'Alternate name' });
    expect(computeAccessibleName(fieldset())).toBe('Alternate name');

    await set(host, { ariaLabelledBy: 'external-label' });
    expect(computeAccessibleName(fieldset())).toBe('External label');
    expect(groupElement().hasAttribute('aria-label')).toBe(false);
  });

  it('should forward changing aria attributes of the host to the fieldset and remove stale ones', async() => {
    const host = await createHost(PlainHostComponent, { hostAriaLabel: 'Attribute name' });
    expect(computeAccessibleName(fieldset())).toBe('Attribute name');

    await set(host, { hostAriaLabelledBy: 'external-label' });
    expect(computeAccessibleName(fieldset())).toBe('External label');

    await set(host, { hostAriaLabel: '', hostAriaLabelledBy: '' });
    expect(fieldset().hasAttribute('aria-label')).toBe(false);
    expect(fieldset().hasAttribute('aria-labelledby')).toBe(false);
  });

  it('should not forward the aria attributes of the host without MutationObserver', async() => {
    const mutationObserver = globalThis.MutationObserver;
    Reflect.deleteProperty(globalThis, 'MutationObserver');
    try {
      await createHost(PlainHostComponent, { hostAriaLabel: 'Attribute name' });
    } finally {
      globalThis.MutationObserver = mutationObserver;
    }

    expect(fieldset().hasAttribute('aria-label')).toBe(false);
    expect(computeAccessibleName(fieldset())).toBe('Fruit');
  });

  it('should disable the native radios instead of the fieldset', async() => {
    const host = await createHost(ControlHostComponent);
    host.control.disable();
    await render();

    expect(nativeInputs().every((input) => input.disabled)).toBe(true);
    expect(fieldset().disabled).toBe(false);
  });

  it.each<[string, () => Promise<unknown>]>([
    [
      'by default',
      (): Promise<unknown> => createHost(ControlHostComponent),
    ],
    [
      'with an aria-label instead of a legend',
      (): Promise<unknown> => createHost(ControlHostComponent, { label: '', ariaLabel: 'Fruit' }),
    ],
    [
      'when invalid',
      (): Promise<unknown> => createHost(ControlHostComponent, { control: new FormControl<string | null>(null, Validators.required) }),
    ],
    [
      'when disabled',
      (): Promise<unknown> => createHost(PlainHostComponent, { disabled: true }),
    ],
    [
      'when invalid in a form',
      async(): Promise<void> => {
        const host = await createHost(FormHostComponent);
        host.form.markAllAsTouched();
        await render();
      },
    ],
  ])('should have no axe violations %s', async(_name, setup) => {
    await setup();

    expect(await axe(element)).toHaveNoViolations();
  });
});
