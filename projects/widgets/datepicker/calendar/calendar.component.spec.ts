/* eslint-disable no-magic-numbers -- the specs are driven by concrete dates, row and cell counts */
import { IdsCalendarComponent } from './calendar.component';

import { IdsDatepickerIntl } from '../datepicker-intl';
import { IdsDatepickerViewType } from '../types/datepicker-view';

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IdsSizeType } from '@i-cell/ids-angular/core';
import { IdsOverlayPanelAppearanceType } from '@i-cell/ids-angular/overlay-panel';
import { axe } from 'jest-axe';

interface CalendarInputs {
  value: Date | null;
  size: IdsSizeType;
  view: IdsDatepickerViewType;
  appearance: IdsOverlayPanelAppearanceType;
  min: Date | null;
  max: Date | null;
  allowAdjacentMonthSelection: boolean;
  yearsPerPage: number;
}

/** Creates a local date at midnight from an ISO date (`yyyy-mm-dd`) */
function date(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00`);
}

/** Every spec runs on this day, so the today markers and the year pages are stable */
const today = new Date('2026-10-20T10:00:00');

const defaultInputs: CalendarInputs = {
  value: date('2026-10-15'),
  size: 'comfortable',
  view: 'day',
  appearance: 'filled',
  min: null,
  max: null,
  allowAdjacentMonthSelection: true,
  yearsPerPage: 24,
};

let fixture: ComponentFixture<IdsCalendarComponent>;
let element: HTMLElement;
let intl: IdsDatepickerIntl;

async function render(): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
}

async function set(inputs: Partial<CalendarInputs>): Promise<void> {
  Object.entries(inputs).forEach(([
    name,
    value,
  ]) => fixture.componentRef.setInput(name, value));
  await render();
}

async function createCalendar(inputs: Partial<CalendarInputs> = {}): Promise<void> {
  fixture = TestBed.createComponent(IdsCalendarComponent);
  element = fixture.nativeElement as HTMLElement;
  await set({ ...defaultInputs, ...inputs });
}

function grid(): HTMLElement {
  return element.querySelector<HTMLElement>('[role="grid"]')!;
}

function rows(): HTMLElement[] {
  return Array.from(grid().children) as HTMLElement[];
}

function cellRoles(row: HTMLElement): string[] {
  return Array.from(row.children).map((cell) => cell.getAttribute('role') ?? '');
}

function gridcells(): HTMLElement[] {
  return Array.from(grid().querySelectorAll<HTMLElement>('[role="gridcell"]'));
}

function selectedCells(): HTMLElement[] {
  return gridcells().filter((cell) => cell.getAttribute('aria-selected') === 'true');
}

function currentCells(): HTMLElement[] {
  return Array.from(grid().querySelectorAll<HTMLElement>('[aria-current]'));
}

/** The gridcell with the given text, ignoring the days of the adjacent months */
function cell(text: string): HTMLElement {
  return gridcells().find((gridcell) => (
    gridcell.textContent!.trim() === text && !gridcell.querySelector('.ids-calendar-button-not-current-month')
  ))!;
}

/** A calendar button by its accessible name: the aria-label of the days and months, the text of the years */
function button(name: string): HTMLButtonElement {
  return grid().querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)
    ?? Array.from(grid().querySelectorAll<HTMLButtonElement>('button')).find((gridButton) => gridButton.textContent!.trim() === name)!;
}

function buttonName(gridButton: HTMLButtonElement): string {
  return gridButton.getAttribute('aria-label') ?? gridButton.textContent!.trim();
}

function focusedButton(): HTMLButtonElement {
  return grid().querySelector<HTMLButtonElement>('button[tabindex="0"]')!;
}

function headerButton(position: 'prev' | 'switch' | 'next'): HTMLButtonElement {
  const index = { prev: 0, switch: 1, next: 2 }[position];
  return element.querySelectorAll<HTMLButtonElement>('.ids-calendar__header > button')[index];
}

function liveRegion(): HTMLElement {
  return element.querySelector<HTMLElement>('[aria-live]')!;
}

async function click(target: HTMLElement): Promise<void> {
  target.click();
  await render();
}

async function press(code: string, init: KeyboardEventInit = {}): Promise<void> {
  focusedButton().dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, ...init }));
  await render();
}

async function changeIntl(change: () => void): Promise<void> {
  change();
  intl.changes.next();
  await render();
}

/**
 * Known accessibility defects of the current implementation, disabled until they are fixed:
 * `region` is disabled because the whole document is audited and the calendar is rendered without landmarks.
 */
const disabledAxeRules = ['region'];

async function expectNoAxeViolations(): Promise<void> {
  const rules = Object.fromEntries(disabledAxeRules.map((rule) => [
    rule,
    { enabled: false },
  ]));
  expect(await axe(document.body, { rules })).toHaveNoViolations();
}

beforeEach(() => {
  jest.useFakeTimers({
    now: today,
    doNotFake: [
      'nextTick',
      'setImmediate',
      'clearImmediate',
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
      'queueMicrotask',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'requestIdleCallback',
      'cancelIdleCallback',
      'performance',
      'hrtime',
    ],
  });
  intl = TestBed.inject(IdsDatepickerIntl);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  // The calendar overwrites the id of the TestBed root element, so the TestBed teardown cannot find and remove it
  element?.remove();
});

describe('IdsCalendarComponent rendering', () => {
  it('should render the header and the size and appearance classes', async() => {
    await createCalendar();

    expect(Array.from(element.classList)).toEqual(expect.arrayContaining([
      'ids-calendar-surface',
      'ids-calendar-comfortable',
      'ids-calendar-filled',
    ]));
    expect(headerButton('switch').textContent!.trim()).toBe('October 2026');
    expect(headerButton('switch').classList).toContain('ids-button-comfortable');

    await set({ size: 'dense' });

    expect(element.classList).toContain('ids-calendar-dense');
    expect(headerButton('switch').classList).toContain('ids-button-compact');
  });

  it('should focus today when there is no value', async() => {
    await createCalendar({ value: null });

    expect(buttonName(focusedButton())).toBe('20 October 2026');
    expect(selectedCells().length).toBe(0);
  });
});

describe('IdsCalendarComponent paging', () => {
  /** The page buttons and a disabled and an enabled cell of a view limited by a date range */
  interface LimitCase {
    view: IdsDatepickerViewType;
    min: string;
    max: string | null;
    prev: boolean;
    next: boolean;
    disabled: string | null;
    enabled: string | null;
  }

  it.each([
    { view: 'day' as const, next: 'November 2026', prev: 'September 2026' },
    { view: 'month' as const, next: '2027', prev: '2025' },
    { view: 'year' as const, next: '2040 - 2063', prev: '1992 - 2015' },
  ])('should page the $view view with the header buttons', async({ view, next, prev }) => {
    await createCalendar({ view });

    await click(headerButton('next'));
    expect(grid().getAttribute('aria-label')).toBe(next);

    await click(headerButton('prev'));
    await click(headerButton('prev'));
    expect(grid().getAttribute('aria-label')).toBe(prev);
  });

  it.each<LimitCase>([
    { view: 'day', min: '2026-10-10', max: '2026-10-20', prev: false, next: false, disabled: '9 October 2026', enabled: '10 October 2026' },
    { view: 'day', min: '2026-09-15', max: '2026-11-15', prev: true, next: true, disabled: null, enabled: '28 September 2026' },
    { view: 'day', min: '2026-11-01', max: '2026-09-01', prev: false, next: false, disabled: '1 November 2026', enabled: null },
    { view: 'month', min: '2026-03-15', max: '2026-10-15', prev: false, next: false, disabled: 'February 2026', enabled: 'March 2026' },
    { view: 'month', min: '2025-06-01', max: '2027-06-01', prev: true, next: true, disabled: null, enabled: 'January 2026' },
    { view: 'year', min: '2020-01-01', max: '2030-12-31', prev: false, next: false, disabled: '2019', enabled: '2020' },
    { view: 'year', min: '2000-01-01', max: '2050-01-01', prev: true, next: true, disabled: null, enabled: '2003' },
    { view: 'year', min: '2020-01-01', max: null, prev: false, next: true, disabled: null, enabled: '2043' },
  ])('should limit the $view view between $min and $max', async({ view, min, max, prev, next, disabled, enabled }) => {
    await createCalendar({ view, min: date(min), max: max ? date(max) : null });

    expect(headerButton('prev').disabled).toBe(!prev);
    expect(headerButton('next').disabled).toBe(!next);
    if (disabled) {
      expect(button(disabled).disabled).toBe(true);
    }
    if (enabled) {
      expect(button(enabled).disabled).toBe(false);
    }
  });

  it('should disable the days of the adjacent months when their selection is not allowed', async() => {
    await createCalendar({ allowAdjacentMonthSelection: false });

    expect(button('30 September 2026').disabled).toBe(true);
    expect(button('1 November 2026').disabled).toBe(true);
    expect(button('31 October 2026').disabled).toBe(false);
  });
});

describe('IdsCalendarComponent keyboard navigation', () => {
  it.each([
    { view: 'day' as const, key: 'ArrowUp', init: {}, focused: '8 October 2026' },
    { view: 'day' as const, key: 'ArrowDown', init: {}, focused: '22 October 2026' },
    { view: 'day' as const, key: 'ArrowLeft', init: {}, focused: '14 October 2026' },
    { view: 'day' as const, key: 'ArrowRight', init: {}, focused: '16 October 2026' },
    { view: 'day' as const, key: 'Home', init: {}, focused: '12 October 2026' },
    { view: 'day' as const, key: 'End', init: {}, focused: '18 October 2026' },
    { view: 'day' as const, key: 'PageUp', init: {}, focused: '15 September 2026' },
    { view: 'day' as const, key: 'PageDown', init: {}, focused: '15 November 2026' },
    { view: 'day' as const, key: 'PageUp', init: { shiftKey: true }, focused: '15 October 2025' },
    { view: 'day' as const, key: 'PageDown', init: { shiftKey: true }, focused: '15 October 2027' },
    { view: 'day' as const, key: 'PageUp', init: { shiftKey: true, ctrlKey: true }, focused: '15 September 2026' },
    { view: 'day' as const, key: 'PageUp', init: { shiftKey: true, altKey: true }, focused: '15 September 2026' },
    { view: 'day' as const, key: 'PageUp', init: { shiftKey: true, metaKey: true }, focused: '15 September 2026' },
    { view: 'day' as const, key: 'Tab', init: {}, focused: '15 October 2026' },
    { view: 'month' as const, key: 'ArrowUp', init: {}, focused: 'June 2026' },
    { view: 'month' as const, key: 'ArrowDown', init: {}, focused: 'February 2027' },
    { view: 'month' as const, key: 'ArrowLeft', init: {}, focused: 'September 2026' },
    { view: 'month' as const, key: 'ArrowRight', init: {}, focused: 'November 2026' },
    { view: 'month' as const, key: 'Home', init: {}, focused: 'January 2026' },
    { view: 'month' as const, key: 'End', init: {}, focused: 'December 2026' },
    { view: 'month' as const, key: 'PageUp', init: {}, focused: 'October 2025' },
    { view: 'month' as const, key: 'PageDown', init: {}, focused: 'October 2027' },
    { view: 'month' as const, key: 'Tab', init: {}, focused: 'October 2026' },
    { view: 'year' as const, key: 'ArrowUp', init: {}, focused: '2022' },
    { view: 'year' as const, key: 'ArrowDown', init: {}, focused: '2030' },
    { view: 'year' as const, key: 'ArrowLeft', init: {}, focused: '2025' },
    { view: 'year' as const, key: 'ArrowRight', init: {}, focused: '2027' },
    { view: 'year' as const, key: 'Home', init: {}, focused: '2016' },
    { view: 'year' as const, key: 'End', init: {}, focused: '2039' },
    { view: 'year' as const, key: 'PageUp', init: {}, focused: '2002' },
    { view: 'year' as const, key: 'PageDown', init: {}, focused: '2050' },
    { view: 'year' as const, key: 'Tab', init: {}, focused: '2026' },
  ])('should move the focus in the $view view with $key $init', async({ view, key, init, focused }) => {
    await createCalendar({ view });

    await press(key, init);

    expect(buttonName(focusedButton())).toBe(focused);
  });

  it('should keep the focus between the date limits, even when they change', async() => {
    await createCalendar({ min: date('2026-10-10'), max: date('2026-10-20') });

    await press('PageUp');
    expect(buttonName(focusedButton())).toBe('10 October 2026');

    await press('PageDown');
    expect(buttonName(focusedButton())).toBe('20 October 2026');

    await set({ max: date('2026-10-17') });
    expect(buttonName(focusedButton())).toBe('17 October 2026');
  });
});

describe('IdsCalendarComponent selection', () => {
  it('should emit the year, the month and the day selected on the way from the year view, within the date limits', async() => {
    await createCalendar({ view: 'year', min: date('2027-03-20') });
    const instance = fixture.componentInstance;
    const yearSelected = jest.fn();
    const monthSelected = jest.fn();
    const selected = jest.fn();
    instance.yearSelected.subscribe(yearSelected);
    instance.monthSelected.subscribe(monthSelected);
    instance.selected.subscribe(selected);

    await click(button('2027'));
    expect(yearSelected).toHaveBeenCalledWith(date('2027-01-01'));
    expect(grid().getAttribute('aria-label')).toBe('2027');

    await click(button('March 2027'));
    expect(monthSelected).toHaveBeenCalledWith(date('2027-03-01'));
    expect(buttonName(focusedButton())).toBe('20 March 2027');

    await click(focusedButton());
    expect(selected).toHaveBeenCalledWith(date('2027-03-20'));
  });

  it('should switch between the day and the year view', async() => {
    await createCalendar();

    await click(headerButton('switch'));
    expect(grid().classList).toContain('ids-year-selector__years-grid');

    await click(headerButton('switch'));
    expect(grid().classList).toContain('ids-day-selector__days-grid');
  });
});

describe('IdsCalendarComponent intl changes', () => {
  const hungarianMonth = new Intl.DateTimeFormat('hu-HU', { year: 'numeric', month: 'long' });

  it.each([
    { view: 'day' as const, prev: 'Előző hónap', next: 'Következő hónap' },
    { view: 'month' as const, prev: 'Előző év', next: 'Következő év' },
    { view: 'year' as const, prev: 'Előző évek', next: 'Következő évek' },
  ])('should update the page button labels of the open $view view', async({ view, prev, next }) => {
    await createCalendar({ view });

    await changeIntl(() => {
      intl.prevMonthLabel = 'Előző hónap';
      intl.nextMonthLabel = 'Következő hónap';
      intl.prevYearLabel = 'Előző év';
      intl.nextYearLabel = 'Következő év';
      intl.prevYearsPageLabel = 'Előző évek';
      intl.nextYearsPageLabel = 'Következő évek';
    });

    expect(headerButton('prev').getAttribute('aria-label')).toBe(prev);
    expect(headerButton('next').getAttribute('aria-label')).toBe(next);
  });

  it('should update the period shown in the header and the grid name', async() => {
    await createCalendar();

    await changeIntl(() => {
      jest.spyOn(intl, 'getDaySelectorHeaderLabel').mockImplementation((day) => hungarianMonth.format(day));
    });

    expect(headerButton('switch').textContent!.trim()).toBe('2026. október');
    expect(headerButton('switch').getAttribute('aria-label')).toBe('2026. október, switch to year view');
    expect(grid().getAttribute('aria-label')).toBe('2026. október');
  });

  it('should use the localized weekday names', async() => {
    await createCalendar();
    const hungarianLong = new Intl.DateTimeFormat('hu-HU', { weekday: 'long' });
    const hungarianNarrow = new Intl.DateTimeFormat('hu-HU', { weekday: 'narrow' });

    await changeIntl(() => {
      jest.spyOn(intl, 'getWeekdayAriaLabel').mockImplementation((day) => hungarianLong.format(day));
      jest.spyOn(intl, 'getWeekdayHeaderLabel').mockImplementation((day) => hungarianNarrow.format(day));
    });

    const header = rows()[0];
    expect(header.querySelector('.sr-only')!.textContent!.trim()).toBe('hétfő');
    expect(header.querySelector('.ids-calendar-weekday-label')!.textContent!.trim()).toBe('H');
  });

  it('should render empty labels when the intl cannot format the date', async() => {
    await createCalendar();

    await changeIntl(() => {
      jest.spyOn(intl, 'getWeekdayAriaLabel').mockReturnValue(null);
      jest.spyOn(intl, 'getWeekdayHeaderLabel').mockReturnValue(null);
      jest.spyOn(intl, 'getMonthLabel').mockReturnValue(null);
    });
    expect(rows()[0].textContent!.trim()).toBe('');

    await set({ view: 'month' });
    expect(gridcells().every((gridcell) => gridcell.textContent!.trim() === '')).toBe(true);
  });
});

describe('IdsCalendarComponent accessibility: grid semantics', () => {
  it('should render the day view as a named grid with a header row and one row per week', async() => {
    await createCalendar();

    const [
      header,
      ...weeks
    ] = rows();
    expect(element.querySelectorAll('[role="grid"]').length).toBe(1);
    expect(grid().getAttribute('aria-label')).toBe('October 2026');
    expect(rows().every((row) => row.getAttribute('role') === 'row')).toBe(true);
    expect(cellRoles(header)).toEqual(Array(7).fill('columnheader'));
    // October 2026 starts on a Thursday and ends on a Saturday: 5 weeks when weeks start on Monday
    expect(weeks.length).toBe(5);
    weeks.forEach((week) => expect(cellRoles(week)).toEqual(Array(7).fill('gridcell')));
    grid().querySelectorAll('button').forEach((dayButton) => expect(dayButton.parentElement!.getAttribute('role')).toBe('gridcell'));
  });

  it.each([
    { view: 'month' as const, yearsPerPage: 24, rowLengths: [
      4,
      4,
      4,
    ], label: '2026' },
    { view: 'year' as const, yearsPerPage: 10, rowLengths: [
      4,
      4,
      2,
    ], label: '2020 - 2029' },
  ])('should render the $view view as a named grid of rows of 4 cells, without column headers',
    async({ view, yearsPerPage, rowLengths, label }) => {
      await createCalendar({ view, yearsPerPage });

      expect(grid().getAttribute('aria-label')).toBe(label);
      expect(rows().map((row) => row.children.length)).toEqual(rowLengths);
      rows().forEach((row) => {
        expect(row.getAttribute('role')).toBe('row');
        expect(cellRoles(row).every((role) => role === 'gridcell')).toBe(true);
      });
      expect(grid().querySelectorAll('[role="columnheader"]').length).toBe(0);
    });

  it('should keep a single tab stop on the focused cell and move the DOM focus with it', async() => {
    await createCalendar();
    expect(grid().querySelectorAll('button[tabindex="0"]').length).toBe(1);
    expect(document.activeElement).toBe(button('15 October 2026'));

    await press('ArrowDown');

    expect(grid().querySelectorAll('button[tabindex="0"]').length).toBe(1);
    expect(document.activeElement).toBe(button('22 October 2026'));
  });
});

describe('IdsCalendarComponent accessibility: selected and current state', () => {
  it.each([
    { view: 'day' as const, label: '15' },
    { view: 'month' as const, label: 'Oct' },
    { view: 'year' as const, label: '2026' },
  ])('should mark only the selected $view gridcell with aria-selected and follow the value', async({ view, label }) => {
    await createCalendar({ view, value: date('2026-10-15') });

    expect(selectedCells().map((selected) => selected.textContent!.trim())).toEqual([label]);
    expect(gridcells().every((gridcell) => gridcell.hasAttribute('aria-selected'))).toBe(true);
    expect(grid().querySelectorAll('[aria-pressed], button[aria-selected]').length).toBe(0);

    await set({ value: null });
    expect(selectedCells().length).toBe(0);
  });

  it('should not select the same month of another year', async() => {
    await createCalendar({ view: 'month' });

    await click(headerButton('next'));

    expect(grid().getAttribute('aria-label')).toBe('2027');
    expect(selectedCells().length).toBe(0);
  });

  it.each([
    { view: 'day' as const, value: '2026-10-15', current: '20', ariaCurrent: 'date', selected: '15' },
    { view: 'day' as const, value: '2026-10-20', current: '20', ariaCurrent: 'date', selected: '20' },
    { view: 'month' as const, value: '2026-03-01', current: 'Oct', ariaCurrent: 'true', selected: 'Mar' },
    { view: 'year' as const, value: '2024-05-01', current: '2026', ariaCurrent: 'true', selected: '2024' },
  ])('should mark the current $view gridcell with aria-current="$ariaCurrent" next to the selected $value',
    async({ view, value, current, ariaCurrent, selected }) => {
      await createCalendar({ view, value: date(value) });

      expect(currentCells()).toEqual([cell(current)]);
      expect(cell(current).getAttribute('aria-current')).toBe(ariaCurrent);
      expect(cell(current).getAttribute('aria-selected')).toBe(String(current === selected));
      expect(cell(selected).getAttribute('aria-selected')).toBe('true');
      expect(grid().querySelectorAll('button[aria-current], [aria-current="false"]').length).toBe(0);

      await click(headerButton('next'));
      expect(currentCells().length).toBe(0);
    });
});

describe('IdsCalendarComponent accessibility: view switch button', () => {
  it.each([
    { view: 'day' as const, name: 'October 2026, switch to year view' },
    { view: 'month' as const, name: '2026, switch to day view' },
    { view: 'year' as const, name: '2016 - 2039, switch to day view' },
  ])('should be named with the visible period and the action in the $view view', async({ view, name }) => {
    await createCalendar({ view });
    const visibleText = headerButton('switch').textContent!.trim();

    expect(headerButton('switch').getAttribute('aria-label')).toBe(name);
    expect(name.startsWith(`${visibleText}, `)).toBe(true);
    expect(headerButton('switch').hasAttribute('aria-description')).toBe(false);
  });

  it('should follow page and view changes', async() => {
    await createCalendar();

    await click(headerButton('next'));
    expect(headerButton('switch').getAttribute('aria-label')).toBe('November 2026, switch to year view');

    await click(headerButton('switch'));
    expect(headerButton('switch').getAttribute('aria-label')).toBe('2016 - 2039, switch to day view');
  });

  it('should follow intl changes, including a custom word order', async() => {
    await createCalendar();

    await changeIntl(() => {
      intl.switchToYearViewLabel = 'show years';
    });
    expect(headerButton('switch').getAttribute('aria-label')).toBe('October 2026, show years');

    await changeIntl(() => {
      jest.spyOn(intl, 'getSwitchViewLabel').mockImplementation((period, target) => `${target}: ${period}`);
    });
    expect(headerButton('switch').getAttribute('aria-label')).toBe('year: October 2026');
  });
});

describe('IdsCalendarComponent accessibility: live region', () => {
  let announcements: string[];
  let observer: MutationObserver;

  async function update(): Promise<void> {
    await render();
    // flush the MutationObserver records
    await Promise.resolve();
  }

  async function createAndObserve(inputs: Partial<CalendarInputs> = {}): Promise<void> {
    await createCalendar(inputs);
    announcements = [];
    observer = new MutationObserver(() => {
      const text = liveRegion().textContent!.trim();
      if (text && text !== announcements.at(-1)) {
        announcements.push(text);
      }
    });
    observer.observe(liveRegion(), { childList: true, characterData: true, subtree: true });
  }

  afterEach(() => observer?.disconnect());

  it('should render an empty, visually hidden, polite live region inside the dialog', async() => {
    await createAndObserve();

    expect(liveRegion().getAttribute('aria-live')).toBe('polite');
    expect(liveRegion().getAttribute('aria-atomic')).toBe('true');
    expect(liveRegion().classList).toContain('sr-only');
    expect(liveRegion().closest('[role="dialog"]')).toBe(element);
    expect(liveRegion().textContent!.trim()).toBe('');
  });

  it('should announce the new month when paging, but not when moving inside the month', async() => {
    await createAndObserve();

    headerButton('next').click();
    await update();
    expect(announcements).toEqual(['November 2026']);

    focusedButton().dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowDown', bubbles: true }));
    await update();
    expect(announcements).toEqual(['November 2026']);

    focusedButton().dispatchEvent(new KeyboardEvent('keydown', { code: 'PageUp', bubbles: true }));
    await update();
    expect(announcements).toEqual([
      'November 2026',
      'October 2026',
    ]);
  });

  it('should announce the view and its period on a view switch, using the intl texts', async() => {
    await createAndObserve();
    intl.yearViewLabel = 'years';

    headerButton('switch').click();
    await update();

    expect(announcements).toEqual(['years, 2016 - 2039']);
  });

  it('should announce the month view after a year is chosen, and the day view after a month is chosen', async() => {
    await createAndObserve({ view: 'year' });

    button('2027').click();
    await update();
    button('February 2027').click();
    await update();

    expect(announcements).toEqual([
      'month view, 2027',
      'day view, February 2027',
    ]);
  });

  it('should not announce intl changes or an empty period, but announce later page changes with the new texts', async() => {
    const hungarianMonth = new Intl.DateTimeFormat('hu-HU', { year: 'numeric', month: 'long' });
    await createAndObserve();
    const headerLabel = jest.spyOn(intl, 'getDaySelectorHeaderLabel');

    await changeIntl(() => headerLabel.mockImplementation((day) => hungarianMonth.format(day)));
    expect(liveRegion().textContent!.trim()).toBe('');

    headerButton('next').click();
    await update();
    expect(liveRegion().textContent!.trim()).toBe('2026. november');

    headerLabel.mockReturnValue(null);
    headerButton('next').click();
    await update();
    expect(liveRegion().textContent!.trim()).toBe('2026. november');
  });
});

describe('IdsCalendarComponent accessibility: weekday headers', () => {
  it('should keep the short label visible but hidden from assistive technologies, and expose the full name', async() => {
    await createCalendar();
    const columnheaders = Array.from(grid().querySelectorAll<HTMLElement>('[role="columnheader"]'));
    const visibleLabels = columnheaders.map((header) => header.querySelector('.ids-calendar-weekday-label')!);

    expect(visibleLabels.map((label) => label.textContent!.trim())).toEqual([
      'M',
      'T',
      'W',
      'T',
      'F',
      'S',
      'S',
    ]);
    visibleLabels.forEach((label) => expect(label.getAttribute('aria-hidden')).toBe('true'));
    expect(columnheaders.map((header) => header.querySelector('.sr-only')!.textContent!.trim())).toEqual([
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ]);
  });
});

describe('IdsCalendarComponent accessibility', () => {
  it('should be a named modal dialog', async() => {
    await createCalendar();

    expect(element.getAttribute('role')).toBe('dialog');
    expect(element.getAttribute('aria-modal')).toBe('true');
    expect(element.getAttribute('aria-label')).toBe('Choose date');
  });

  it.each<[string, Partial<CalendarInputs>]>([
    [
      'in the day view',
      {},
    ],
    [
      'in the month view',
      { view: 'month' },
    ],
    [
      'in the year view',
      { view: 'year' },
    ],
    [
      'without a value',
      { value: null },
    ],
    [
      'with disabled days',
      { min: date('2026-10-10'), max: date('2026-10-20'), allowAdjacentMonthSelection: false },
    ],
    [
      'with disabled months',
      { view: 'month', min: date('2026-03-15'), max: date('2026-10-15') },
    ],
    [
      'with disabled years and page buttons',
      { view: 'year', min: date('2020-01-01'), max: date('2030-12-31') },
    ],
  ])('should have no axe violations %s', async(_name, inputs) => {
    await createCalendar(inputs);

    await expectNoAxeViolations();
  });
});
