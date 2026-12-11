import { IDS_SELECT_DEFAULT_CONFIG } from './select-defaults';
import { IdsSelectTriggerDirective } from './select-trigger.directive';
import { IdsSelectComponent } from './select.component';

import { Component, Provider, viewChild, viewChildren } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';
import {
  IdsErrorDefinitionDirective,
  IdsErrorMessageComponent,
  IdsFormFieldComponent,
  IdsLabelDirective,
  IdsOptionComponent,
  IdsOptionGroupComponent,
} from '@i-cell/ids-angular/forms';
import { IdsOverlayPanelComponent } from '@i-cell/ids-angular/overlay-panel';
import { axe } from 'jest-axe';

interface Fruit {
  value: string | null;
  label: string;
  disabled?: boolean;
}

const defaultFruits: Fruit[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
];

function withDisabled(...indexes: number[]): Fruit[] {
  return defaultFruits.map((fruit, index) => ({ ...fruit, disabled: indexes.includes(index) }));
}

const typeaheadDebounceInterval = 500;

type SortCompareFn = (a: IdsOptionComponent, b: IdsOptionComponent, options: Readonly<IdsOptionComponent[]>) => number;

@Component({
  imports: [
    ReactiveFormsModule,
    IdsFormFieldComponent,
    IdsLabelDirective,
    IdsSelectComponent,
    IdsSelectTriggerDirective,
    IdsOptionComponent,
    IdsErrorMessageComponent,
    IdsErrorDefinitionDirective,
  ],
  template: `
    <ids-form-field>
      <ids-label>Fruit</ids-label>
      <ids-select
        aria-label="Fruit"
        placeholder="Choose a fruit"
        ariaLabelClear="Clear"
        [aria-labelledby]="ariaLabelledby"
        [formControl]="control"
        [multiSelect]="multiSelect"
        [clearable]="clearable"
        [readonly]="readonly"
        [required]="required"
        [tabIndex]="tabIndex"
        [sortCompareFn]="sortCompareFn"
      >
        @if (customTrigger) {
          <ids-select-trigger>Custom {{ control.value }}</ids-select-trigger>
        }
        @for (fruit of fruits; track fruit.value) {
          <ids-option [value]="fruit.value" [disabled]="fruit.disabled ?? false">{{ fruit.label }}</ids-option>
        }
      </ids-select>
      <ids-error-message>
        <ids-error-def code="required">Fruit is required</ids-error-def>
      </ids-error-message>
    </ids-form-field>
  `,
})
class TestHostComponent {
  public select = viewChild.required(IdsSelectComponent);
  public options = viewChildren(IdsOptionComponent);
  public control = new FormControl<unknown>(null);
  public fruits: Fruit[] = [...defaultFruits];
  public multiSelect = false;
  public clearable = true;
  public readonly = false;
  public required = false;
  public customTrigger = false;
  public tabIndex = 0;
  public ariaLabelledby = '';
  public sortCompareFn?: SortCompareFn;
}

@Component({
  imports: [
    ReactiveFormsModule,
    IdsFormFieldComponent,
    IdsLabelDirective,
    IdsSelectComponent,
    IdsOptionComponent,
    IdsOptionGroupComponent,
  ],
  template: `
    <ids-form-field>
      <ids-label>Food</ids-label>
      <ids-select aria-label="Food" [formControl]="control">
        <ids-option-group label="Fruits">
          <ids-option value="apple">Apple</ids-option>
        </ids-option-group>
        <ids-option-group label="Vegetables">
          <ids-option value="carrot">Carrot</ids-option>
        </ids-option-group>
      </ids-select>
    </ids-form-field>
  `,
})
class GroupedHostComponent {
  public select = viewChild.required(IdsSelectComponent);
  public control = new FormControl<string | null>(null);
}

@Component({
  imports: [
    ReactiveFormsModule,
    IdsSelectComponent,
  ],
  providers: [
    {
      provide: IdsFormFieldComponent,
      useValue: null,
    },
  ],
  template: '<ids-select [formControl]="control" />',
})
class NoFormFieldHostComponent {
  public control = new FormControl(null);
}

