import { IdsErrorDefinitionDirective } from './error-definition.directive';
import { IdsErrorMessageComponent } from './error-message.component';

import { IdsMessagePrefixDirective } from '../../../directives/message-prefix.directive';
import { IdsMessageSuffixDirective } from '../../../directives/message-suffix.directive';

import { provideHttpClient } from '@angular/common/http';
import { Component, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AbstractControl, FormControl, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { IDS_CONTROL_CONTAINER, IdsControlAccessor, IdsControlContainer } from '@i-cell/ids-angular/core';
import { axe } from 'jest-axe';

const minLength = 3;

let controlDir: WritableSignal<IdsControlAccessor | null>;

@Component({
  imports: [
    IdsErrorMessageComponent,
    IdsErrorDefinitionDirective,
  ],
  providers: [{ provide: IDS_CONTROL_CONTAINER, useFactory: (): IdsControlContainer => ({ controlDir }) }],
  template: `
    <ids-error-message>
      @if (withDefs) {
        <ids-error-def code="required">Field is required</ids-error-def>
      }
      @if (withDefs) {
        <ids-error-def code="minlength">At least {{ minLength }} characters</ids-error-def>
      }
      Generic error
    </ids-error-message>
  `,
})
class TestHostComponent {
  public withDefs = true;
  public minLength = minLength;
}

// a separate host, because a slot filled by a control flow block never shows its fallback content
@Component({
  imports: [
    IdsErrorMessageComponent,
    IdsMessagePrefixDirective,
    IdsMessageSuffixDirective,
  ],
  template: `
    <ids-error-message>
      <span idsMessagePrefix>!</span>
      Generic error
      <button type="button" idsMessageSuffix>Help</button>
    </ids-error-message>
  `,
})
class CustomSlotsHostComponent extends TestHostComponent {}

type HostState = Partial<TestHostComponent>;

let fixture: ComponentFixture<TestHostComponent>;
let control: FormControl<string | null>;

function createHost(state: HostState = {}, component: typeof TestHostComponent = TestHostComponent): void {
  fixture = TestBed.createComponent(component);
  set(state);
}

function set(state: HostState): void {
  Object.assign(fixture.componentInstance, state);
  fixture.detectChanges();
}

function host(): HTMLElement {
  return fixture.nativeElement.querySelector('ids-error-message');
}

function text(): string | undefined {
  return host().querySelector('.ids-message__text')?.textContent?.trim();
}

function touch(value: string | null = ''): void {
  control.setValue(value);
  control.markAsTouched();
  fixture.detectChanges();
}

beforeEach(() => {
  control = new FormControl('', [
    Validators.required,
    Validators.minLength(minLength),
  ]);
  controlDir = signal<IdsControlAccessor | null>({ control });
  TestBed.configureTestingModule({
    imports: [TestHostComponent],
    providers: [provideHttpClient()],
  });
});

afterEach(() => jest.restoreAllMocks());

describe('IdsErrorMessageComponent standalone mode', () => {
  it('should render the projected content with the default icon', () => {
    TestBed.overrideComponent(TestHostComponent, { set: { providers: [] } });
    createHost();

    expect(host().className).toBe('ids-message ids-message-compact ids-message-surface ids-error-message');
    expect(host().id).toMatch(/^ids-error-message-\d+$/);
    expect(host().querySelector('.ids-message__prefix ids-icon')?.getAttribute('fontIcon')).toBe('alert-circle-outline');
    expect(text()).toContain('Generic error');
    expect(host().querySelector('.ids-message__suffix')).toBeNull();
  });

  it.each<{ name: string, accessor: IdsControlAccessor | null, withDefs: boolean }>([
    { name: 'there is no control directive', accessor: null, withDefs: true },
    { name: 'the control directive has no control', accessor: { control: null }, withDefs: true },
    { name: 'there are no error definitions', accessor: { control: new FormControl() }, withDefs: false },
  ])('should stay in standalone mode when $name', ({ accessor, withDefs }) => {
    controlDir.set(accessor);
    createHost({ withDefs });

    expect(text()).toContain('Generic error');
  });

  it('should replace the default icon with a custom prefix and render the suffix', () => {
    createHost({}, CustomSlotsHostComponent);

    expect(host().querySelector('.ids-message__prefix')?.textContent?.trim()).toBe('!');
    expect(host().querySelector('.ids-message__prefix ids-icon')).toBeNull();
    expect(host().querySelector('.ids-message__suffix button')?.textContent).toBe('Help');
  });
});

describe('IdsErrorMessageComponent validation mode', () => {
  it('should not render while the control is valid, pristine or untouched', () => {
    createHost();
    expect(host().childElementCount).toBe(0);

    touch('valid');
    expect(host().childElementCount).toBe(0);
  });

  it('should render the matching error message once the control is touched or dirty', () => {
    createHost();

    touch();
    expect(text()).toBe('Field is required');

    control.markAsUntouched();
    control.setValue('ab');
    control.markAsDirty();
    fixture.detectChanges();
    expect(text()).toBe('At least 3 characters');
  });

  it('should prefer the error definition declared first', () => {
    createHost();

    control.markAsTouched();
    control.setErrors({ minlength: true, required: true });
    fixture.detectChanges();
    expect(text()).toBe('Field is required');
  });

  it('should not render when no definition matches the error', () => {
    createHost();

    control.markAsTouched();
    control.setErrors({ pattern: true });
    fixture.detectChanges();
    expect(host().childElementCount).toBe(0);
  });

  it('should follow the interpolated message and the control changes', () => {
    createHost();
    touch('ab');

    set({ minLength: 5 });
    expect(text()).toBe('At least 5 characters');

    const nextControl = new FormControl('', Validators.required);
    nextControl.markAsTouched();
    controlDir.set({ control: nextControl });
    fixture.detectChanges();
    expect(text()).toBe('Field is required');
  });

  it('should render a literal message of a mapping', () => {
    jest.spyOn(IdsErrorDefinitionDirective.prototype, 'toErrorMessageMapping')
      .mockReturnValue({ code: 'required', message: 'Literal message' });
    createHost();

    touch();
    expect(text()).toBe('Literal message');
  });

  it('should keep the unreachable defensive guards safe', () => {
    createHost({ withDefs: false });
    const component = fixture.debugElement.query(By.directive(IdsErrorMessageComponent)).componentInstance as IdsErrorMessageComponent;

    // the template reads these only in validation mode and with existing errors
    expect(component['_validationError']()).toBeNull();
    expect(component['_selectMostImportantValidationError'](new FormControl() as AbstractControl)).toBeNull();
  });

  it('should fall back to an empty message without text content', () => {
    controlDir.set(null);
    createHost();
    const def = fixture.debugElement.query(By.directive(IdsErrorDefinitionDirective));
    jest.spyOn(def.nativeElement, 'textContent', 'get').mockReturnValue(null);

    expect((def.injector.get(IdsErrorDefinitionDirective)).errorMessage).toBe('');
  });
});

describe('IdsErrorMessageComponent accessibility', () => {
  it('should hide the decorative icon and the error definitions projected in standalone mode', () => {
    controlDir.set(null);
    createHost();

    expect(host().querySelector('ids-icon')?.getAttribute('aria-hidden')).toBe('true');
    const defs = Array.from(host().querySelectorAll('ids-error-def'));
    expect(defs.map((def) => def.hasAttribute('hidden'))).toEqual([
      true,
      true,
    ]);
  });

  it.each<{ name: string, withDefs: boolean, component?: typeof TestHostComponent }>([
    { name: 'standalone message', withDefs: false },
    { name: 'validation error', withDefs: true },
    { name: 'message with prefix and suffix', withDefs: false, component: CustomSlotsHostComponent },
  ])('should have no axe violations: $name', async({ withDefs, component }) => {
    createHost({ withDefs }, component);
    touch();

    expect(await axe(fixture.nativeElement)).toHaveNoViolations();
  });
});
