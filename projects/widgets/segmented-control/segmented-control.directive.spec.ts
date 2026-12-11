// The directive must load before the item because of their circular import.

import { IdsSegmentedControlDirective } from './segmented-control.directive';
// eslint-disable-next-line import/order
import { IdsSegmentedControlItemComponent } from './segmented-control-item.component';
import { IdsSegmentedControlItemChange } from './types/segmented-control-item-change.class';
import { IdsSegmentedControlVariant, IdsSegmentedControlVariantType } from './types/segmented-control-variant.type';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { IdsSize, IdsSizeType } from '@i-cell/ids-angular/core';
import { IdsIconComponent } from '@i-cell/ids-angular/icon';
import { axe } from 'jest-axe';

const { computeAccessibleName } = jest.requireActual<{
  computeAccessibleName: (element: Element) => string,
}>('dom-accessibility-api');

interface ViewOption {
  value: string;
  label: string;
}

const defaultOptions: ViewOption[] = [
  { value: 'list', label: 'List' },
  { value: 'grid', label: 'Grid' },
  { value: 'map', label: 'Map' },
];

@Component({
  imports: [
    ReactiveFormsModule,
    IdsSegmentedControlDirective,
    IdsSegmentedControlItemComponent,
    IdsIconComponent,
  ],
  template: `
    <ids-segmented-control
      name="view"
      aria-label="View"
      [formControl]="control"
      [multiSelect]="multiSelect"
      [size]="size"
      [variant]="variant"
      [valueCompareFn]="valueCompareFn"
      (itemChanges)="change = $event"
    >
      @for (option of options; track option.value) {
        <ids-segmented-control-item [value]="option.value" [label]="option.label">
          <ids-icon aria-hidden="true" [fontIcon]="option.value" />
        </ids-segmented-control-item>
      }
    </ids-segmented-control>
  `,
})
class TestHostComponent {
  public control = new FormControl<unknown>(null);
  public options: ViewOption[] = [...defaultOptions];
  public multiSelect = false;
  public size: IdsSizeType = IdsSize.COMPACT;
  public variant: IdsSegmentedControlVariantType = IdsSegmentedControlVariant.SURFACE;
  public valueCompareFn?: (o1: IdsSegmentedControlItemComponent, o2: IdsSegmentedControlItemComponent) => boolean;
  public change?: IdsSegmentedControlItemChange;
}

