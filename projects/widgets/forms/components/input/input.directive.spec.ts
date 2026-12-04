import { IdsInputDirective } from './input.directive';

import { IdsFormFieldComponent } from '../form-field/form-field.component';

import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';

@Component({
  imports: [
    FormsModule,
    IdsInputDirective,
  ],
  template: '<input idsInput ngModel="value" />',
})
class TestHostComponent {}

describe('IdsInputDirective', () => {
  it('should create an instance', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
    const directive = fixture.debugElement.query(By.directive(IdsInputDirective)).injector.get(IdsInputDirective);
    expect(directive).toBeTruthy();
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
