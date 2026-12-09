/* eslint-disable no-magic-numbers -- the specs are driven by concrete row and cell counts */
import { IdsCalendarComponent } from './calendar.component';

import { IdsDatepickerViewType } from '../types/datepicker-view';

import { ComponentFixture, TestBed } from '@angular/core/testing';

describe('IdsCalendarComponent grid semantics', () => {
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
