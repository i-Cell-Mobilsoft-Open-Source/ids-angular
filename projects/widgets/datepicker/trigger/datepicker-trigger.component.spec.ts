import { IdsDatepickerTriggerComponent } from './datepicker-trigger.component';

import { IdsDatepickerIntl } from '../datepicker-intl';
import { IdsDatepickerDirective } from '../datepicker.directive';

import { OverlayContainer } from '@angular/cdk/overlay';
import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { IdsFormFieldComponent, IdsInputDirective, IdsSuffixDirective } from '@i-cell/ids-angular/forms';
import { axe } from 'jest-axe';

@Component({
  imports: [
    IdsDatepickerDirective,
    IdsDatepickerTriggerComponent,
    IdsFormFieldComponent,
    IdsInputDirective,
    IdsSuffixDirective,
    ReactiveFormsModule,
  ],
  template: `
    <ids-form-field>
      <input #datepicker="idsDatepicker" idsInput idsDatepicker aria-label="Date" [formControl]="control"
        [clearable]="clearable()" [ariaLabelClear]="ariaLabelClear()" [readonly]="readonly()" />
      <ids-datepicker-trigger idsSuffix [for]="datepicker" />
    </ids-form-field>
  `,
})
class TestHostComponent {
  public picker = viewChild.required(IdsDatepickerDirective);
  public control = new FormControl<Date | null>(new Date('2026-10-15T00:00:00'));
  public clearable = signal(true);
  public ariaLabelClear = signal('');
  public readonly = signal(false);
}

let fixture: ComponentFixture<TestHostComponent>;
let host: TestHostComponent;
let input: HTMLInputElement;
let overlay: HTMLElement;

const triggerButton = (): HTMLButtonElement => fixture.nativeElement.querySelector('ids-datepicker-trigger button');
const clearButton = (): HTMLButtonElement | null => fixture.nativeElement.querySelector('ids-clear-value button');

function detect(): void {
  fixture.detectChanges();
}

async function render(): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
}

function typeText(text: string): void {
  input.value = text;
  input.dispatchEvent(new Event('input'));
  detect();
}

async function setup(): Promise<void> {
  await TestBed.configureTestingModule({ imports: [TestHostComponent] }).compileComponents();

  fixture = TestBed.createComponent(TestHostComponent);
  host = fixture.componentInstance;
  overlay = TestBed.inject(OverlayContainer).getContainerElement();
  await render();
  input = fixture.nativeElement.querySelector('input');
}

describe('IdsDatepickerTriggerComponent accessibility', () => {
  beforeEach(setup);

  it('should announce that it opens a dialog', () => {
    expect(triggerButton().getAttribute('aria-haspopup')).toBe('dialog');
  });

  it('should reflect the calendar open state in aria-expanded', async() => {
    expect(triggerButton().getAttribute('aria-expanded')).toBe('false');

    triggerButton().click();
    await render();
    expect(host.picker().opened()).toBe(true);
    expect(triggerButton().getAttribute('aria-expanded')).toBe('true');

    host.picker().close();
    await render();
    expect(triggerButton().getAttribute('aria-expanded')).toBe('false');
  });

  it('should reset aria-expanded when the calendar closes after a selection', async() => {
    triggerButton().click();
    await render();

    overlay.querySelector<HTMLButtonElement>('button[aria-label="20 October 2026"]')!.click();
    await render();

    expect(host.picker().opened()).toBe(false);
    expect(triggerButton().getAttribute('aria-expanded')).toBe('false');
  });

  it('should reset aria-expanded when the calendar is closed with Escape', async() => {
    triggerButton().click();
    await render();

    overlay.querySelector('.ids-calendar-surface')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
    await render();

    expect(host.picker().opened()).toBe(false);
    expect(triggerButton().getAttribute('aria-expanded')).toBe('false');
  });
});

describe('IdsDatepickerTriggerComponent calendar dialog', () => {
  beforeEach(setup);

  afterEach(async() => {
    host.picker().close();
    await render();
  });

  function calendar(): HTMLElement {
    return overlay.querySelector('ids-calendar')!;
  }

  async function openCalendar(): Promise<void> {
    triggerButton().click();
    await render();
  }

  it('should expose the calendar as a named modal dialog', async() => {
    await openCalendar();

    expect(calendar().getAttribute('role')).toBe('dialog');
    expect(calendar().getAttribute('aria-modal')).toBe('true');
    expect(calendar().getAttribute('aria-label')).toBe('Choose date');
  });

  it('should update the dialog name when the intl label changes', async() => {
    await openCalendar();
    const intl = TestBed.inject(IdsDatepickerIntl);

    intl.calendarLabel = 'Pick a date';
    intl.changes.next();
    await render();

    expect(calendar().getAttribute('aria-label')).toBe('Pick a date');
  });

  it('should place only one dialog in the overlay', async() => {
    await openCalendar();

    expect(overlay.querySelectorAll('[role="dialog"]').length).toBe(1);
  });
});

