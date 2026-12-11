import { IdsRadioGroupComponent } from './radio-group.component';
import { IdsRadioComponent } from './radio.component';
import { IdsRadioChangeEvent } from './types/radio-events.class';
import { IdsRadioVariant, IdsRadioVariantType } from './types/radio-variant.type';

import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { IdsPosition, IdsPositionType, IdsSize, IdsSizeType } from '@i-cell/ids-angular/core';
import { IDS_MESSAGE_PARENT_FORM_FIELD, IdsHintMessageComponent, IdsMessageParentFormField } from '@i-cell/ids-angular/forms';
import { axe } from 'jest-axe';

const { computeAccessibleDescription, computeAccessibleName } = jest.requireActual<{
  computeAccessibleDescription: (element: Element) => string,
  computeAccessibleName: (element: Element) => string,
}>('dom-accessibility-api');

@Component({
  imports: [
    ReactiveFormsModule,
    IdsRadioGroupComponent,
    IdsRadioComponent,
    IdsHintMessageComponent,
  ],
  template: `
    <p id="apple-description">Crunchy and sweet</p>
    <ids-radio-group name="fruit" label="Fruit" [size]="size" [variant]="variant" [labelPosition]="labelPosition" [formControl]="control">
      <ids-radio value="apple" inputId="apple-input" aria-describedby="apple-description">
        Apple
        <ids-hint-message>Crunchy</ids-hint-message>
      </ids-radio>
      <ids-radio value="banana" [disabled]="bananaDisabled" [aria-label]="bananaAriaLabel" (changes)="change = $event">Banana</ids-radio>
    </ids-radio-group>
  `,
})
class TestHostComponent {
  public control = new FormControl<string | null>('apple');
  public size: IdsSizeType = IdsSize.COMPACT;
  public variant: IdsRadioVariantType = IdsRadioVariant.SURFACE;
  public labelPosition: IdsPositionType = IdsPosition.RIGHT;
  public bananaDisabled = false;
  public bananaAriaLabel = '';
  public change?: IdsRadioChangeEvent;
}

@Component({
  imports: [
    IdsRadioComponent,
    IdsHintMessageComponent,
  ],
  template: '<ids-radio value="lonely">Lonely<ids-hint-message>Hint</ids-hint-message></ids-radio>',
})
class LoneRadioHostComponent {}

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

async function makeInvalid(): Promise<void> {
  host.control.setValidators(Validators.required);
  host.control.setValue(null);
  await render();
}

function radios(): IdsRadioComponent[] {
  return fixture.debugElement.queryAll(By.directive(IdsRadioComponent)).map((debugElement) => debugElement.componentInstance);
}

function radioElement(index: number): HTMLElement {
  return element.querySelectorAll<HTMLElement>('ids-radio')[index];
}

function nativeInput(index: number): HTMLInputElement {
  return radioElement(index).querySelector('input')!;
}

function clickPart(index: number, part: string): void {
  radioElement(index).querySelector<HTMLElement>(`.ids-radio__${part}`)!.click();
}

