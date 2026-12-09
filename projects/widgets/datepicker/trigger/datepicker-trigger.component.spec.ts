import { IdsDatepickerTriggerComponent } from './datepicker-trigger.component';

import { IdsDatepickerIntl } from '../datepicker-intl';
import { IdsDatepickerDirective } from '../datepicker.directive';

import { OverlayContainer } from '@angular/cdk/overlay';
import { Component, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { IdsFormFieldComponent, IdsInputDirective, IdsSuffixDirective } from '@i-cell/ids-angular/forms';

@Component({
  imports: [
    IdsFormFieldComponent,
    IdsInputDirective,
    IdsSuffixDirective,
    IdsDatepickerDirective,
    IdsDatepickerTriggerComponent,
    ReactiveFormsModule,
  ],
  template: `
    <ids-form-field>
      <input #datepicker="idsDatepicker" idsInput idsDatepicker [formControl]="control" />
      <ids-datepicker-trigger idsSuffix [for]="datepicker" />
    </ids-form-field>
  `,
})
class TestHostComponent {
  public picker = viewChild.required(IdsDatepickerDirective);
  public control = new FormControl<Date | null>(new Date('2026-10-15T00:00:00'));
}

describe('IdsDatepickerTriggerComponent accessibility', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;
  let overlay: HTMLElement;

  function triggerButton(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('ids-datepicker-trigger button');
  }

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(async() => {
    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    overlay = TestBed.inject(OverlayContainer).getContainerElement();
    await render();
  });

  it('announces that it opens a dialog', () => {
    expect(triggerButton().getAttribute('aria-haspopup')).toBe('dialog');
  });

  it('reflects the calendar open state in aria-expanded', async() => {
    expect(triggerButton().getAttribute('aria-expanded')).toBe('false');

    triggerButton().click();
    await render();
    expect(host.picker().opened()).toBe(true);
    expect(triggerButton().getAttribute('aria-expanded')).toBe('true');

    host.picker().close();
    await render();
    expect(triggerButton().getAttribute('aria-expanded')).toBe('false');
  });

  it('resets aria-expanded when the calendar closes after a selection', async() => {
    triggerButton().click();
    await render();

    overlay.querySelector<HTMLButtonElement>('button[aria-label="20 October 2026"]')!.click();
    await render();

    expect(host.picker().opened()).toBe(false);
    expect(triggerButton().getAttribute('aria-expanded')).toBe('false');
  });

  it('resets aria-expanded when the calendar is closed with Escape', async() => {
    triggerButton().click();
    await render();

    overlay.querySelector('.ids-calendar-surface')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
    await render();

    expect(host.picker().opened()).toBe(false);
    expect(triggerButton().getAttribute('aria-expanded')).toBe('false');
  });

  describe('calendar dialog', () => {
    function calendar(): HTMLElement {
      return overlay.querySelector('ids-calendar')!;
    }

    async function openCalendar(): Promise<void> {
      triggerButton().click();
      await render();
    }

    it('exposes the calendar as a named modal dialog', async() => {
      await openCalendar();

      expect(calendar().getAttribute('role')).toBe('dialog');
      expect(calendar().getAttribute('aria-modal')).toBe('true');
      expect(calendar().getAttribute('aria-label')).toBe('Choose date');
    });

    it('updates the dialog name when the intl label changes', async() => {
      await openCalendar();
      const intl = TestBed.inject(IdsDatepickerIntl);

      intl.calendarLabel = 'Pick a date';
      intl.changes.next();
      await render();

      expect(calendar().getAttribute('aria-label')).toBe('Pick a date');
    });

    it('places only one dialog in the overlay', async() => {
      await openCalendar();

      expect(overlay.querySelectorAll('[role="dialog"]').length).toBe(1);
    });
  });
});
