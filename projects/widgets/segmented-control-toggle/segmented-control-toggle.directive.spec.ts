import { IDS_SEGMENTED_CONTROL_TOGGLE_DEFAULT_CONFIG } from './segmented-control-toggle-defaults';
import { IdsSegmentedControlToggleDirective } from './segmented-control-toggle.directive';
// eslint-disable-next-line import/order
import { IdsSegmentedControlToggleItemComponent } from './segmented-control-toggle-item.component';
import { IdsSegmentedControlToggleAppearanceType } from './types/segmented-control-toggle-appearance.type';
import { IdsSegmentedControlToggleItemChange } from './types/segmented-control-toggle-item-change.class';
import { IdsSegmentedControlToggleVariantType } from './types/segmented-control-toggle-variant.type';

import { Component, viewChildren } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { IdsSizeType } from '@i-cell/ids-angular/core';
import { axe } from 'jest-axe';

interface Item {
  value: unknown;
  label: string;
  disabled?: boolean;
}

const defaultItems: Item[] = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B' },
  { value: 'c', label: 'C' },
];

@Component({
  imports: [
    ReactiveFormsModule,
    IdsSegmentedControlToggleDirective,
    IdsSegmentedControlToggleItemComponent,
  ],
  template: `
    <ids-segmented-control-toggle
      aria-label="Letters"
      [formControl]="control"
      [size]="size"
      [variant]="variant"
      [appearance]="appearance"
      (itemChanges)="lastChange = $event"
    >
      @for (item of items; track $index) {
        <ids-segmented-control-toggle-item [value]="item.value" [label]="item.label" [disabled]="item.disabled ?? false" />
      }
    </ids-segmented-control-toggle>
  `,
})
class TestHostComponent {
  public toggleItems = viewChildren(IdsSegmentedControlToggleItemComponent);
  public items: Item[] = defaultItems;
  public control = new FormControl<unknown>('a');
  public size: IdsSizeType = 'compact';
  public variant: IdsSegmentedControlToggleVariantType = 'surface';
  public appearance: IdsSegmentedControlToggleAppearanceType = 'filled';
  public lastChange?: IdsSegmentedControlToggleItemChange;
}

/** Without style bindings, so it shows the default config, and bound with `ngModel` instead of a form control. */
@Component({
  imports: [
    FormsModule,
    IdsSegmentedControlToggleDirective,
    IdsSegmentedControlToggleItemComponent,
  ],
  template: `
    <ids-segmented-control-toggle aria-label="Letters" [(ngModel)]="value">
      <ids-segmented-control-toggle-item value="a" label="A" />
      <ids-segmented-control-toggle-item value="b" label="B" />
    </ids-segmented-control-toggle>
  `,
})
class NgModelHostComponent {
  public value: unknown = 'b';
}

type HostState = Partial<Pick<TestHostComponent, 'items' | 'control' | 'size' | 'variant' | 'appearance'>>;

let fixture: ComponentFixture<TestHostComponent>;
let host: TestHostComponent;
let element: HTMLElement;

function createHost(state: HostState = {}): void {
  fixture = TestBed.createComponent(TestHostComponent);
  host = fixture.componentInstance;
  element = fixture.nativeElement as HTMLElement;
  set(state);
}

function set(state: HostState): void {
  Object.assign(host, state);
  fixture.detectChanges();
}

function group(root: HTMLElement = element): HTMLElement {
  return root.querySelector<HTMLElement>('ids-segmented-control-toggle')!;
}

function buttons(root: HTMLElement = element): HTMLButtonElement[] {
  return Array.from(root.querySelectorAll<HTMLButtonElement>('ids-segmented-control-toggle-item button'));
}

function checked(root: HTMLElement = element): string[] {
  return buttons(root).map((button) => button.getAttribute('aria-checked')!);
}

function classes(target: HTMLElement): string[] {
  // only the own classes (without the form control state classes), sorted because their order is not guaranteed
  return Array.from(target.classList).filter((className) => className.startsWith('ids-')).sort();
}

function press(key: string, target: HTMLElement): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  fixture.detectChanges();
  return event;
}

beforeEach(async() => {
  await TestBed.configureTestingModule({
    imports: [
      TestHostComponent,
      NgModelHostComponent,
    ],
  }).compileComponents();
});

describe('IdsSegmentedControlToggleDirective rendering', () => {
  it('should apply the default config classes', () => {
    const ngModelFixture = TestBed.createComponent(NgModelHostComponent);
    ngModelFixture.detectChanges();

    expect(classes(group(ngModelFixture.nativeElement))).toEqual([
      'ids-segmented-control-toggle',
      'ids-segmented-control-toggle-compact',
      'ids-segmented-control-toggle-filled',
      'ids-segmented-control-toggle-surface',
    ]);
    expect(ngModelFixture.nativeElement.querySelector('ids-segmented-control-toggle-item').classList)
      .toContain('ids-segmented-control-toggle-item-surface');
  });

  it('should use the provided default config', () => {
    TestBed.overrideProvider(IDS_SEGMENTED_CONTROL_TOGGLE_DEFAULT_CONFIG, {
      useValue: { size: 'dense', variant: 'light', appearance: 'outlined', buttonVariant: 'primary' },
    });
    const ngModelFixture = TestBed.createComponent(NgModelHostComponent);
    ngModelFixture.detectChanges();

    expect(classes(group(ngModelFixture.nativeElement))).toEqual([
      'ids-segmented-control-toggle',
      'ids-segmented-control-toggle-dense',
      'ids-segmented-control-toggle-light',
      'ids-segmented-control-toggle-outlined',
    ]);
    expect(ngModelFixture.nativeElement.querySelector('ids-segmented-control-toggle-item').classList)
      .toContain('ids-segmented-control-toggle-item-primary');
  });

  it('should apply the size, variant and appearance classes', () => {
    createHost({ size: 'comfortable', variant: 'light', appearance: 'outlined' });

    expect(classes(group())).toEqual([
      'ids-segmented-control-toggle',
      'ids-segmented-control-toggle-comfortable',
      'ids-segmented-control-toggle-light',
      'ids-segmented-control-toggle-outlined',
    ]);
  });

  it('should throw with less than two items', () => {
    expect(() => createHost({ items: defaultItems.slice(0, 1) }))
      .toThrow('ids-segmented-control-toggle: invalid count of segmented control items. Minimum item count is 2.');
  });
});

