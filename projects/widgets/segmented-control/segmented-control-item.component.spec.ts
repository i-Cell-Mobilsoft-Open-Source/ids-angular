// The directive must load before the item because of their circular import.

import { IdsSegmentedControlDirective } from './segmented-control.directive';
// eslint-disable-next-line import/order
import { IdsSegmentedControlItemComponent } from './segmented-control-item.component';
import { IdsSegmentedControlItemChange } from './types/segmented-control-item-change.class';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { IdsIconComponent } from '@i-cell/ids-angular/icon';
import { axe } from 'jest-axe';

const { computeAccessibleName } = jest.requireActual<{
  computeAccessibleName: (element: Element) => string,
}>('dom-accessibility-api');

@Component({
  imports: [
    ReactiveFormsModule,
    IdsSegmentedControlDirective,
    IdsSegmentedControlItemComponent,
    IdsIconComponent,
  ],
  template: `
    <span id="external-label">Satellite view</span>
    <ids-segmented-control name="view" aria-label="View" [formControl]="control" [multiSelect]="multiSelect"
      [showActiveIcon]="showActiveIcon">
      <ids-segmented-control-item value="list" label="List" name="list-name" (changes)="change = $event">
        <ids-icon fontIcon="list" aria-hidden="true" />
      </ids-segmented-control-item>
      <ids-segmented-control-item value="grid" label="Grid" name="grid-name" [disabled]="gridDisabled" />
      <ids-segmented-control-item value="map" [aria-label]="mapAriaLabel" [aria-labeledby]="mapAriaLabelledBy">
        <ids-icon fontIcon="map" aria-hidden="true" />
      </ids-segmented-control-item>
    </ids-segmented-control>
  `,
})
class TestHostComponent {
  public control = new FormControl<unknown>('list');
  public multiSelect = false;
  public showActiveIcon = true;
  public gridDisabled = false;
  public mapAriaLabel = 'Map';
  public mapAriaLabelledBy = '';
  public change?: IdsSegmentedControlItemChange;
}

@Component({
  imports: [IdsSegmentedControlItemComponent],
  template: '<ids-segmented-control-item value="lonely" label="Lonely" />',
})
class LoneItemHostComponent {}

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

/** Inputs read in `ngOnInit`, like `multiSelect`, can only be set before the first render. */
async function createHost(props: Partial<TestHostComponent> = {}): Promise<void> {
  fixture = TestBed.createComponent(TestHostComponent);
  host = fixture.componentInstance;
  element = fixture.nativeElement as HTMLElement;
  await set(props);
}

function items(): IdsSegmentedControlItemComponent[] {
  return fixture.debugElement.queryAll(By.directive(IdsSegmentedControlItemComponent))
    .map((debugElement) => debugElement.componentInstance);
}

function itemElement(index: number): HTMLElement {
  return element.querySelectorAll<HTMLElement>('ids-segmented-control-item')[index];
}

function button(index: number): HTMLButtonElement {
  return itemElement(index).querySelector('button')!;
}

function buttons(): HTMLButtonElement[] {
  return Array.from(element.querySelectorAll('ids-segmented-control-item button'));
}

function iconNames(index: number): Array<string | null> {
  return Array.from(button(index).querySelectorAll('ids-icon')).map((icon) => icon.getAttribute('fontIcon'));
}

