import { IdsCalendarComponent } from './calendar/calendar.component';
import { IDS_DATEPICKER_DEFAULT_CONFIG, IDS_DATEPICKER_DEFAULT_CONFIG_FACTORY } from './datepicker-defaults';
import { IdsDatepickerIntl } from './datepicker-intl';
import { IdsDatepickerDirective } from './datepicker.directive';
import { IDS_DATE_PARSER } from './tokens/date-parser';
import { IdsDatepickerViewType } from './types/datepicker-view';

import { Component, SimpleChange, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { IdsSizeType } from '@i-cell/ids-angular/core';
import { IdsErrorDefinitionDirective, IdsErrorMessageComponent, IdsFormFieldComponent, IdsInputDirective, IdsLabelDirective } from '@i-cell/ids-angular/forms';
import { axe } from 'jest-axe';

const defaults = IDS_DATEPICKER_DEFAULT_CONFIG_FACTORY();

/** Creates a local date at midnight from an ISO date (`yyyy-mm-dd`) */
function date(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00`);
}

const initialDate = date('2026-10-15');
const fractionalYearsPerPage = 1.5;
const smallYearsPerPage = 12;

@Component({
  imports: [
    ReactiveFormsModule,
    IdsFormFieldComponent,
    IdsLabelDirective,
    IdsInputDirective,
    IdsDatepickerDirective,
    IdsErrorMessageComponent,
    IdsErrorDefinitionDirective,
  ],
  template: `
    <ids-form-field [size]="size">
      <ids-label>Date</ids-label>
      <input
        idsInput
        idsDatepicker
        [formControl]="control"
        [readonly]="readonly"
        [opened]="opened"
        [minDate]="minDate"
        [maxDate]="maxDate"
        [view]="view"
        [yearsPerPage]="yearsPerPage"
        [allowAdjacentMonthSelection]="allowAdjacentMonthSelection"
        (monthSelected)="monthSelected($event)"
        (yearSelected)="yearSelected($event)"
      />
      <ids-error-message>
        <ids-error-def code="idsDateFormat">Invalid date</ids-error-def>
        <ids-error-def code="idsDateMin">Date is too early</ids-error-def>
        <ids-error-def code="idsDateMax">Date is too late</ids-error-def>
      </ids-error-message>
    </ids-form-field>
  `,
})
class TestHostComponent {
  public picker = viewChild.required(IdsDatepickerDirective);
  public control = new FormControl<unknown>(initialDate);
  public size: IdsSizeType = 'compact';
  public readonly = false;
  public opened = false;
  public minDate: unknown = null;
  public maxDate: unknown = null;
  public view: IdsDatepickerViewType = defaults.view;
  public yearsPerPage = defaults.yearsPerPage;
  public allowAdjacentMonthSelection = defaults.allowAdjacentMonthSelection;
  public monthSelected = jest.fn();
  public yearSelected = jest.fn();
}

/** A field that leaves every datepicker input on its (configurable) default */
@Component({
  imports: [
    ReactiveFormsModule,
    IdsFormFieldComponent,
    IdsInputDirective,
    IdsDatepickerDirective,
  ],
  template: `
    <ids-form-field>
      <input idsInput idsDatepicker aria-label="Date" [formControl]="control" />
    </ids-form-field>
  `,
})
class PlainHostComponent {
  public picker = viewChild.required(IdsDatepickerDirective);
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

async function open(): Promise<void> {
  host.picker().open();
  await render();
}

function input(): HTMLInputElement {
  return element.querySelector<HTMLInputElement>('input')!;
}

function calendar(): HTMLElement | null {
  return document.querySelector<HTMLElement>('ids-calendar');
}

function calendarInstance(): IdsCalendarComponent {
  return fixture.debugElement.query(By.directive(IdsCalendarComponent)).componentInstance as IdsCalendarComponent;
}

function calendarButton(label: string): HTMLButtonElement {
  return calendar()!.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
}

function calendarButtonByText(text: string): HTMLButtonElement {
  return Array.from(calendar()!.querySelectorAll<HTMLButtonElement>('[role="gridcell"] button'))
    .find((button) => button.textContent!.trim() === text)!;
}

async function click(button: HTMLElement): Promise<void> {
  button.click();
  await render();
}

async function typeText(text: string): Promise<void> {
  input().value = text;
  input().dispatchEvent(new Event('input'));
  await render();
}

async function blur(): Promise<void> {
  input().dispatchEvent(new Event('blur'));
  await render();
}

function keydown(target: HTMLElement, code: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: code, code, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

function errorText(): string {
  return element.querySelector('ids-error-message')?.textContent?.trim() ?? '';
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
      PlainHostComponent,
    ],
  }).compileComponents();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('IdsDatepickerDirective rendering and defaults', () => {
  beforeEach(() => createHost());

  it('should display the formatted value and expose the clear button label', async() => {
    expect(input().value).toBe('2026-10-15');
    expect(host.picker().value).toEqual(initialDate);
    expect(host.picker().hasInputValue()).toBe(true);
    expect(host.picker().clearButtonLabel).toBe('Clear');
    expect(host.picker().opened()).toBe(false);

    host.control.setValue(null);
    await render();

    expect(input().value).toBe('');
    expect(host.picker().hasInputValue()).toBe(false);
  });

  it.each([
    0,
    -1,
    fractionalYearsPerPage,
  ])('should reject %p as yearsPerPage', async(yearsPerPage) => {
    await expect(set({ yearsPerPage })).rejects.toThrow(RangeError);
  });
});

describe('IdsDatepickerDirective global configuration', () => {
  beforeEach(() => {
    TestBed.overrideProvider(IDS_DATEPICKER_DEFAULT_CONFIG, { useValue: { allowAdjacentMonthSelection: false, view: 'month' } });
  });

  it('should use the global defaults when the field omits the inputs', async() => {
    const plainFixture = TestBed.createComponent(PlainHostComponent);
    plainFixture.detectChanges();
    await plainFixture.whenStable();

    const picker = plainFixture.componentInstance.picker();
    expect(picker.allowAdjacentMonthSelection()).toBe(false);
    expect(picker.view()).toBe('month');
    expect(picker.yearsPerPage()).toBe(defaults.yearsPerPage);
  });

  it('should let the field override the global defaults', async() => {
    await createHost({ allowAdjacentMonthSelection: true });
    await open();

    await click(calendarButton('1 November 2026'));

    expect(host.control.value).toEqual(date('2026-11-01'));
  });
});

describe('IdsDatepickerDirective opening and closing', () => {
  beforeEach(() => createHost());

  it('should open the calendar with the current settings and close it', async() => {
    await set({ size: 'comfortable', minDate: '2026-10-01', maxDate: '2026-10-31' });
    await open();

    expect(host.picker().opened()).toBe(true);
    expect(document.querySelector('.ids-datepicker-panel ids-calendar')).not.toBeNull();
    expect(calendarInstance().value()).toEqual(initialDate);
    expect(calendarInstance().size()).toBe('comfortable');
    expect(calendarInstance().min()).toEqual(date('2026-10-01'));
    expect(calendarInstance().max()).toEqual(date('2026-10-31'));
    expect(calendarInstance().appearance()).toBe(defaults.appearance);

    host.picker().open();
    host.picker().close();
    host.picker().close();
    await render();

    expect(host.picker().opened()).toBe(false);
    expect(calendar()).toBeNull();
    expect(document.activeElement).toBe(input());
  });

  it('should open and close with the opened input', async() => {
    await set({ opened: true });
    expect(calendar()).not.toBeNull();

    await set({ opened: false });
    expect(calendar()).toBeNull();
  });

  it('should dispose the open calendar without moving the focus when destroyed', async() => {
    await open();
    const focus = jest.spyOn(input(), 'focus');

    fixture.destroy();
    await fixture.whenStable();

    expect(calendar()).toBeNull();
    expect(focus).not.toHaveBeenCalled();
  });

  it('should open before the form control is connected', async() => {
    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
    host.picker().open();

    expect(calendarInstance().value()).toBeNull();
    await render();
  });

  it.each([
    { name: 'Alt+ArrowDown', code: 'ArrowDown', init: { altKey: true }, opens: true },
    { name: 'ArrowDown', code: 'ArrowDown', init: {}, opens: false },
    { name: 'Alt+ArrowUp', code: 'ArrowUp', init: { altKey: true }, opens: false },
    { name: 'Ctrl+Alt+ArrowDown', code: 'ArrowDown', init: { altKey: true, ctrlKey: true }, opens: false },
    { name: 'Shift+Alt+ArrowDown', code: 'ArrowDown', init: { altKey: true, shiftKey: true }, opens: false },
    { name: 'Meta+Alt+ArrowDown', code: 'ArrowDown', init: { altKey: true, metaKey: true }, opens: false },
  ])('should open with $name: $opens', async({ code, init, opens }) => {
    keydown(input(), code, init);
    await render();

    expect(host.picker().opened()).toBe(opens);
  });

  it.each<[string, () => Promise<void>]>([
    [
      'readonly',
      (): Promise<void> => set({ readonly: true }),
    ],
    [
      'disabled',
      (): Promise<void> => {
        host.control.disable(); return render();
      },
    ],
  ])('should not open when %s', async(_name, apply) => {
    await apply();
    await open();

    expect(host.picker().opened()).toBe(false);
    expect(calendar()).toBeNull();
  });

  it.each<[string, () => void]>([
    [
      'Escape',
      (): void => {
        keydown(calendar()!, 'Escape');
      },
    ],
    [
      'a backdrop click',
      (): void => document.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click(),
    ],
  ])('should close on %s and return the focus to the input', async(_name, closeAction) => {
    await open();
    closeAction();
    await render();

    expect(host.picker().opened()).toBe(false);
    expect(calendar()).toBeNull();
    expect(document.activeElement).toBe(input());
  });

  it('should prevent the default action of the calendar navigation keys only', async() => {
    await open();
    const focusedDay = calendar()!.querySelector<HTMLElement>('button[tabindex="0"]')!;

    expect(keydown(focusedDay, 'PageDown').defaultPrevented).toBe(true);
    expect(keydown(focusedDay, 'KeyA').defaultPrevented).toBe(false);
  });

});

describe('IdsDatepickerDirective input changes while open', () => {
  beforeEach(() => createHost());

  it('should pass input changes to the open calendar', async() => {
    await open();
    await set({
      minDate: '2026-01-01',
      maxDate: date('2027-12-31'),
      allowAdjacentMonthSelection: false,
      view: 'year',
      yearsPerPage: smallYearsPerPage,
      size: 'comfortable',
    });

    expect(calendarInstance().min()).toEqual(date('2026-01-01'));
    expect(calendarInstance().max()).toEqual(date('2027-12-31'));
    expect(calendarInstance().allowAdjacentMonthSelection()).toBe(false);
    expect(calendarInstance().view()).toBe('year');
    expect(calendarInstance().yearsPerPage()).toBe(smallYearsPerPage);
    expect(calendarInstance().size()).toBe('comfortable');
    expect(calendar()!.querySelectorAll('[role="gridcell"]').length).toBe(smallYearsPerPage);
  });
});

describe('IdsDatepickerDirective selection', () => {
  beforeEach(() => createHost());

  it.each([
    { initial: '2026-10-15', label: '20 October 2026', result: '2026-10-20' },
    { initial: '2026-10-15', label: '30 September 2026', result: '2026-09-30' },
    { initial: '2026-12-15', label: '1 January 2027', result: '2027-01-01' },
  ])('should select $label from the month of $initial and close', async({ initial, label, result }) => {
    host.control.setValue(date(initial));
    await open();
    await click(calendarButton(label));

    expect(host.control.value).toEqual(date(result));
    expect(host.control.valid).toBe(true);
    expect(input().value).toBe(result);
    expect(host.picker().opened()).toBe(false);
  });

  it('should not select adjacent days when adjacent month selection is disabled', async() => {
    await set({ allowAdjacentMonthSelection: false });
    await open();

    expect(calendarButton('30 September 2026').disabled).toBe(true);
    expect(calendarButton('31 October 2026').disabled).toBe(false);
  });

  it('should emit the selected year and month on the way to the selected day', async() => {
    await set({ view: 'year' });
    await open();

    await click(calendarButtonByText('2027'));
    expect(host.yearSelected).toHaveBeenCalledWith(date('2027-01-01'));

    await click(calendarButton('March 2027'));
    expect(host.monthSelected).toHaveBeenCalledWith(date('2027-03-01'));

    await click(calendarButton('15 March 2027'));
    expect(host.control.value).toEqual(date('2027-03-15'));
  });
});

describe('IdsDatepickerDirective typing and validation', () => {
  beforeEach(() => createHost());

  it.each([
    { text: '2026-10-20', value: date('2026-10-20'), error: null },
    { text: '20261020', value: date('2026-10-20'), error: null },
    { text: '2026-02-31', value: null, error: 'idsDateFormat' },
    { text: 'abc', value: null, error: 'idsDateFormat' },
    { text: '', value: null, error: null },
  ])('should parse "$text"', async({ text, value, error }) => {
    await typeText(text);

    expect(host.control.value).toEqual(value);
    expect(host.control.errors).toEqual(error ? { [error]: true } : null);
    expect(host.picker().hasInputValue()).toBe(text.length > 0);
  });

  it('should not report an unchanged date, but format it and mark the control touched on blur', async() => {
    const valueChanges = jest.fn();
    host.control.valueChanges.subscribe(valueChanges);

    await typeText('20261015');
    expect(valueChanges).not.toHaveBeenCalled();

    await blur();
    expect(input().value).toBe('2026-10-15');
    expect(host.control.touched).toBe(true);

    await typeText('abc');
    await blur();
    expect(input().value).toBe('abc');
  });

  it('should validate against the date limits and revalidate when they change', async() => {
    await set({ minDate: '2026-10-20' });
    expect(host.control.errors).toEqual({ idsDateMin: { min: date('2026-10-20'), current: initialDate } });

    await set({ minDate: null, maxDate: '2026-10-01' });
    expect(host.control.errors).toEqual({ idsDateMax: { max: date('2026-10-01'), current: initialDate } });

    await set({ maxDate: '2026-10-31' });
    expect(host.control.valid).toBe(true);
  });

  it('should report a written invalid date as a format error and clear the input', async() => {
    host.control.setValue(new Date(Number.NaN));
    await render();

    expect(input().value).toBe('');
    expect(host.control.hasError('idsDateFormat')).toBe(true);
  });
});

describe('IdsDatepickerDirective clear', () => {
  beforeEach(() => createHost());

  it('should not fail before the form control registers its callbacks', () => {
    const newFixture = TestBed.createComponent(TestHostComponent);
    const picker = newFixture.debugElement.query(By.directive(IdsDatepickerDirective)).injector.get(IdsDatepickerDirective);

    expect(() => {
      picker.ngOnChanges({ minDate: new SimpleChange(null, initialDate, false) });
      picker.clear();
    }).not.toThrow();
  });

  it('should clear the value and the format error of the field and the open calendar', async() => {
    await typeText('abc');
    await open();

    host.picker().clear();
    await render();

    expect(input().value).toBe('');
    expect(host.control.value).toBeNull();
    expect(host.control.valid).toBe(true);
    expect(host.control.touched).toBe(true);
    expect(calendarInstance().value()).toBeNull();
  });

  it.each<[string, () => Promise<void>]>([
    [
      'readonly',
      (): Promise<void> => set({ readonly: true }),
    ],
    [
      'disabled',
      (): Promise<void> => {
        host.control.disable(); return render();
      },
    ],
  ])('should not clear when %s', async(_name, apply) => {
    await apply();

    host.picker().clear();
    await render();

    expect(host.control.value).toEqual(initialDate);
    expect(input().value).toBe('2026-10-15');
  });
});

describe('IdsDatepickerDirective parser and intl', () => {
  it.each([
    { text: '2026-10-20', utc: false, result: date('2026-10-20') },
    { text: '2026-10-20', utc: true, result: new Date('2026-10-20T00:00:00Z') },
    { text: '20260231', utc: true, result: new Date(Number.NaN) },
    { text: '2026-10-20T12:00:00Z', utc: true, result: new Date('2026-10-20T12:00:00Z') },
    { text: '', utc: false, result: null },
  ])('should parse "$text" (utc: $utc)', ({ text, utc, result }) => {
    // compared by timestamp, because two invalid dates are never equal
    expect(TestBed.inject(IDS_DATE_PARSER)(text, utc)?.getTime()).toEqual(result?.getTime());
  });

  it('should not format invalid dates', () => {
    const intl = TestBed.inject(IdsDatepickerIntl);

    expect(intl.getDayAriaLabel(new Date(Number.NaN))).toBeNull();
    expect(intl.getDayAriaLabel(initialDate)).toBe('15 October 2026');
  });
});

describe('IdsDatepickerDirective accessibility', () => {
  beforeEach(() => createHost());

  it('should label the input and show the error message', async() => {
    const label = element.querySelector('label')!;
    expect(label.getAttribute('for')).toBe(input().id);
    expect(label.textContent).toContain('Date');

    await typeText('abc');
    await blur();

    expect(errorText()).toBe('Invalid date');
  });

  it('should open a named modal dialog, focus the selected day and give the focus back on close', async() => {
    await open();

    expect(calendar()!.getAttribute('role')).toBe('dialog');
    expect(calendar()!.getAttribute('aria-modal')).toBe('true');
    expect(calendar()!.getAttribute('aria-label')).toBe('Choose date');
    expect(document.activeElement).toBe(calendarButton('15 October 2026'));

    keydown(calendar()!, 'Escape');
    await render();

    expect(document.activeElement).toBe(input());
  });

  it.each<[string, () => Promise<void>]>([
    [
      'by default',
      (): Promise<void> => render(),
    ],
    [
      'with an invalid value',
      async(): Promise<void> => {
        await typeText('abc'); await blur();
      },
    ],
    [
      'when disabled',
      (): Promise<void> => {
        host.control.disable(); return render();
      },
    ],
    [
      'with the open day view',
      open,
    ],
    [
      'with the open month view',
      async(): Promise<void> => {
        await set({ view: 'month' }); await open();
      },
    ],
    [
      'with the open year view and date limits',
      async(): Promise<void> => {
        await set({ view: 'year', minDate: '2020-01-01', maxDate: '2030-12-31' }); await open();
      },
    ],
  ])('should have no axe violations %s', async(_name, setup) => {
    await setup();

    await expectNoAxeViolations();
  });
});