describe('IdsSegmentedControlToggleDirective form control integration', () => {
  beforeEach(() => {
    createHost();
  });

  it('should preselect the item of the initial value', () => {
    expect(checked()).toEqual([
      'true',
      'false',
      'false',
    ]);
  });

  it('should not fail without registered form callbacks', () => {
    const directive = TestBed.runInInjectionContext(() => new IdsSegmentedControlToggleDirective()) as unknown as {
      _onChange(value: unknown): void
      _onTouched(): void
    };

    expect(() => {
      directive._onChange('a');
      directive._onTouched();
    }).not.toThrow();
  });

  it('should preselect the item of the initial ngModel value', async() => {
    const ngModelFixture = TestBed.createComponent(NgModelHostComponent);
    ngModelFixture.detectChanges();
    await ngModelFixture.whenStable();
    ngModelFixture.detectChanges();

    expect(checked(ngModelFixture.nativeElement)).toEqual([
      'false',
      'true',
    ]);
  });

  it('should not preselect any item without an initial value', () => {
    createHost({ control: new FormControl<unknown>({ value: undefined, disabled: false }) });

    expect(checked()).toEqual([
      'false',
      'false',
      'false',
    ]);
  });

  it('should select the item of the written value and clear the selection for an unknown value', () => {
    host.control.setValue('c');
    fixture.detectChanges();
    expect(checked()).toEqual([
      'false',
      'false',
      'true',
    ]);

    host.control.setValue('x');
    fixture.detectChanges();
    expect(checked()).toEqual([
      'false',
      'false',
      'false',
    ]);
  });

  it('should not select an item with a null value', () => {
    set({ items: [
      { value: null, label: 'None' },
      ...defaultItems,
    ] });

    host.control.setValue(null);
    fixture.detectChanges();

    expect(checked()).toEqual([
      'false',
      'false',
      'false',
      'false',
    ]);
  });

  it('should select a clicked item, update the control and emit the change', () => {
    buttons()[1].click();
    fixture.detectChanges();

    expect(host.control.value).toBe('b');
    expect(host.control.touched).toBe(true);
    expect(checked()).toEqual([
      'false',
      'true',
      'false',
    ]);
    expect(host.lastChange).toEqual(new IdsSegmentedControlToggleItemChange(host.toggleItems()[1], 'b'));
  });

  it('should not change anything when the selected item is clicked', () => {
    buttons()[0].click();

    expect(host.control.touched).toBe(false);
    expect(host.lastChange).toBeUndefined();
  });

  it('should disable the group and its items with the form control', () => {
    host.control.disable();
    fixture.detectChanges();

    expect(group().classList).toContain('ids-segmented-control-toggle-disabled');
    expect(buttons().every((button) => button.disabled)).toBe(true);
  });
});

describe('IdsSegmentedControlToggleDirective keyboard interaction', () => {
  beforeEach(() => {
    createHost();
  });

  it('should move the focus with the arrow keys until the first and the last item', () => {
    buttons()[0].focus();

    press('ArrowLeft', buttons()[0]);
    expect(document.activeElement).toBe(buttons()[0]);

    press('ArrowRight', buttons()[0]);
    press('ArrowRight', buttons()[1]);
    press('ArrowRight', buttons()[2]);
    expect(document.activeElement).toBe(buttons()[2]);

    press('ArrowLeft', buttons()[2]);
    expect(document.activeElement).toBe(buttons()[1]);
    expect(host.control.value).toBe('a');
  });

  it.each([
    'Enter',
    ' ',
    'Spacebar',
  ])('should select the focused item with "%s"', (key) => {
    const event = press(key, buttons()[2]);

    expect(event.defaultPrevented).toBe(true);
    expect(host.control.value).toBe('c');
    expect(checked()[2]).toBe('true');
  });

  it('should ignore other keys and keys from outside of the items', () => {
    expect(press('Tab', buttons()[1]).defaultPrevented).toBe(false);

    press('Enter', group());

    expect(host.control.value).toBe('a');
    expect(host.control.touched).toBe(false);
  });
});

describe('IdsSegmentedControlToggleDirective accessibility', () => {
  it('should expose a radiogroup of radios', () => {
    createHost();

    expect(group().getAttribute('role')).toBe('radiogroup');
    expect(buttons().map((button) => button.getAttribute('role'))).toEqual([
      'radio',
      'radio',
      'radio',
    ]);
  });

  it.each<{ name: string, state: HostState, disabled?: boolean }>([
    { name: 'by default', state: {} },
    { name: 'outlined light', state: { appearance: 'outlined', variant: 'light' } },
    { name: 'with a disabled item', state: { items: [
      ...defaultItems.slice(0, 2),
      { value: 'c', label: 'C', disabled: true },
    ] } },
    { name: 'when disabled', state: {}, disabled: true },
  ])('should have no axe violations $name', async({ state, disabled }) => {
    createHost(state);
    if (disabled) {
      host.control.disable();
      fixture.detectChanges();
    }

    expect(await axe(element)).toHaveNoViolations();
  });
});
