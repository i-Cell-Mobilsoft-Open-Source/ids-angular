import { IdsDatepickerTriggerComponent } from './datepicker-trigger.component';

import { IdsDatepickerIntl } from '../datepicker-intl';
import { IdsDatepickerDirective } from '../datepicker.directive';

import { Component, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { IdsSizeType } from '@i-cell/ids-angular/core';
import { IdsFormFieldComponent, IdsInputDirective, IdsSuffixDirective } from '@i-cell/ids-angular/forms';
import { IdsIconComponent } from '@i-cell/ids-angular/icon';
import { axe } from 'jest-axe';

const initialDate = new Date('2026-10-15T00:00:00');

@Component({
  imports: [
    ReactiveFormsModule,
    IdsFormFieldComponent,
    IdsInputDirective,
    IdsSuffixDirective,
    IdsDatepickerDirective,
    IdsDatepickerTriggerComponent,
  ],
  template: `
    <ids-form-field>
      <input
        #datepicker="idsDatepicker"
        idsInput
        idsDatepicker
        aria-label="Date"
        [formControl]="control"
        [clearable]="clearable"
        [ariaLabelClear]="ariaLabelClear"
        [readonly]="readonly"
      />
      <ids-datepicker-trigger idsSuffix [for]="datepicker" [aria-label]="ariaLabel" [size]="size" />
    </ids-form-field>
  `,
})
class TestHostComponent {
  public picker = viewChild.required(IdsDatepickerDirective);
  public control = new FormControl<Date | null>(initialDate);
  public clearable = true;
  public ariaLabelClear = '';
  public readonly = false;
  public ariaLabel: string | null = null;
  public size: IdsSizeType = 'dense';
}

/** A trigger with its own icon: the projected content replaces the default icon */
@Component({
  imports: [
    ReactiveFormsModule,
    IdsFormFieldComponent,
    IdsInputDirective,
    IdsSuffixDirective,
    IdsIconComponent,
    IdsDatepickerDirective,
    IdsDatepickerTriggerComponent,
  ],
  template: `
    <ids-form-field>
      <input #datepicker="idsDatepicker" idsInput idsDatepicker aria-label="Date" [formControl]="control" />
      <ids-datepicker-trigger idsSuffix aria-label="Pick a date" [for]="datepicker">
        <ids-icon slot="icon" aria-hidden="true" fontIcon="calendar-custom" />
      </ids-datepicker-trigger>
    </ids-form-field>
  `,
})
class CustomIconHostComponent {
  public control = new FormControl<Date | null>(initialDate);
}

let fixture: ComponentFixture<TestHostComponent>;
let host: TestHostComponent;
let element: HTMLElement;

async function render(): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

async function set(props: Partial<TestHostComponent>): Promise<void> {
  Object.assign(host, props);
  await render();
}

async function createHost(props: Partial<TestHostComponent> = {}): Promise<void> {
  fixture = TestBed.createComponent(TestHostComponent);
  host = fixture.componentInstance;
  element = fixture.nativeElement as HTMLElement;
  await set(props);
}

function input(): HTMLInputElement {
  return element.querySelector<HTMLInputElement>('input')!;
}

function triggerButton(): HTMLButtonElement {
  return element.querySelector<HTMLButtonElement>('ids-datepicker-trigger button')!;
}

function clearButton(): HTMLButtonElement | null {
  return element.querySelector<HTMLButtonElement>('ids-clear-value button');
}

function calendar(): HTMLElement | null {
  return document.querySelector<HTMLElement>('ids-calendar');
}

async function click(target: HTMLElement): Promise<void> {
  target.click();
  await render();
}

async function typeText(text: string): Promise<void> {
  input().value = text;
  input().dispatchEvent(new Event('input'));
  await render();
}

async function disable(): Promise<void> {
  host.control.disable();
  await render();
}

/**
 * Known accessibility defects of the current implementation, disabled until they are fixed:
 * `region` is disabled because the whole document (including the overlay container) is audited without landmarks.
 */
const disabledAxeRules = ['region'];

async function expectNoAxeViolations(): Promise<void> {
  const rules = Object.fromEntries(disabledAxeRules.map((rule) => [
    rule,
    { enabled: false },
  ]));
  expect(await axe(document.body, { rules })).toHaveNoViolations();
}

beforeEach(async() => {
  await TestBed.configureTestingModule({
    imports: [
      TestHostComponent,
      CustomIconHostComponent,
    ],
  }).compileComponents();

  await createHost();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('IdsDatepickerTriggerComponent rendering', () => {
  it('should render a labelled icon button with the default calendar icon', () => {
    expect(triggerButton().getAttribute('aria-label')).toBe('Open calendar');
    expect(triggerButton().classList).toContain('ids-icon-button-dense');
    expect(triggerButton().querySelector('ids-icon')!.getAttribute('fontIcon')).toBe('calendar-month-outline');
  });

  it('should use the configured label and size', async() => {
    await set({ ariaLabel: 'Pick a date', size: 'comfortable' });

    expect(triggerButton().getAttribute('aria-label')).toBe('Pick a date');
    expect(triggerButton().classList).toContain('ids-icon-button-comfortable');
  });

  it('should replace the default icon with the projected one', async() => {
    const customFixture = TestBed.createComponent(CustomIconHostComponent);
    customFixture.detectChanges();
    await customFixture.whenStable();
    const icons = (customFixture.nativeElement as HTMLElement).querySelectorAll('ids-datepicker-trigger button ids-icon');

    expect(icons.length).toBe(1);
    expect(icons[0].getAttribute('fontIcon')).toBe('calendar-custom');
  });

  it('should place the calendar button in the suffix and the clear button in the infix after the input', () => {
    const infix = element.querySelector('.ids-form-field__infix')!;
    const suffix = element.querySelector('.ids-form-field__suffix')!;

    expect(input().nextElementSibling?.matches('ids-clear-value')).toBe(true);
    expect(infix.querySelector('ids-clear-value')).not.toBeNull();
    expect(suffix.querySelector('ids-clear-value')).toBeNull();
    expect(suffix.querySelector('ids-datepicker-trigger button')).not.toBeNull();
  });
});

describe('IdsDatepickerTriggerComponent opening', () => {
  it('should open the calendar on click', async() => {
    await click(triggerButton());

    expect(host.picker().opened()).toBe(true);
    expect(calendar()).not.toBeNull();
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
  ])('should disable the button and not open the calendar when %s', async(_name, apply) => {
    await apply();

    await click(triggerButton());
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', code: 'ArrowDown', altKey: true }));
    await render();

    expect(triggerButton().disabled).toBe(true);
    expect(host.picker().opened()).toBe(false);
    expect(calendar()).toBeNull();
  });
});

describe('IdsDatepickerTriggerComponent clear button', () => {
  it.each<[string, () => Promise<void>]>([
    [
      'clearable is off',
      (): Promise<void> => set({ clearable: false }),
    ],
    [
      'the field is empty',
      (): Promise<void> => {
        host.control.setValue(null); return render();
      },
    ],
    [
      'the field is readonly',
      (): Promise<void> => set({ readonly: true }),
    ],
  ])('should be hidden when %s', async(_name, apply) => {
    await apply();

    expect(clearButton()).toBeNull();
  });

  it('should be shown for unparsable text and disabled with the datepicker', async() => {
    host.control.setValue(null);
    await typeText('abc');
    expect(clearButton()).not.toBeNull();

    await disable();
    expect(clearButton()!.disabled).toBe(true);
  });

  it('should clear the value, update the control and keep the focus without opening the calendar', async() => {
    const markAsTouched = jest.spyOn(host.control, 'markAsTouched');

    await click(clearButton()!);

    expect(input().value).toBe('');
    expect(host.control.value).toBeNull();
    expect(host.control.valid).toBe(true);
    expect(markAsTouched).toHaveBeenCalled();
    expect(document.activeElement).toBe(input());
    expect(host.picker().opened()).toBe(false);
    expect(calendar()).toBeNull();
  });

  it('should clear an invalid typed value and its format error', async() => {
    await typeText('abc');
    expect(host.control.hasError('idsDateFormat')).toBe(true);

    await click(clearButton()!);

    expect(input().value).toBe('');
    expect(host.control.hasError('idsDateFormat')).toBe(false);
    expect(clearButton()).toBeNull();
  });

  it.each([
    {
      key: 'Enter',
      code: 'Enter',
    },
    {
      key: ' ',
      code: 'Space',
    },
  ])('should clear with $code', async({ key, code }) => {
    clearButton()!.dispatchEvent(new KeyboardEvent('keydown', { key, code }));
    await render();

    expect(host.control.value).toBeNull();
  });
});

describe('IdsDatepickerTriggerComponent accessibility', () => {
  it('should announce that the button opens a dialog and reflect its state in aria-expanded', async() => {
    expect(triggerButton().getAttribute('aria-haspopup')).toBe('dialog');
    expect(triggerButton().getAttribute('aria-expanded')).toBe('false');

    await click(triggerButton());

    expect(triggerButton().getAttribute('aria-expanded')).toBe('true');
  });

  it.each<[string, () => void]>([
    [
      'programmatically',
      (): void => host.picker().close(),
    ],
    [
      'after a selection',
      (): void => calendar()!.querySelector<HTMLButtonElement>('button[aria-label="20 October 2026"]')!.click(),
    ],
    [
      'with Escape',
      (): void => {
        calendar()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
      },
    ],
  ])('should reset aria-expanded when the calendar is closed %s', async(_name, closeAction) => {
    await click(triggerButton());

    closeAction();
    await render();

    expect(host.picker().opened()).toBe(false);
    expect(triggerButton().getAttribute('aria-expanded')).toBe('false');
  });

  it('should open a single modal dialog, named by the intl label', async() => {
    await click(triggerButton());
    const intl = TestBed.inject(IdsDatepickerIntl);

    expect(document.querySelectorAll('[role="dialog"]').length).toBe(1);
    expect(calendar()!.getAttribute('aria-modal')).toBe('true');
    expect(calendar()!.getAttribute('aria-label')).toBe('Choose date');

    intl.calendarLabel = 'Pick a date';
    intl.changes.next();
    await render();

    expect(calendar()!.getAttribute('aria-label')).toBe('Pick a date');
  });

  it.each([
    {
      ariaLabelClear: '',
      label: 'Clear',
    },
    {
      ariaLabelClear: 'Remove date',
      label: 'Remove date',
    },
  ])('should label the clear button "$label"', async({ ariaLabelClear, label }) => {
    await set({ ariaLabelClear });

    expect(clearButton()!.getAttribute('aria-label')).toBe(label);
  });

  it.each<[string, () => Promise<void>]>([
    [
      'by default',
      (): Promise<void> => render(),
    ],
    [
      'with an open calendar',
      (): Promise<void> => click(triggerButton()),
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
      'with a custom label',
      (): Promise<void> => set({ ariaLabel: 'Pick a date' }),
    ],
  ])('should have no axe violations %s', async(_name, setup) => {
    await setup();

    await expectNoAxeViolations();
  });
});
