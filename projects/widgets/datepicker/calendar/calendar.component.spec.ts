/* eslint-disable no-magic-numbers -- the specs are driven by concrete row and cell counts */
import { IdsCalendarComponent } from './calendar.component';

import { IdsDatepickerIntl } from '../datepicker-intl';
import { IdsDatepickerViewType } from '../types/datepicker-view';

import { ComponentFixture, TestBed } from '@angular/core/testing';

let fixture: ComponentFixture<IdsCalendarComponent>;

async function render(view: IdsDatepickerViewType, yearsPerPage = 24): Promise<void> {
  fixture = TestBed.createComponent(IdsCalendarComponent);
  fixture.componentRef.setInput('value', new Date('2026-10-15T00:00:00'));
  fixture.componentRef.setInput('size', 'comfortable');
  fixture.componentRef.setInput('view', view);
  fixture.componentRef.setInput('appearance', 'filled');
  fixture.componentRef.setInput('allowAdjacentMonthSelection', true);
  fixture.componentRef.setInput('yearsPerPage', yearsPerPage);
  fixture.detectChanges();
  await fixture.whenStable();
}

function grid(): HTMLElement {
  return fixture.nativeElement.querySelector('[role="grid"]');
}

function rows(): HTMLElement[] {
  return Array.from(grid().children) as HTMLElement[];
}

function cellRoles(row: HTMLElement): string[] {
  return Array.from(row.children).map((cell) => cell.getAttribute('role') ?? '');
}

describe('IdsCalendarComponent grid semantics', () => {
  it('renders the day view as a named grid with a header row and one row per week', async() => {
    await render('day');

    expect(fixture.nativeElement.querySelectorAll('[role="grid"]').length).toBe(1);
    expect(grid().getAttribute('aria-label')).toBe('October 2026');

    const [
      header,
      ...weeks
    ] = rows();
    expect(rows().every((row) => row.getAttribute('role') === 'row')).toBe(true);
    expect(cellRoles(header)).toEqual(Array(7).fill('columnheader'));
    // October 2026 starts on a Thursday and ends on a Saturday: 5 weeks when weeks start on Monday
    expect(weeks.length).toBe(5);
    weeks.forEach((week) => expect(cellRoles(week)).toEqual(Array(7).fill('gridcell')));
  });

  it('keeps every day button inside its gridcell', async() => {
    await render('day');

    const buttons = Array.from<HTMLElement>(grid().querySelectorAll('button'));
    expect(buttons.length).toBe(35);
    buttons.forEach((button) => expect(button.parentElement!.getAttribute('role')).toBe('gridcell'));
    expect(grid().querySelector('[role="gridcell"] button[aria-label="15 October 2026"]')).not.toBeNull();
  });

  it('renders the month view as a named grid of 3 rows with 4 months each', async() => {
    await render('month');

    expect(grid().getAttribute('aria-label')).toBe('2026');
    expect(rows().length).toBe(3);
    rows().forEach((row) => {
      expect(row.getAttribute('role')).toBe('row');
      expect(cellRoles(row)).toEqual(Array(4).fill('gridcell'));
    });
    expect(grid().querySelectorAll('[role="columnheader"]').length).toBe(0);
    expect(rows()[0].textContent).toContain('Jan');
    expect(rows()[2].textContent).toContain('Dec');
  });

  it('renders the year view in rows of 4 with a shorter last row when needed', async() => {
    await render('year', 10);

    expect(rows().map((row) => row.children.length)).toEqual([
      4,
      4,
      2,
    ]);
    rows().forEach((row) => {
      expect(row.getAttribute('role')).toBe('row');
      expect(cellRoles(row).every((role) => role === 'gridcell')).toBe(true);
    });
    const firstYear = rows()[0].children[0].textContent!.trim();
    const lastYear = rows()[2].children[1].textContent!.trim();
    expect(grid().getAttribute('aria-label')).toBe(`${firstYear} - ${lastYear}`);
    expect(grid().querySelectorAll('[role="columnheader"]').length).toBe(0);
  });

  it('keeps the focused cell focusable after moving to the next week row', async() => {
    await render('day');

    const focused = (): HTMLButtonElement => grid().querySelector('button[tabindex="0"]')!;
    expect(focused().getAttribute('aria-label')).toBe('15 October 2026');

    focused().dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowDown', bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(focused().getAttribute('aria-label')).toBe('22 October 2026');
    expect(focused().closest('[role="row"]')).not.toBe(grid().querySelector('[aria-label="15 October 2026"]')!.closest('[role="row"]'));
  });
});