beforeEach(async() => {
  await TestBed.configureTestingModule({
    imports: [
      TestHostComponent,
      LoneRadioHostComponent,
    ],
  }).compileComponents();

  fixture = TestBed.createComponent(TestHostComponent);
  host = fixture.componentInstance;
  element = fixture.nativeElement as HTMLElement;
  await render();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('IdsRadioComponent rendering', () => {
  it('should render a native radio, linked to its label, with the group name and its value', () => {
    expect(Array.from(radioElement(0).classList)).toEqual(expect.arrayContaining([
      'ids-radio',
      'ids-radio-surface',
      'ids-radio-right',
    ]));
    expect(nativeInput(0).id).toBe('apple-input');
    expect(nativeInput(1).id).toBe(`${radioElement(1).id}-native`);
    [
      0,
      1,
    ].forEach((index) => {
      expect(radioElement(index).querySelector('label')!.htmlFor).toBe(nativeInput(index).id);
      expect(nativeInput(index).name).toBe('fruit');
    });
    expect(nativeInput(0).value).toBe('apple');
  });

  it('should render the hint message slot only when a hint is projected', () => {
    expect(radioElement(0).querySelector('.ids-radio__label-wrapper > ids-hint-message')?.textContent).toBe('Crunchy');
    expect(radioElement(1).querySelector('ids-hint-message')).toBeNull();
  });

  it('should reflect the appearance of the group and its own disabled and invalid states', async() => {
    await set({ variant: IdsRadioVariant.DARK, labelPosition: IdsPosition.LEFT, bananaDisabled: true });
    await makeInvalid();

    expect(Array.from(radioElement(1).classList)).toEqual(expect.arrayContaining([
      'ids-radio-dark',
      'ids-radio-left',
      'ids-radio-disabled',
      'ids-radio-invalid',
    ]));
    expect(radioElement(0).classList).not.toContain('ids-radio-disabled');
  });

  it('should pass the size and variant of the group and its own disabled state to its hint', async() => {
    const hint = radioElement(0).querySelector('ids-hint-message')!;
    expect(hint.classList).toContain('ids-message-compact');

    await set({ size: IdsSize.SPACIOUS, variant: IdsRadioVariant.LIGHT });
    expect(hint.classList).toContain('ids-message-spacious');
    expect(hint.classList).toContain('ids-message-light');
    expect(hint.classList).not.toContain('ids-message-disabled');

    host.control.disable();
    await render();
    expect(hint.classList).toContain('ids-message-disabled');
  });
});

describe('IdsRadioComponent selection', () => {
  it('should be preselected by the value of the group', () => {
    expect(radios().map((radio) => radio.selected())).toEqual([
      true,
      false,
    ]);
    expect(nativeInput(0).checked).toBe(true);
  });

  it('should emit a change event with itself and its value on a native change', async() => {
    nativeInput(1).dispatchEvent(new Event('change'));
    await render();

    expect(host.change).toEqual(new IdsRadioChangeEvent(radios()[1], 'banana'));
    expect(host.control.value).toBe('banana');
    expect(radios()[1].selected()).toBe(true);
  });

  it.each([
    'touch-target',
    'inner-circle',
    'label-wrapper',
  ])('should select and focus the radio on a "%s" click', async(part) => {
    clickPart(1, part);
    await render();

    expect(host.control.value).toBe('banana');
    expect(document.activeElement).toBe(nativeInput(1));
  });

  it('should ignore clicks when it is already selected or disabled', async() => {
    await set({ bananaDisabled: true });
    [
      'touch-target',
      'inner-circle',
    ].forEach((part) => {
      clickPart(0, part);
      clickPart(1, part);
    });
    await render();

    expect(host.control.value).toBe('apple');
    expect(host.control.dirty).toBe(false);
    expect(host.change).toBeUndefined();
  });

  it('should mark the group as touched on blur', () => {
    nativeInput(1).dispatchEvent(new Event('blur'));

    expect(host.control.touched).toBe(true);
  });

  it('should focus the native input with the given options', () => {
    const focus = jest.spyOn(nativeInput(1), 'focus');

    radios()[1].focus({ preventScroll: true });

    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(nativeInput(1));
  });
});

describe('IdsRadioComponent without a radio group', () => {
  it('should throw, while falling back to an enabled radio without group appearance', () => {
    const loneFixture = TestBed.createComponent(LoneRadioHostComponent);
    const radioDebugElement = loneFixture.debugElement.query(By.directive(IdsRadioComponent));
    const radio = radioDebugElement.componentInstance as IdsRadioComponent;
    const messageParent = radioDebugElement.injector.get<IdsMessageParentFormField>(IDS_MESSAGE_PARENT_FORM_FIELD);

    expect(radio.isDisabled()).toBe(false);
    expect(messageParent.size()).toBeNull();
    expect(messageParent.variant()).toBeNull();
    expect(radio['_required']()).toBe(false);
    expect(radio['_hasErrorState']()).toBe(false);
    expect(radio['_hostClasses']()).toBe('ids-radio');
    expect(() => loneFixture.detectChanges()).toThrow('ids-radio: component must be direct child of a radio group');
  });
});

describe('IdsRadioComponent accessibility', () => {
  it('should be named by its label and described by its aria-describedby', async() => {
    expect(computeAccessibleName(nativeInput(0))).toBe('Apple');
    expect(computeAccessibleDescription(nativeInput(0))).toBe('Crunchy and sweet');

    await set({ bananaAriaLabel: 'Yellow banana' });
    expect(computeAccessibleName(nativeInput(1))).toBe('Yellow banana');
  });

  it('should expose the checked, disabled, required and invalid states on the native radio', async() => {
    expect(radios().map((_radio, index) => nativeInput(index).getAttribute('aria-checked'))).toEqual([
      'true',
      'false',
    ]);
    expect(nativeInput(0).required).toBe(false);
    expect(nativeInput(0).hasAttribute('aria-invalid')).toBe(false);

    await set({ bananaDisabled: true });
    await makeInvalid();

    expect(nativeInput(1).disabled).toBe(true);
    expect(nativeInput(0).required).toBe(true);
    expect(nativeInput(0).getAttribute('aria-invalid')).toBe('true');
  });

  it.each<[string, () => Promise<void>]>([
    [
      'by default',
      render,
    ],
    [
      'when disabled',
      (): Promise<void> => set({ bananaDisabled: true }),
    ],
    [
      'when invalid',
      makeInvalid,
    ],
  ])('should have no axe violations %s', async(_name, setup) => {
    await setup();

    expect(await axe(element)).toHaveNoViolations();
  });
});