@Component({
  imports: [
    FormsModule,
    IdsSegmentedControlDirective,
    IdsSegmentedControlItemComponent,
  ],
  template: `
    <ids-segmented-control aria-label="View" [(ngModel)]="value">
      <ids-segmented-control-item value="list" label="List" />
      <ids-segmented-control-item value="grid" label="Grid" />
    </ids-segmented-control>
  `,
})
class NgModelHostComponent {
  public value = 'grid';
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

/** Some inputs, like `multiSelect` read in `ngOnInit`, can only be set before the first render. */
function createFixture(props: Partial<TestHostComponent> = {}): void {
  fixture = TestBed.createComponent(TestHostComponent);
  host = Object.assign(fixture.componentInstance, props);
  element = fixture.nativeElement as HTMLElement;
}

async function createHost(props: Partial<TestHostComponent> = {}): Promise<void> {
  createFixture(props);
  await render();
}

async function setValue(value: unknown): Promise<void> {
  host.control.setValue(value);
  await render();
}

async function clickItem(index: number): Promise<void> {
  buttons()[index].click();
  await render();
}

function segmentedControl(): HTMLElement {
  return element.querySelector<HTMLElement>('ids-segmented-control')!;
}

function items(): IdsSegmentedControlItemComponent[] {
  return fixture.debugElement.queryAll(By.directive(IdsSegmentedControlItemComponent))
    .map((debugElement) => debugElement.componentInstance);
}

function buttons(): HTMLButtonElement[] {
  return Array.from(element.querySelectorAll('ids-segmented-control-item button'));
}

function selectedValues(): unknown[] {
  return items().filter((item) => item.selected())
    .map((item) => item.value());
}

function press(key: string, target: Element): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

beforeEach(async() => {
  await TestBed.configureTestingModule({
    imports: [
      TestHostComponent,
      NgModelHostComponent,
    ],
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
    ],
  }).compileComponents();

  await createHost();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('IdsSegmentedControlDirective rendering', () => {
  it('should render with the default configuration', () => {
    expect(Array.from(segmentedControl().classList)).toEqual(expect.arrayContaining([
      'ids-segmented-control',
      'ids-segmented-control-compact',
      'ids-segmented-control-surface',
      'ids-segmented-control-outlined',
    ]));
    expect(segmentedControl().getAttribute('role')).toBe('radiogroup');
  });

  it('should apply its size, variant and disabled state', async() => {
    await set({ size: IdsSize.SPACIOUS, variant: IdsSegmentedControlVariant.PRIMARY });
    host.control.disable();
    await render();

    expect(Array.from(segmentedControl().classList)).toEqual(expect.arrayContaining([
      'ids-segmented-control-spacious',
      'ids-segmented-control-primary',
      'ids-segmented-control-disabled',
    ]));
    expect(buttons().every((button) => button.disabled)).toBe(true);
  });
});

describe('IdsSegmentedControlDirective invalid configuration', () => {
  it('should throw with less than two items', () => {
    createFixture({ options: defaultOptions.slice(0, 1) });

    expect(() => fixture.detectChanges())
      .toThrow('ids-segmented-control: invalid count of segmented control items. Minimum item count is 2.');
  });

  it('should throw for a non-array value in multi-selection mode', async() => {
    await createHost({ multiSelect: true });

    expect(() => host.control.setValue('list')).toThrow('ids-segmented-control: value must be an array in multiple-selection mode');
  });
});

describe('IdsSegmentedControlDirective single selection', () => {
  it('should select the item of the initial and the written values', async() => {
    await createHost({ control: new FormControl<unknown>('grid') });
    expect(selectedValues()).toEqual(['grid']);

    await setValue('map');
    expect(selectedValues()).toEqual(['map']);

    await setValue('unknown');
    expect(selectedValues()).toEqual([]);
  });

  it('should leave every item unselected for an undefined value', async() => {
    createFixture();
    host.control.setValue(undefined);
    await render();

    expect(selectedValues()).toEqual([]);
  });

  it('should select a clicked item, update and touch the control and emit the item change', async() => {
    await setValue('list');
    await clickItem(1);

    expect(selectedValues()).toEqual(['grid']);
    expect(host.control.value).toBe('grid');
    expect(host.control.dirty).toBe(true);
    expect(host.control.touched).toBe(true);
    expect(host.change).toEqual(new IdsSegmentedControlItemChange(items()[1], true, 'grid'));
  });

  it('should compare the selected items with valueCompareFn', async() => {
    const valueCompareFn = jest.fn(
      (o1: IdsSegmentedControlItemComponent, o2: IdsSegmentedControlItemComponent) => o1.value() === o2.value(),
    );
    await createHost({ valueCompareFn });
    await clickItem(0);
    await clickItem(1);

    expect(valueCompareFn).toHaveBeenCalled();
    expect(host.control.value).toBe('grid');
  });
});

describe('IdsSegmentedControlDirective forms integration', () => {
  it('should select the item of an ngModel value written after the first render', async() => {
    const ngModelFixture = TestBed.createComponent(NgModelHostComponent);
    ngModelFixture.detectChanges();
    await ngModelFixture.whenStable();
    ngModelFixture.detectChanges();
    const buttonElements = (ngModelFixture.nativeElement as HTMLElement).querySelectorAll('button');

    expect(buttonElements[1].getAttribute('aria-checked')).toBe('true');

    buttonElements[0].click();
    expect(ngModelFixture.componentInstance.value).toBe('list');
  });

  it('should ignore item changes before the form registers its callbacks', () => {
    const directive = TestBed.runInInjectionContext(() => new IdsSegmentedControlDirective());

    expect(() => {
      directive['_onChange'](null);
      directive['_onTouched']();
    }).not.toThrow();
  });
});

describe('IdsSegmentedControlDirective multi selection', () => {
  it('should select the items of the initial and the written values', async() => {
    await createHost({ multiSelect: true, control: new FormControl<unknown>([
      'list',
      'map',
    ]) });
    expect(selectedValues()).toEqual([
      'list',
      'map',
    ]);

    await setValue(['grid']);
    expect(selectedValues()).toEqual(['grid']);

    await setValue(null);
    expect(selectedValues()).toEqual([]);
  });

  it('should toggle the clicked items and update the control with every selected value', async() => {
    await createHost({ multiSelect: true });
    expect(selectedValues()).toEqual([]);

    await clickItem(2);
    await clickItem(0);
    expect(host.control.value).toEqual([
      'map',
      'list',
    ]);

    await clickItem(2);
    expect(host.control.value).toEqual(['list']);
    expect(host.change).toEqual(new IdsSegmentedControlItemChange(items()[2], false, 'map'));
  });
});

describe('IdsSegmentedControlDirective keyboard interaction', () => {
  it.each([
    { key: 'ArrowRight', from: 0, to: 1 },
    { key: 'ArrowRight', from: 2, to: 2 },
    { key: 'ArrowLeft', from: 1, to: 0 },
    { key: 'ArrowLeft', from: 0, to: 0 },
  ])('should move the focus with "$key" from item $from to item $to', ({ key, from, to }) => {
    buttons()[from].focus();

    expect(press(key, buttons()[from]).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(buttons()[to]);
  });

  it.each([
    'Enter',
    ' ',
    'Spacebar',
  ])('should select the item with "%s", also from the content of its button', async(key) => {
    press(key, buttons()[1].querySelector('ids-icon')!);
    await render();

    expect(host.control.value).toBe('grid');
  });

  it('should ignore other keys and keys from outside of the items', async() => {
    expect(press('Tab', buttons()[0]).defaultPrevented).toBe(false);
    expect(press('Enter', segmentedControl()).defaultPrevented).toBe(true);
    await render();

    expect(host.control.value).toBeNull();
  });
});

describe('IdsSegmentedControlDirective accessibility', () => {
  it('should be a named radio group in single-selection mode and a named group in multi-selection mode', async() => {
    expect(segmentedControl().getAttribute('role')).toBe('radiogroup');
    expect(computeAccessibleName(segmentedControl())).toBe('View');

    await createHost({ multiSelect: true });
    expect(segmentedControl().getAttribute('role')).toBe('group');
    expect(computeAccessibleName(segmentedControl())).toBe('View');
  });

  it.each<[string, () => Promise<void>]>([
    [
      'in single-selection mode',
      (): Promise<void> => setValue('grid'),
    ],
    [
      'in multi-selection mode',
      (): Promise<void> => createHost({ multiSelect: true, control: new FormControl<unknown>(['list']) }),
    ],
    [
      'when disabled',
      (): Promise<void> => {
        host.control.disable(); return render();
      },
    ],
  ])('should have no axe violations %s', async(_name, setup) => {
    await setup();

    expect(await axe(element)).toHaveNoViolations();
  });
});