let fixture: ComponentFixture<TestHostComponent>;
let host: TestHostComponent;
let element: HTMLElement;

async function configure(providers: Provider[] = []): Promise<void> {
  await TestBed.configureTestingModule({
    imports: [
      TestHostComponent,
      GroupedHostComponent,
      NoFormFieldHostComponent,
    ],
    providers,
  }).compileComponents();
}

async function renderFixture<T>(target: ComponentFixture<T>): Promise<void> {
  target.detectChanges();
  await target.whenStable();
  target.detectChanges();
}

async function render(): Promise<void> {
  await renderFixture(fixture);
}

async function set(props: Partial<TestHostComponent>): Promise<void> {
  Object.assign(host, props);
  await render();
}

async function setValue(value: unknown): Promise<void> {
  host.control.setValue(value);
  await render();
}

/** Some states, like the multiSelect mode or the initial options, can only be set before the first render. */
async function createHost(props: Partial<TestHostComponent> = {}): Promise<void> {
  fixture?.destroy();
  fixture = TestBed.createComponent(TestHostComponent);
  host = fixture.componentInstance;
  element = fixture.nativeElement as HTMLElement;
  await set(props);
}

async function createGroupedHost(open = false): Promise<GroupedHostComponent> {
  fixture.destroy();
  const groupedFixture = TestBed.createComponent(GroupedHostComponent);
  await renderFixture(groupedFixture);
  if (open) {
    groupedFixture.componentInstance.select().open();
    await renderFixture(groupedFixture);
  }
  return groupedFixture.componentInstance;
}

async function openPanel(): Promise<void> {
  host.select().open();
  await render();
}

async function disable(): Promise<void> {
  host.control.disable();
  await render();
}

function selectElement(): HTMLElement {
  return element.querySelector<HTMLElement>('ids-select')!;
}

function panel(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[role="listbox"]');
}

function optionElement(index: number): HTMLElement {
  return host.options()[index].getHostElement();
}

function clearButton(): HTMLButtonElement | null {
  return selectElement().querySelector<HTMLButtonElement>('ids-clear-value button');
}

function triggerText(): string {
  return selectElement().querySelector('.ids-select__value')!.textContent!.trim();
}

function activeOptionId(): string | null {
  return selectElement().getAttribute('aria-activedescendant');
}

/** The CDK key managers read the legacy `keyCode`, so it is set next to `key`. */
const keyCodes: Record<string, number> = {
  Tab: 9, Enter: 13, Escape: 27, ' ': 32, End: 35, Home: 36,
  ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, a: 65, b: 66,
};

/** Dispatches without rendering, because waiting for stability would also flush the pending typeahead. */
function dispatch(key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, keyCode: keyCodes[key], bubbles: true, cancelable: true, ...init });
  selectElement().dispatchEvent(event);
  return event;
}

async function press(key: string, init: KeyboardEventInit = {}): Promise<KeyboardEvent> {
  const event = dispatch(key, init);
  await render();
  return event;
}

/**
 * Known accessibility defects of the current implementation, disabled until they are fixed:
 * - aria-roles: the host uses the non-existent `select` role instead of `combobox`
 * - aria-allowed-attr: the combobox attributes are not allowed on the invalid role
 * - nested-interactive: the multiSelect options contain a focusable checkbox
 * `region` is disabled because the whole document (including the overlay container) is audited without landmarks.
 */
const disabledAxeRules = [
  'aria-roles',
  'aria-allowed-attr',
  'nested-interactive',
  'region',
];

async function expectNoAxeViolations(): Promise<void> {
  const rules = Object.fromEntries(disabledAxeRules.map((rule) => [
    rule,
    { enabled: false },
  ]));
  expect(await axe(document.body, { rules })).toHaveNoViolations();
}