describe('IdsCalendarComponent selection state', () => {
  function gridcells(): HTMLElement[] {
    return Array.from(grid().querySelectorAll<HTMLElement>('[role="gridcell"]'));
  }

  function selectedCells(): HTMLElement[] {
    return gridcells().filter((cell) => cell.getAttribute('aria-selected') === 'true');
  }

  async function setValue(value: Date | null): Promise<void> {
    fixture.componentRef.setInput('value', value);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it.each([
    { view: 'day' as const, label: '15' },
    { view: 'month' as const, label: 'Oct' },
    { view: 'year' as const, label: '2026' },
  ])('marks only the selected $view gridcell with aria-selected="true"', async({ view, label }) => {
    await render(view);

    expect(selectedCells().length).toBe(1);
    expect(selectedCells()[0].textContent!.trim()).toBe(label);
    gridcells()
      .filter((cell) => cell !== selectedCells()[0])
      .forEach((cell) => expect(cell.getAttribute('aria-selected')).toBe('false'));
  });

  it.each([
    'day',
    'month',
    'year',
  ] as const)('no longer uses aria-pressed in the %s view', async(view) => {
    await render(view);

    expect(grid().querySelectorAll('[aria-pressed]').length).toBe(0);
    expect(grid().querySelectorAll('button[aria-selected]').length).toBe(0);
  });

  it('follows value changes and clears the selection when the value is removed', async() => {
    await render('day');

    await setValue(new Date('2026-10-20T00:00:00'));
    expect(selectedCells().map((cell) => cell.textContent!.trim())).toEqual(['20']);

    await setValue(null);
    expect(selectedCells().length).toBe(0);
    expect(gridcells().every((cell) => cell.getAttribute('aria-selected') === 'false')).toBe(true);
  });

  it('does not select the same month of another year', async() => {
    await render('month');

    (fixture.nativeElement.querySelector('button[aria-label="Next year"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(grid().getAttribute('aria-label')).toBe('2027');
    expect(selectedCells().length).toBe(0);
  });
});

describe('IdsCalendarComponent current state', () => {
  const today = new Date('2026-10-20T10:00:00');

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
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function cell(text: string): HTMLElement {
    return Array.from(grid().querySelectorAll<HTMLElement>('[role="gridcell"]'))
      .find((gridcell) => gridcell.textContent!.trim() === text && !gridcell.querySelector('.ids-calendar-button-not-current-month'))!;
  }

  function currentCells(): HTMLElement[] {
    return Array.from(grid().querySelectorAll<HTMLElement>('[aria-current]'));
  }

  async function setValue(value: Date | null): Promise<void> {
    fixture.componentRef.setInput('value', value);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function gotoNextPage(): Promise<void> {
    (fixture.nativeElement.querySelector('.ids-calendar__header button:last-child') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('marks today with aria-current="date" separately from the selected day', async() => {
    await render('day');

    expect(currentCells()).toEqual([cell('20')]);
    expect(cell('20').getAttribute('aria-current')).toBe('date');
    expect(cell('20').getAttribute('aria-selected')).toBe('false');
    expect(cell('15').getAttribute('aria-selected')).toBe('true');
    expect(cell('15').hasAttribute('aria-current')).toBe(false);
  });

  it('keeps both states when today is the selected day', async() => {
    await render('day');
    await setValue(new Date('2026-10-20T00:00:00'));

    expect(cell('20').getAttribute('aria-current')).toBe('date');
    expect(cell('20').getAttribute('aria-selected')).toBe('true');
  });

  it('marks the current month with aria-current="true" separately from the selected month', async() => {
    await render('month');
    await setValue(new Date('2026-03-01T00:00:00'));

    expect(currentCells()).toEqual([cell('Oct')]);
    expect(cell('Oct').getAttribute('aria-current')).toBe('true');
    expect(cell('Oct').getAttribute('aria-selected')).toBe('false');
    expect(cell('Mar').getAttribute('aria-selected')).toBe('true');
    expect(cell('Mar').hasAttribute('aria-current')).toBe(false);
  });

  it('marks the current year with aria-current="true" separately from the selected year', async() => {
    await render('year');
    await setValue(new Date('2024-05-01T00:00:00'));

    expect(currentCells()).toEqual([cell('2026')]);
    expect(cell('2026').getAttribute('aria-current')).toBe('true');
    expect(cell('2026').getAttribute('aria-selected')).toBe('false');
    expect(cell('2024').getAttribute('aria-selected')).toBe('true');
    expect(cell('2024').hasAttribute('aria-current')).toBe(false);
  });

  it.each([
    'day',
    'month',
    'year',
  ] as const)('has no current cell on a %s page without today', async(view) => {
    await render(view);
    await gotoNextPage();

    expect(currentCells().length).toBe(0);
  });

  it.each([
    'day',
    'month',
    'year',
  ] as const)('sets aria-current only on gridcells in the %s view', async(view) => {
    await render(view);

    expect(grid().querySelectorAll('button[aria-current]').length).toBe(0);
    expect(grid().querySelectorAll('[aria-current="false"]').length).toBe(0);
  });
});

describe('IdsCalendarComponent view switch button', () => {
  function headerButton(position: 'prev' | 'switch' | 'next'): HTMLButtonElement {
    const index = { prev: 0, switch: 1, next: 2 }[position];
    return fixture.nativeElement.querySelectorAll('.ids-calendar__header > button')[index];
  }

  async function click(button: HTMLButtonElement): Promise<void> {
    button.click();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it.each([
    { view: 'day' as const, name: 'October 2026, switch to year view' },
    { view: 'month' as const, name: '2026, switch to day view' },
  ])('names the button with the visible period and the action in the $view view', async({ view, name }) => {
    await render(view);

    expect(headerButton('switch').getAttribute('aria-label')).toBe(name);
    expect(headerButton('switch').hasAttribute('aria-description')).toBe(false);
  });

  it('starts the name with the visible text of the button', async() => {
    for (const view of [
      'day',
      'month',
      'year',
    ] as const) {
      await render(view);
      const visibleText = headerButton('switch').textContent!.trim();

      expect(visibleText).not.toBe('');
      expect(headerButton('switch').getAttribute('aria-label')!.startsWith(`${visibleText}, `)).toBe(true);
    }
  });

  it('uses the year range in the year view', async() => {
    await render('year');

    expect(headerButton('switch').getAttribute('aria-label')).toBe(`${grid().getAttribute('aria-label')}, switch to day view`);
  });

  it('follows page and view changes', async() => {
    await render('day');

    await click(headerButton('next'));
    expect(headerButton('switch').getAttribute('aria-label')).toBe('November 2026, switch to year view');

    await click(headerButton('switch'));
    expect(grid().classList).toContain('ids-year-selector__years-grid');
    expect(headerButton('switch').getAttribute('aria-label')).toMatch(/^\d{4} - \d{4}, switch to day view$/);
  });

  it('follows intl changes, including a custom word order', async() => {
    await render('day');
    const intl = TestBed.inject(IdsDatepickerIntl);

    intl.switchToYearViewLabel = 'show years';
    intl.changes.next();
    fixture.detectChanges();
    expect(headerButton('switch').getAttribute('aria-label')).toBe('October 2026, show years');

    jest.spyOn(intl, 'getSwitchViewLabel').mockImplementation((period, target) => `${target}: ${period}`);
    intl.changes.next();
    fixture.detectChanges();
    expect(headerButton('switch').getAttribute('aria-label')).toBe('year: October 2026');
  });
});

describe('IdsCalendarComponent live region', () => {
  let announcements: string[];
  let observer: MutationObserver;

  function liveRegion(): HTMLElement {
    return fixture.nativeElement.querySelector('[aria-live]');
  }

  function headerButton(position: 'switch' | 'next'): HTMLButtonElement {
    return fixture.nativeElement.querySelectorAll('.ids-calendar__header > button')[position === 'switch' ? 1 : 2];
  }

  async function update(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    // flush the MutationObserver records
    await Promise.resolve();
  }

  async function renderAndObserve(view: IdsDatepickerViewType): Promise<void> {
    await render(view);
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

  it('renders an empty, visually hidden, polite live region inside the dialog', async() => {
    await renderAndObserve('day');

    expect(liveRegion().getAttribute('aria-live')).toBe('polite');
    expect(liveRegion().getAttribute('aria-atomic')).toBe('true');
    expect(liveRegion().classList).toContain('sr-only');
    expect(liveRegion().closest('[role="dialog"]')).toBe(fixture.nativeElement);
    expect(liveRegion().textContent!.trim()).toBe('');
  });

  it('announces the new month when paging with the header button', async() => {
    await renderAndObserve('day');

    headerButton('next').click();
    await update();

    expect(announcements).toEqual(['November 2026']);
  });

  it('announces the new month when keyboard navigation leaves the displayed month', async() => {
    await renderAndObserve('day');
    const focused = (): HTMLButtonElement => grid().querySelector('button[tabindex="0"]')!;

    focused().dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowDown', bubbles: true }));
    await update();
    expect(announcements).toEqual([]);

    focused().dispatchEvent(new KeyboardEvent('keydown', { code: 'PageUp', bubbles: true }));
    await update();
    expect(announcements).toEqual(['September 2026']);
  });

  it('announces the view and its period on a view switch, without an intermediate label', async() => {
    await renderAndObserve('day');

    headerButton('switch').click();
    await update();

    expect(announcements).toEqual([`year view, ${grid().getAttribute('aria-label')}`]);
  });

  it('announces the month view after a year is chosen, and the day view after a month is chosen', async() => {
    await renderAndObserve('year');

    grid().querySelector<HTMLButtonElement>('[role="gridcell"] button:not([disabled])')!.click();
    await update();
    const year = grid().getAttribute('aria-label');
    grid().querySelector<HTMLButtonElement>('button[aria-label^="February"]')!.click();
    await update();

    expect(announcements).toEqual([
      `month view, ${year}`,
      `day view, February ${year}`,
    ]);
  });

  it('uses the intl texts', async() => {
    await renderAndObserve('day');
    const intl = TestBed.inject(IdsDatepickerIntl);
    intl.yearViewLabel = 'years';

    headerButton('switch').click();
    await update();

    expect(announcements).toEqual([`years, ${grid().getAttribute('aria-label')}`]);
  });
});

describe('IdsCalendarComponent weekday headers', () => {
  function columnheaders(): HTMLElement[] {
    return Array.from(grid().querySelectorAll<HTMLElement>('[role="columnheader"]'));
  }

  function visibleLabels(): string[] {
    return columnheaders().map((header) => header.querySelector('.ids-calendar-weekday-label')!.textContent!.trim());
  }

  function hiddenLabels(): string[] {
    return columnheaders().map((header) => header.querySelector('.sr-only')!.textContent!.trim());
  }

  it('keeps the short label visible but hides it from assistive technologies', async() => {
    await render('day');

    expect(visibleLabels()).toEqual([
      'M',
      'T',
      'W',
      'T',
      'F',
      'S',
      'S',
    ]);
    columnheaders().forEach((header) => {
      expect(header.querySelector('.ids-calendar-weekday-label')!.getAttribute('aria-hidden')).toBe('true');
    });
  });

  it('exposes the full weekday name, starting on Monday, as visually hidden text', async() => {
    await render('day');

    expect(hiddenLabels()).toEqual([
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ]);
  });

  it('uses the localized names from the intl and follows its changes', async() => {
    await render('day');
    const intl = TestBed.inject(IdsDatepickerIntl);
    const hungarianLong = new Intl.DateTimeFormat('hu-HU', { weekday: 'long' });
    const hungarianNarrow = new Intl.DateTimeFormat('hu-HU', { weekday: 'narrow' });
    jest.spyOn(intl, 'getWeekdayAriaLabel').mockImplementation((date) => hungarianLong.format(date));
    jest.spyOn(intl, 'getWeekdayHeaderLabel').mockImplementation((date) => hungarianNarrow.format(date));

    intl.changes.next();
    fixture.detectChanges();

    expect(hiddenLabels()[0]).toBe('hétfő');
    expect(hiddenLabels()[6]).toBe('vasárnap');
    expect(visibleLabels()[0]).toBe('H');
  });
});

describe('IdsCalendarComponent intl updates', () => {
  const hungarianMonth = new Intl.DateTimeFormat('hu-HU', { year: 'numeric', month: 'long' });
  let intl: IdsDatepickerIntl;

  function headerButtons(): HTMLButtonElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('.ids-calendar__header > button'));
  }

  function liveRegion(): HTMLElement {
    return fixture.nativeElement.querySelector('[aria-live]');
  }

  async function changeIntl(change: () => void): Promise<void> {
    change();
    intl.changes.next();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(() => {
    intl = TestBed.inject(IdsDatepickerIntl);
  });

  it.each([
    { view: 'day' as const, prev: 'Előző hónap', next: 'Következő hónap' },
    { view: 'month' as const, prev: 'Előző év', next: 'Következő év' },
    { view: 'year' as const, prev: 'Előző évek', next: 'Következő évek' },
  ])('updates the previous and next page labels of the open $view view', async({ view, prev, next }) => {
    await render(view);

    await changeIntl(() => {
      intl.prevMonthLabel = 'Előző hónap';
      intl.nextMonthLabel = 'Következő hónap';
      intl.prevYearLabel = 'Előző év';
      intl.nextYearLabel = 'Következő év';
      intl.prevYearsPageLabel = 'Előző évek';
      intl.nextYearsPageLabel = 'Következő évek';
    });

    expect(headerButtons()[0].getAttribute('aria-label')).toBe(prev);
    expect(headerButtons()[2].getAttribute('aria-label')).toBe(next);
  });

  it('updates the month and year shown in the day view header', async() => {
    await render('day');

    await changeIntl(() => {
      jest.spyOn(intl, 'getDaySelectorHeaderLabel').mockImplementation((date) => hungarianMonth.format(date));
    });

    expect(headerButtons()[1].textContent!.trim()).toBe('2026. október');
    expect(headerButtons()[1].getAttribute('aria-label')).toBe('2026. október, switch to year view');
    expect(grid().getAttribute('aria-label')).toBe('2026. október');
  });

  it('does not announce an intl change as a page change, but announces later page changes with the new texts', async() => {
    await render('day');

    await changeIntl(() => {
      jest.spyOn(intl, 'getDaySelectorHeaderLabel').mockImplementation((date) => hungarianMonth.format(date));
    });
    expect(liveRegion().textContent!.trim()).toBe('');

    headerButtons()[2].click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(liveRegion().textContent!.trim()).toBe('2026. november');
  });
});