describe('IdsDatepickerTriggerComponent readonly', () => {
  beforeEach(async() => {
    await setup();
    host.readonly.set(true);
    detect();
  });

  it('should disable the calendar button and not open the calendar', () => {
    const calendarButton = triggerButton();
    calendarButton.click();
    detect();

    expect(calendarButton.disabled).toBe(true);
    expect(host.picker().opened()).toBe(false);
    expect(overlay.querySelector('ids-calendar')).toBeNull();
  });

  it('should not open the calendar with Alt+ArrowDown', () => {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', code: 'ArrowDown', altKey: true }));
    detect();

    expect(host.picker().opened()).toBe(false);
  });

  it('should hide the clear button', () => {
    expect(clearButton()).toBeNull();
  });
});

describe('IdsDatepickerTriggerComponent with clearable idsInput', () => {
  beforeEach(setup);

  it('should not render the clear button when clearable is off', () => {
    host.clearable.set(false);
    detect();

    expect(clearButton()).toBeNull();
  });

  it('should render the clear button in the infix after the input, and the calendar button in the suffix', () => {
    const infix: HTMLElement = fixture.nativeElement.querySelector('.ids-form-field__infix');
    const suffix: HTMLElement = fixture.nativeElement.querySelector('.ids-form-field__suffix');

    expect(clearButton()).not.toBeNull();
    expect(input.nextElementSibling?.matches('ids-clear-value')).toBe(true);
    expect(infix.querySelector('ids-clear-value')).not.toBeNull();
    expect(suffix.querySelector('ids-clear-value')).toBeNull();
    expect(suffix.querySelector('ids-datepicker-trigger button[aria-haspopup]')).not.toBeNull();
  });

  it('should hide the clear button when the field is empty', () => {
    host.control.setValue(null);
    detect();

    expect(clearButton()).toBeNull();
  });

  it('should show the clear button for unparsable text', () => {
    host.control.setValue(null);
    detect();
    typeText('abc');

    expect(clearButton()).not.toBeNull();
  });

  it('should disable the clear button when the datepicker is disabled', () => {
    host.control.disable();
    detect();

    expect(clearButton()!.disabled).toBe(true);
  });

  it('should clear the value, update the control and keep focus without opening the calendar', () => {
    const touchedSpy = jest.spyOn(host.control, 'markAsTouched');

    clearButton()!.click();
    detect();

    expect(input.value).toBe('');
    expect(host.control.value).toBeNull();
    expect(host.control.valid).toBe(true);
    expect(touchedSpy).toHaveBeenCalled();
    expect(document.activeElement).toBe(input);
    expect(host.picker().opened()).toBe(false);
    expect(overlay.querySelector('ids-calendar')).toBeNull();
  });

  it('should clear an invalid typed value and remove the format error', () => {
    typeText('abc');
    expect(host.control.hasError('idsDateFormat')).toBe(true);

    clearButton()!.click();
    detect();

    expect(input.value).toBe('');
    expect(host.control.hasError('idsDateFormat')).toBe(false);
    expect(clearButton()).toBeNull();
  });

  it('should clear on Enter and Space', () => {
    clearButton()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter' }));
    detect();
    expect(host.control.value).toBeNull();

    host.control.setValue(new Date('2026-10-15T00:00:00'));
    detect();
    clearButton()!.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space' }));
    detect();
    expect(host.control.value).toBeNull();
  });

  it('should fall back to the datepicker intl label when no aria label is given', () => {
    expect(clearButton()!.getAttribute('aria-label')).toBe('Clear');
  });

  it('should use the configured aria label', () => {
    host.ariaLabelClear.set('Remove date');
    detect();

    expect(clearButton()!.getAttribute('aria-label')).toBe('Remove date');
  });

  it('should have no accessibility violations when clearable', async() => {
    const results = await axe(fixture.nativeElement);

    expect(results).toHaveNoViolations();
  });
});