beforeEach(async() => {
  await configure();
  await createHost();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('IdsSelectComponent rendering', () => {
  it('should render with the default configuration', () => {
    expect(Array.from(selectElement().classList)).toEqual(expect.arrayContaining([
      'ids-select',
      'ids-select-compact',
      'ids-select-surface',
      'ids-form-field-control',
    ]));
    expect(selectElement().classList).not.toContain('ids-select-disabled');
    expect(triggerText()).toBe('Choose a fruit');
    expect(selectElement().querySelector('ids-icon[fontIcon="chevron-down"]')).not.toBeNull();
    expect(clearButton()).toBeNull();
    expect(panel()).toBeNull();
  });

  it('should use a provided default configuration', async() => {
    TestBed.resetTestingModule();
    await configure([
      {
        provide: IDS_SELECT_DEFAULT_CONFIG,
        useValue: { clearable: true, typeaheadDebounceInterval },
      },
    ]);
    const grouped = await createGroupedHost();

    expect(grouped.select().clearable()).toBe(true);
    expect(grouped.select().typeaheadDebounceInterval()).toBe(typeaheadDebounceInterval);
  });

  it.each([
    { name: 'the selected option', props: {}, value: 'banana', text: 'Banana' },
    {
      name: 'the sorted selected options',
      props: { multiSelect: true },
      value: [
        'cherry',
        'apple',
      ],
      text: 'Apple, Cherry',
    },
    { name: 'the custom trigger', props: { customTrigger: true }, value: 'banana', text: 'Custom banana' },
  ])('should display $name', async({ props, value, text }) => {
    await createHost(props);
    await setValue(value);

    expect(triggerText()).toBe(text);
  });

  it('should show a labelled clear button when clearable, not readonly and has a value', async() => {
    await setValue('apple');
    expect(clearButton()?.getAttribute('aria-label')).toBe('Clear');

    await set({ readonly: true });
    expect(clearButton()).toBeNull();

    await set({ readonly: false, clearable: false });
    expect(clearButton()).toBeNull();
  });

  it('should throw outside of a form field', () => {
    const noFormFieldFixture = TestBed.createComponent(NoFormFieldHostComponent);

    expect(() => noFormFieldFixture.detectChanges()).toThrow('ids-select: Select must be in a form field');
  });
});

describe('IdsSelectComponent opening and closing', () => {
  it('should open on a trigger click with the chevron up and the overlay panel classes', async() => {
    selectElement().querySelector<HTMLElement>('.ids-select__trigger')!.click();
    await render();

    expect(host.select().isPanelOpen()).toBe(true);
    expect(panel()!.classList).toContain('ids-select-panel');
    expect(document.querySelector('.ids-select-overlay-panel')).not.toBeNull();
    expect(selectElement().querySelector('ids-icon[fontIcon="chevron-up"]')).not.toBeNull();
  });

  it.each([
    { name: 'the first option', setup: {}, value: null, active: 0 },
    { name: 'the first enabled option', setup: { fruits: withDisabled(0) }, value: null, active: 1 },
    { name: 'the selected option', setup: {}, value: 'cherry', active: 2 },
    { name: 'no option when every option is disabled', setup: { fruits: withDisabled(0, 1, 2) }, value: null, active: -1 },
  ])('should highlight $name when opened', async({ setup, value, active }) => {
    await set(setup);
    await setValue(value);
    await openPanel();

    expect(activeOptionId()).toBe(active === -1 ? null : host.options()[active].id());
  });

  it('should toggle the panel and mark the control touched on close', async() => {
    host.select().close();
    expect(host.control.touched).toBe(false);

    host.select().toggle();
    await render();
    expect(panel()).not.toBeNull();

    host.select().toggle();
    await render();
    expect(panel()).toBeNull();
    expect(host.control.touched).toBe(true);
  });

  it('should follow the overlay panel opening and closing', async() => {
    const overlayPanel = fixture.debugElement.query(By.directive(IdsOverlayPanelComponent)).componentInstance as IdsOverlayPanelComponent;
    overlayPanel.toggle();
    expect(host.select().isPanelOpen()).toBe(false);

    overlayPanel.toggle();
    await openPanel();
    overlayPanel.toggle();
    await render();
    expect(host.select().isPanelOpen()).toBe(false);
  });

  it('should focus and open on a container click', async() => {
    element.querySelector<HTMLElement>('.ids-form-field__field-wrapper__container')!.click();
    await render();

    expect(document.activeElement).toBe(selectElement());
    expect(panel()).not.toBeNull();
  });

  it.each<[string, () => Promise<void>]>([
    [
      'readonly',
      (): Promise<void> => set({ readonly: true }),
    ],
    [
      'disabled',
      disable,
    ],
    [
      'without options',
      (): Promise<void> => createHost({ fruits: [] }),
    ],
  ])('should not open when %s', async(_name, apply) => {
    await apply();

    await press('Enter');
    host.select().open();
    element.querySelector<HTMLElement>('.ids-form-field__field-wrapper__container')!.click();
    await render();

    expect(panel()).toBeNull();
  });
});

describe('IdsSelectComponent keyboard interaction with a closed panel', () => {
  it.each([
    'ArrowDown',
    'ArrowUp',
    'ArrowLeft',
    'ArrowRight',
    'Enter',
    ' ',
  ])('should open with "%s"', async(key) => {
    const event = await press(key);

    expect(event.defaultPrevented).toBe(true);
    expect(panel()).not.toBeNull();
  });

  it('should neither open nor select with modified, other or typeahead keys', async() => {
    await setValue('banana');
    await press('Enter', { ctrlKey: true });
    await press('Escape');
    await press('Home');
    await press('Tab');
    dispatch('b');
    await press(' ');

    expect(panel()).toBeNull();
    expect(host.control.value).toBe('banana');
  });

  it('should ignore the navigation keys in multiSelect mode', async() => {
    await createHost({ multiSelect: true });
    await press('Home');

    expect(panel()).toBeNull();
    expect(host.control.value).toBeNull();
  });
});

describe('IdsSelectComponent keyboard interaction with an open panel', () => {
  beforeEach(async() => {
    await openPanel();
  });

  it('should move the active option', async() => {
    await press('ArrowDown');
    expect(activeOptionId()).toBe(host.options()[1].id());

    await press('Home');
    expect(activeOptionId()).toBe(host.options()[0].id());
  });

  it.each([
    'ArrowUp',
    'ArrowDown',
  ])('should close with "Alt+%s"', async(key) => {
    const event = await press(key, { altKey: true });

    expect(event.defaultPrevented).toBe(true);
    expect(panel()).toBeNull();
  });

  it.each([
    'Enter',
    ' ',
    'Tab',
  ])('should select the active option and close with "%s"', async(key) => {
    await press('ArrowDown');
    await press(key);

    expect(host.control.value).toBe('banana');
    expect(triggerText()).toBe('Banana');
    expect(panel()).toBeNull();
  });

  it('should not select with modified keys, while typing or without an active option', async() => {
    await press('Enter', { ctrlKey: true });
    await press('a', { ctrlKey: true });
    dispatch('b');
    await press('Enter');
    expect(host.control.value).toBeNull();

    host.select().close();
    await set({ fruits: withDisabled(0, 1, 2) });
    await openPanel();
    await press('Enter');
    await press('Tab');
    expect(host.control.value).toBeNull();
    expect(panel()).toBeNull();
  });

  it('should keep working when the options are removed while open', async() => {
    await set({ fruits: [] });

    await expect(press('ArrowDown')).resolves.toBeDefined();
    expect(host.control.value).toBeNull();
  });

  it('should scroll the active option into view', async() => {
    const optionHeight = 40;
    jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(optionHeight);
    jest.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function(this: HTMLElement) {
      return host.options().findIndex((option) => option.getHostElement() === this) * optionHeight;
    });

    await press('End');
    expect(panel()!.scrollTop).toBe(optionHeight * 2);

    await press('Home');
    expect(panel()!.scrollTop).toBe(0);
  });

  describe('in multiSelect mode', () => {
    beforeEach(async() => {
      await createHost({ multiSelect: true, fruits: withDisabled(2) });
      await openPanel();
    });

    it('should toggle every enabled option with Ctrl+A', async() => {
      await press('a', { ctrlKey: true });
      expect(host.control.value).toEqual([
        'apple',
        'banana',
      ]);

      await press('a', { ctrlKey: true });
      expect(host.control.value).toEqual([]);
    });

    it('should extend the selection with Shift+Arrow until the last option', async() => {
      await press('ArrowDown', { shiftKey: true });
      expect(host.control.value).toEqual(['banana']);

      await press('End');
      await press('ArrowDown', { shiftKey: true });
      expect(host.control.value).toEqual(['banana']);
    });

    it('should close without selecting when tabbing out', async() => {
      await press('Tab');

      expect(host.control.value).toBeNull();
      expect(panel()).toBeNull();
    });
  });
});

describe('IdsSelectComponent selection', () => {
  it('should select a clicked option, update the control, close and focus the select', async() => {
    await openPanel();
    optionElement(1).click();
    await render();

    expect(host.control.value).toBe('banana');
    expect(host.control.touched).toBe(true);
    expect(host.select().selected).toBe(host.options()[1]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(selectElement());

    await openPanel();
    optionElement(1).click();
    await render();

    expect(host.control.value).toBe('banana');
    expect(panel()).toBeNull();
  });

  it('should select via interaction without an open panel', async() => {
    host.options()[2].selectViaInteraction();
    await render();

    expect(host.control.value).toBe('cherry');
    expect(panel()).toBeNull();
  });

  it('should toggle multiple options with clicks and keep the panel open', async() => {
    await createHost({ multiSelect: true });
    await openPanel();
    optionElement(2).click();
    optionElement(0).click();
    optionElement(1).click();
    optionElement(1).click();
    await render();

    expect(host.control.value).toEqual(expect.arrayContaining([
      'apple',
      'cherry',
    ]));
    expect(host.select().selected).toHaveLength(2);
    expect(panel()).not.toBeNull();
    expect(document.activeElement).toBe(selectElement());
  });

  it.each([
    { name: 'single', multiSelect: false, value: 'apple', cleared: undefined },
    { name: 'multiSelect', multiSelect: true, value: ['apple'], cleared: [] },
  ])('should clear the $name selection with the clear button', async({ multiSelect, value, cleared }) => {
    await createHost({ multiSelect });
    await setValue(value);

    clearButton()!.click();
    await render();

    expect(host.control.value).toEqual(cleared);
    expect(triggerText()).toBe('Choose a fruit');
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(selectElement());
  });

  it.each([
    'Enter',
    ' ',
  ])('should clear without opening with "%s" on the clear button', async(key) => {
    await setValue('apple');

    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    clearButton()!.dispatchEvent(event);
    await render();

    expect(event.defaultPrevented).toBe(true);
    expect(host.control.value).toBeUndefined();
    expect(panel()).toBeNull();
  });

  it.each<[string, () => Promise<void>]>([
    [
      'readonly',
      (): Promise<void> => set({ readonly: true }),
    ],
    [
      'disabled',
      disable,
    ],
  ])('should not clear when %s', async(_name, apply) => {
    await setValue('apple');
    await apply();

    host.select().clear();

    expect(host.control.value).toBe('apple');
  });
});

describe('IdsSelectComponent form control integration', () => {
  it('should display the written value and select its option', async() => {
    await setValue('banana');
    expect(host.options()[1].selected()).toBe(true);

    await setValue(null);
    expect(host.options().some((option) => option.selected())).toBe(false);
    expect(host.select().selected).toBeUndefined();
  });

  it('should keep the active option when an unknown value is written while open', async() => {
    await openPanel();
    await setValue('kiwi');

    expect(activeOptionId()).toBe(host.options()[0].id());
  });

  it('should select the written value once the options are rendered', async() => {
    await createHost({ fruits: [] });
    await setValue('cherry');
    await set({ fruits: [...defaultFruits] });

    expect(host.options()[2].selected()).toBe(true);
    expect(triggerText()).toBe('Cherry');
  });

  it('should display an empty value when the selected option is no longer rendered', async() => {
    await setValue('apple');
    await set({ fruits: [] });

    expect(triggerText()).toBe('');
  });

  it('should keep the selection when the options change', async() => {
    await setValue('apple');
    await set({ fruits: [
      ...defaultFruits,
      { value: 'kiwi', label: 'Kiwi' },
    ] });

    expect(host.options()[0].selected()).toBe(true);
  });

  it('should treat values as different and warn when valueCompareFn throws', async() => {
    const warn = jest.spyOn(console, 'warn').mockImplementation();
    jest.spyOn(host.select(), 'valueCompareFn').mockReturnValue(() => {
      throw new Error('compare failed');
    });
    await setValue('apple');

    expect(host.select().selected).toBeUndefined();
    expect(warn).toHaveBeenCalled();
  });

  it('should mark the control touched on blur unless disabled or open', async() => {
    await openPanel();
    selectElement().dispatchEvent(new Event('blur'));
    expect(host.control.touched).toBe(false);

    host.select().isPanelOpen.set(false);
    selectElement().dispatchEvent(new Event('blur'));
    expect(host.control.touched).toBe(true);

    host.control.markAsUntouched();
    await disable();
    selectElement().dispatchEvent(new Event('blur'));
    expect(host.control.touched).toBe(false);
  });

  it('should skip the control subscriptions without a control', async() => {
    const select = host.select();
    select.ngControl.set(null);
    select.ngOnInit();
    select.ngAfterViewInit();
    await fixture.whenStable();

    expect(select.hasErrorState()).toBe(false);
  });
});

describe('IdsSelectComponent multiSelect values and preselection', () => {
  it.each([
    {
      name: 'in the option order',
      sortCompareFn: undefined,
      expected: [
        'apple',
        'cherry',
      ],
    },
    {
      name: 'with the sortCompareFn',
      sortCompareFn: ((a, b, options) => options.indexOf(b) - options.indexOf(a)) as SortCompareFn,
      expected: [
        'cherry',
        'apple',
      ],
    },
  ])('should sort the written values $name', async({ sortCompareFn, expected }) => {
    await createHost({ multiSelect: true, sortCompareFn });
    await setValue([
      'cherry',
      'apple',
    ]);

    expect((host.select().selected as IdsOptionComponent[]).map((option) => option.value())).toEqual(expected);
  });

  it('should write values in multiSelect mode and reject non-array values', async() => {
    await createHost({ multiSelect: true });
    await setValue([
      'cherry',
      'apple',
      'apple',
    ]);
    expect(host.select().selected).toEqual([
      host.options()[0],
      host.options()[2],
    ]);

    await setValue(null);
    expect(host.select().selected).toEqual([]);

    expect(() => host.select().writeValue('apple')).toThrow('ids-select: value must be an array in multiple-selection mode');
  });

  it.each([
    { name: 'without a written value', multiSelect: false, raw: undefined, option: 'apple', expected: false },
    { name: 'for the written value', multiSelect: false, raw: 'apple', option: 'apple', expected: true },
    { name: 'for a value in the written array', multiSelect: true, raw: ['apple'], option: 'apple', expected: true },
    { name: 'for a null option value', multiSelect: true, raw: [null], option: null, expected: false },
    { name: 'for a non-array value in multiSelect mode', multiSelect: true, raw: 'apple', option: 'apple', expected: true },
  ])('should tell whether an option is preselected $name', async({ multiSelect, raw, option, expected }) => {
    await createHost({ multiSelect, fruits: [] });
    host.select().writeValue(raw);

    expect(host.select().isOptionPreSelectedByValue(option)).toBe(expected);
  });

  it('should preselect options rendered after the value is written', async() => {
    await createHost({ multiSelect: true, fruits: [] });
    await setValue(['banana']);
    await set({ fruits: [...defaultFruits] });

    expect(host.options()[1].selected()).toBe(true);
  });
});

describe('IdsSelectComponent accessibility', () => {
  it('should expose a collapsed listbox popup', () => {
    expect(selectElement().getAttribute('aria-haspopup')).toBe('listbox');
    expect(selectElement().getAttribute('aria-autocomplete')).toBe('none');
    expect(selectElement().getAttribute('aria-expanded')).toBe('false');
    expect(selectElement().getAttribute('aria-label')).toBe('Fruit');
    expect(selectElement().getAttribute('tabindex')).toBe('0');
    expect(selectElement().getAttribute('aria-required')).toBe('false');
    expect(selectElement().getAttribute('aria-disabled')).toBe('false');
    expect(selectElement().getAttribute('aria-invalid')).toBe('false');
    expect(selectElement().hasAttribute('aria-controls')).toBe(false);
    expect(selectElement().hasAttribute('aria-owns')).toBe(false);
    expect(selectElement().hasAttribute('aria-labelledby')).toBe(false);
    expect(activeOptionId()).toBeNull();
  });

  it('should expose the expanded state, the listbox and the active option', async() => {
    await set({ ariaLabelledby: 'fruit-label' });
    await openPanel();
    const panelId = `${host.select().id()}-panel`;

    expect(selectElement().getAttribute('aria-expanded')).toBe('true');
    expect(selectElement().getAttribute('aria-controls')).toBe(panelId);
    expect(selectElement().getAttribute('aria-owns')).toBe(panelId);
    expect(selectElement().getAttribute('aria-labelledby')).toBe('fruit-label');
    expect(activeOptionId()).toBe(host.options()[0].id());
    expect(panel()!.id).toBe(panelId);
    expect(panel()!.getAttribute('aria-label')).toBe('Fruit');
    expect(panel()!.getAttribute('aria-labelledby')).toBe('fruit-label');
    expect(panel()!.getAttribute('aria-multiselectable')).toBe('false');
    expect(optionElement(0).getAttribute('role')).toBe('option');
    expect(optionElement(0).getAttribute('aria-selected')).toBe('false');
  });

  it('should use a custom tab index and leave the tab order when disabled', async() => {
    await set({ tabIndex: 2 });
    expect(selectElement().getAttribute('tabindex')).toBe('2');

    await setValue('apple');
    await disable();
    expect(selectElement().getAttribute('tabindex')).toBe('-1');
    expect(selectElement().getAttribute('aria-disabled')).toBe('true');
    expect(selectElement().classList).toContain('ids-select-disabled');
    expect(clearButton()!.disabled).toBe(true);
  });

  it('should expose the readonly, required and invalid states', async() => {
    host.control.setValidators(Validators.required);
    host.control.markAsTouched();
    host.control.updateValueAndValidity();
    await set({ readonly: true, required: true });

    expect(selectElement().classList).toContain('ids-select-readonly');
    expect(selectElement().getAttribute('aria-required')).toBe('true');
    expect(selectElement().getAttribute('aria-invalid')).toBe('true');
    expect(element.textContent).toContain('Fruit is required');
  });

  it('should label the option groups and scroll to the top for the first grouped option', async() => {
    await createGroupedHost(true);

    const group = document.querySelector<HTMLElement>('ids-option-group')!;
    expect(group.getAttribute('role')).toBe('group');
    expect(document.getElementById(group.getAttribute('aria-labelledby')!)!.textContent).toContain('Fruits');
    expect(panel()!.scrollTop).toBe(0);
  });

  it.each<[string, () => Promise<void>]>([
    [
      'by default',
      (): Promise<void> => render(),
    ],
    [
      'with an open panel',
      openPanel,
    ],
    [
      'with a multiSelect selection',
      async(): Promise<void> => {
        await createHost({ multiSelect: true }); await setValue(['apple']); await openPanel();
      },
    ],
    [
      'with a clear button',
      (): Promise<void> => setValue('apple'),
    ],
    [
      'when disabled',
      disable,
    ],
    [
      'when invalid',
      (): Promise<void> => {
        host.control.setValidators(Validators.required); host.control.markAsTouched(); return setValue(null);
      },
    ],
    [
      'with open option groups',
      async(): Promise<void> => {
        await createGroupedHost(true);
      },
    ],
  ])('should have no axe violations %s', async(_name, setup) => {
    await setup();

    await expectNoAxeViolations();
  });
});
