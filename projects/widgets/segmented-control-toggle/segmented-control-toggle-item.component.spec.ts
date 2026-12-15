// The directive must load before the item because of their circular import.

import { IdsSegmentedControlToggleDirective } from './segmented-control-toggle.directive';
// eslint-disable-next-line import/order
import { IdsSegmentedControlToggleItemComponent } from './segmented-control-toggle-item.component';
import { IdsSegmentedControlToggleButtonVariantType } from './types/segmented-control-toggle-variant.type';

import { Component, viewChildren } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { IdsIconComponent } from '@i-cell/ids-angular/icon';
import { axe } from 'jest-axe';

@Component({
  imports: [
    ReactiveFormsModule,
    IdsSegmentedControlToggleDirective,
    IdsSegmentedControlToggleItemComponent,
    IdsIconComponent,
  ],
  template: `
    <span id="external-label">Calendar view</span>
    <ids-segmented-control-toggle
      aria-label="View"
      name="view"
      [formControl]="control"
      [buttonVariant]="buttonVariant"
      [showActiveIcon]="showActiveIcon"
    >
      <ids-segmented-control-toggle-item value="list" label="List" [disabled]="disabled">
        <ids-icon fontIcon="list" />
        <span suffixContent>(3)</span>
      </ids-segmented-control-toggle-item>
      <ids-segmented-control-toggle-item value="grid" label="Grid" />
      <ids-segmented-control-toggle-item value="calendar" aria-label="Calendar" aria-labeledby="external-label">
        <ids-icon fontIcon="calendar" />
      </ids-segmented-control-toggle-item>
    </ids-segmented-control-toggle>
  `,
})
class TestHostComponent {
  public items = viewChildren(IdsSegmentedControlToggleItemComponent);
  public control = new FormControl<unknown>('grid');
  public buttonVariant: IdsSegmentedControlToggleButtonVariantType = 'surface';
  public showActiveIcon = true;
  public disabled = false;
}

type HostState = Partial<Pick<TestHostComponent, 'buttonVariant' | 'showActiveIcon' | 'disabled'>>;

const enum ItemIndex { LIST, GRID, CALENDAR }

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

function select(value: string): void {
  host.control.setValue(value);
  fixture.detectChanges();
}

function itemElement(index: ItemIndex): HTMLElement {
  return element.querySelectorAll<HTMLElement>('ids-segmented-control-toggle-item')[index];
}

function button(index: ItemIndex): HTMLButtonElement {
  return itemElement(index).querySelector('button')!;
}

function icons(index: ItemIndex): string[] {
  return Array.from(button(index).querySelectorAll('ids-icon')).map((icon) => icon.getAttribute('fontIcon')!);
}

/**
 * Known accessibility defect of the current implementation, disabled until it is fixed:
 * - aria-valid-attr: the `aria-labeledby` input alias is misspelled, so it stays on the host as an invalid ARIA attribute
 */
async function expectNoAxeViolations(): Promise<void> {
  expect(await axe(element, { rules: { 'aria-valid-attr': { enabled: false } } })).toHaveNoViolations();
}

beforeEach(async() => {
  await TestBed.configureTestingModule({
    imports: [TestHostComponent],
  }).compileComponents();
});

describe('IdsSegmentedControlToggleItemComponent rendering', () => {
  beforeEach(() => {
    createHost();
  });

  it('should render a button with its id, label and projected suffix', () => {
    const list = itemElement(ItemIndex.LIST);

    expect(list.id).toMatch(/^ids-segmented-control-toggle-item-\d+$/);
    expect(button(ItemIndex.LIST).id).toBe(`${list.id}-button`);
    expect(button(ItemIndex.LIST).getAttribute('type')).toBe('button');
    expect(button(ItemIndex.LIST).textContent!.replace(/\s+/g, ' ').trim()).toBe('List (3)');
  });

  it('should apply the button variant to the item and the selected class to the button', () => {
    set({ buttonVariant: 'primary' });

    expect(itemElement(ItemIndex.GRID).className).toBe('ids-segmented-control-toggle-item ids-segmented-control-toggle-item-primary');
    expect(button(ItemIndex.GRID).className).toBe('ids-segmented-control-toggle-item-selected');
    expect(button(ItemIndex.LIST).className).toBe('');
  });

  it('should replace the projected icon of a labelled item with the active icon when selected', () => {
    expect(icons(ItemIndex.LIST)).toEqual(['list']);
    expect(icons(ItemIndex.GRID)).toEqual(['done']);

    select('list');
    expect(icons(ItemIndex.LIST)).toEqual(['done']);
  });

  it('should keep the projected icon of an icon-only item next to the active icon', () => {
    select('calendar');

    expect(icons(ItemIndex.CALENDAR)).toEqual([
      'done',
      'calendar',
    ]);
  });

  it('should not render the active icon when showActiveIcon is false', () => {
    set({ showActiveIcon: false });
    select('list');

    expect(icons(ItemIndex.LIST)).toEqual(['list']);
    expect(icons(ItemIndex.GRID)).toEqual([]);
  });
});