beforeEach(async() => {
  await TestBed.configureTestingModule({
    imports: [
      TestHostComponent,
      LoneItemHostComponent,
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

describe('IdsSegmentedControlItemComponent rendering', () => {
  it('should render a button with its label and mark the selected one', () => {
    expect(itemElement(1).className).toBe('ids-segmented-control-item');
    expect(button(1).id).toBe(`${itemElement(1).id}-button`);
    expect(button(1).type).toBe('button');
    expect(button(1).textContent?.trim()).toBe('Grid');
    expect(button(0).className).toBe('ids-segmented-control-item-selected');
    expect(button(1).className).toBe('');
  });

  it.each([
    { name: 'an unselected item', setup: {}, index: 2, icons: ['map'] },
    { name: 'a selected item', setup: {}, index: 0, icons: ['done'] },
    { name: 'a selected icon-only item', setup: { control: new FormControl<unknown>('map') }, index: 2, icons: [
      'done',
      'map',
    ] },
    { name: 'a selected item without the active icon', setup: { showActiveIcon: false }, index: 0, icons: ['list'] },
  ])('should render the icons of $name', async({ setup, index, icons }) => {
    await createHost(setup);

    expect(iconNames(index)).toEqual(icons);
  });

  it('should be disabled by its own disabled input or by the segmented control', async() => {
    await set({ gridDisabled: true });
    expect(buttons().map((button) => button.disabled)).toEqual([
      false,
      true,
      false,
    ]);

    host.control.disable();
    await render();
    expect(buttons().every((button) => button.disabled)).toBe(true);
  });
});

describe('IdsSegmentedControlItemComponent selection', () => {
  it('should be preselected by the value of the segmented control', () => {
    expect(items().map((item) => item.selected())).toEqual([
      true,
      false,
      false,
    ]);
  });

  it('should emit a selecting change only when it is not selected in single-selection mode', async() => {
    button(0).click();
    await render();
    expect(host.change).toBeUndefined();

    host.control.setValue('grid');
    await render();
    button(0).click();
    await render();
    expect(host.change).toEqual(new IdsSegmentedControlItemChange(items()[0], true, 'list'));
  });

  it('should emit a toggling change on every click in multi-selection mode', async() => {
    await createHost({ multiSelect: true, control: new FormControl<unknown>(['list']) });

    button(0).click();
    await render();
    expect(host.change).toEqual(new IdsSegmentedControlItemChange(items()[0], false, 'list'));

    button(0).click();
    await render();
    expect(host.change?.selected).toBe(true);
  });

  it('should focus its button with the given options', () => {
    const focus = jest.spyOn(button(1), 'focus');

    items()[1].focus({ preventScroll: true });

    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(button(1));
  });
});

describe('IdsSegmentedControlItemComponent without a segmented control', () => {
  it('should throw, while falling back to an enabled item with the active icon', () => {
    const loneFixture = TestBed.createComponent(LoneItemHostComponent);
    const item: IdsSegmentedControlItemComponent = loneFixture.debugElement
      .query(By.directive(IdsSegmentedControlItemComponent)).componentInstance;

    expect(item['_parentOrSelfDisabled']()).toBeFalsy();
    expect(item['_showActiveIcon']()).toBe(true);
    expect(item['_role']()).toBe('radio');
    expect(item['_buttonName']()).toBeUndefined();
    expect(() => loneFixture.detectChanges())
      .toThrow('ids-segmented-control-item: component must be direct child of a segmented control');
  });
});

describe('IdsSegmentedControlItemComponent accessibility', () => {
  it('should be a radio in single-selection mode, with only the selected one in the tab order', () => {
    expect(buttons().map((button) => button.getAttribute('role'))).toEqual([
      'radio',
      'radio',
      'radio',
    ]);
    expect(buttons().map((button) => button.getAttribute('aria-checked'))).toEqual([
      'true',
      'false',
      'false',
    ]);
    expect(buttons().map((button) => button.tabIndex)).toEqual([
      0,
      -1,
      -1,
    ]);
    expect(button(0).hasAttribute('aria-pressed')).toBe(false);
    expect(button(0).getAttribute('name')).toBe('view');
  });

  it('should be a toggle button in multi-selection mode, with every item in the tab order', async() => {
    await createHost({ multiSelect: true, control: new FormControl<unknown>(['grid']) });

    expect(button(1).getAttribute('role')).toBe('button');
    expect(buttons().map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'false',
      'true',
      'false',
    ]);
    expect(buttons().map((button) => button.tabIndex)).toEqual([
      0,
      0,
      0,
    ]);
    expect(button(1).hasAttribute('aria-checked')).toBe(false);
    expect(button(1).getAttribute('name')).toBe('grid-name');
  });

  it('should be named by its label or by the aria-label and aria-labeledby inputs', async() => {
    expect(computeAccessibleName(button(1))).toBe('Grid');
    expect(computeAccessibleName(button(2))).toBe('Map');

    await set({ mapAriaLabelledBy: 'external-label' });
    expect(computeAccessibleName(button(2))).toBe('Satellite view');
  });

  it.each<[string, () => Promise<void>]>([
    [
      'in single-selection mode',
      render,
    ],
    [
      'in multi-selection mode',
      (): Promise<void> => createHost({ multiSelect: true, control: new FormControl<unknown>([
        'list',
        'map',
      ]) }),
    ],
    [
      'when disabled',
      (): Promise<void> => set({ gridDisabled: true }),
    ],
  ])('should have no axe violations %s', async(_name, setup) => {
    await setup();

    expect(await axe(element)).toHaveNoViolations();
  });
});