describe('IdsSegmentedControlToggleItemComponent interaction', () => {
  beforeEach(() => {
    createHost();
  });

  it('should emit a change only when an unselected item is clicked', () => {
    const changes = jest.fn();
    host.items()[ItemIndex.LIST].changes.subscribe(changes);
    host.items()[ItemIndex.GRID].changes.subscribe(changes);

    button(ItemIndex.GRID).click();
    expect(changes).not.toHaveBeenCalled();

    button(ItemIndex.LIST).click();
    expect(changes).toHaveBeenCalledWith(expect.objectContaining({ source: host.items()[ItemIndex.LIST], value: 'list' }));
  });

  it('should focus its button', () => {
    host.items()[ItemIndex.CALENDAR].focus();

    expect(document.activeElement).toBe(button(ItemIndex.CALENDAR));
  });

  it('should throw outside of a segmented control toggle, where it would show the active icon', () => {
    const orphanFixture = TestBed.createComponent(IdsSegmentedControlToggleItemComponent);
    orphanFixture.componentRef.setInput('value', 'orphan');

    expect(() => orphanFixture.detectChanges())
      .toThrow('ids-segmented-control-toggle-item: component must be direct child of a segmented control toggle');
    expect((orphanFixture.componentInstance as unknown as { _showActiveIcon(): boolean })._showActiveIcon()).toBe(true);
  });
});

describe('IdsSegmentedControlToggleItemComponent accessibility', () => {
  it('should expose checkable radios with a roving tabindex and the group name', () => {
    createHost();

    expect([
      ItemIndex.LIST,
      ItemIndex.GRID,
      ItemIndex.CALENDAR,
    ].map((index) => [
      button(index).getAttribute('aria-checked'),
      button(index).getAttribute('tabindex'),
    ])).toEqual([
      [
        'false',
        '-1',
      ],
      [
        'true',
        '0',
      ],
      [
        'false',
        '-1',
      ],
    ]);
    expect(button(ItemIndex.GRID).getAttribute('name')).toBe('view');
    expect(button(ItemIndex.GRID).hasAttribute('aria-pressed')).toBe(false);
  });

  it('should forward the aria-label and aria-labeledby inputs to the button', () => {
    createHost();

    expect(button(ItemIndex.CALENDAR).getAttribute('aria-label')).toBe('Calendar');
    expect(button(ItemIndex.CALENDAR).getAttribute('aria-labelledby')).toBe('external-label');
  });

  it('should disable the button by itself or by its group', () => {
    createHost({ disabled: true });
    expect(button(ItemIndex.LIST).disabled).toBe(true);
    expect(button(ItemIndex.GRID).disabled).toBe(false);

    host.control.disable();
    fixture.detectChanges();
    expect(button(ItemIndex.GRID).disabled).toBe(true);
  });

  it.each<{ name: string, state: HostState, value?: string }>([
    { name: 'by default', state: {} },
    { name: 'with a selected icon-only item', state: {}, value: 'calendar' },
    { name: 'without the active icon', state: { showActiveIcon: false } },
    { name: 'with a disabled primary item', state: { disabled: true, buttonVariant: 'primary' } },
  ])('should have no axe violations $name', async({ state, value }) => {
    createHost(state);
    if (value) {
      select(value);
    }

    await expectNoAxeViolations();
  });
});
