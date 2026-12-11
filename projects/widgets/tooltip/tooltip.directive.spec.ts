import { IDS_TOOLTIP_DEFAULT_CONFIG, IDS_TOOLTIP_DEFAULT_CONFIG_FACTORY } from './tooltip-defaults';
import { IdsTooltipDirective } from './tooltip.directive';

import { FocusMonitor } from '@angular/cdk/a11y';
import { Component, viewChild } from '@angular/core';
import { ComponentFixture, fakeAsync, flush, TestBed, tick } from '@angular/core/testing';
import { IdsSize, IdsSizeType } from '@i-cell/ids-angular/core';

@Component({
  imports: [IdsTooltipDirective],
  template: '<button type="button" idsTooltip="Delete" [idsTooltipSize]="tooltipSize">Delete</button>',
})
class TooltipHostComponent {
  public tooltipSize: IdsSizeType | undefined = undefined;
  public readonly tooltip = viewChild.required(IdsTooltipDirective);
}

async function render(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

async function showTooltip(): Promise<ComponentFixture<TooltipHostComponent>> {
  const fixture = TestBed.createComponent(TooltipHostComponent);
  await render(fixture);
  fixture.componentInstance.tooltip().show();
  await render(fixture);
  return fixture;
}

function tooltipElement(): HTMLElement {
  return document.querySelector<HTMLElement>('ids-tooltip')!;
}

describe('IdsTooltipDirective size', () => {
  it('should use the default config size when no size is set', async() => {
    await TestBed.configureTestingModule({ imports: [TooltipHostComponent] }).compileComponents();
    await showTooltip();

    expect(tooltipElement().classList.contains(`ids-tooltip-${IDS_TOOLTIP_DEFAULT_CONFIG_FACTORY().size}`)).toBe(true);
  });

  it('should use the provided default config size when no size is set', async() => {
    await TestBed.configureTestingModule({
      imports: [TooltipHostComponent],
      providers: [
        {
          provide: IDS_TOOLTIP_DEFAULT_CONFIG,
          useValue: { size: IdsSize.SPACIOUS },
        },
      ],
    }).compileComponents();
    await showTooltip();

    expect(tooltipElement().classList.contains('ids-tooltip-spacious')).toBe(true);
  });

  it('should use the explicit size and follow its changes', async() => {
    await TestBed.configureTestingModule({ imports: [TooltipHostComponent] }).compileComponents();
    const fixture = await showTooltip();
    fixture.componentInstance.tooltipSize = IdsSize.DENSE;
    await render(fixture);

    expect(tooltipElement().classList.contains('ids-tooltip-dense')).toBe(true);

    fixture.componentInstance.tooltipSize = IdsSize.COMFORTABLE;
    await render(fixture);

    expect(tooltipElement().classList.contains('ids-tooltip-comfortable')).toBe(true);
    expect(tooltipElement().classList.contains('ids-tooltip-dense')).toBe(false);
  });
});

const SHOW_DELAY = 300;
const HIDE_DELAY = 200;

@Component({
  imports: [IdsTooltipDirective],
  template: `
    <button id="first" type="button" idsTooltip="First" [idsTooltipShowDelay]="showDelay" [idsTooltipHideDelay]="hideDelay">
      First
    </button>
    <button id="second" type="button" idsTooltip="Second" [idsTooltipShowDelay]="showDelay" [idsTooltipHideDelay]="hideDelay">
      Second
    </button>
  `,
})
class TwoTooltipsHostComponent {
  public showDelay = SHOW_DELAY;
  public hideDelay = HIDE_DELAY;
}

let twoTooltipsFixture: ComponentFixture<TwoTooltipsHostComponent>;
let focusMonitor: FocusMonitor;

function trigger(id: 'first' | 'second'): HTMLButtonElement {
  return (twoTooltipsFixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(`#${id}`)!;
}

function openTooltips(): string[] {
  return Array.from(document.querySelectorAll('ids-tooltip')).map((tooltip) => tooltip.textContent!.trim());
}

function step(ms = 0): void {
  tick(ms);
  twoTooltipsFixture.detectChanges();
}

function mouse(element: Element, type: 'mouseenter' | 'mouseleave' | 'mousedown', relatedTarget: Element | null = null): void {
  element.dispatchEvent(new MouseEvent(type, { relatedTarget }));
  step();
}

function keyboardFocus(element: HTMLElement): void {
  focusMonitor.focusVia(element, 'keyboard');
  step();
}

function blur(element: HTMLElement): void {
  element.blur();
  step();
}

/** Must be called inside `fakeAsync`, so the timers started by the listeners of the directive are controlled by `tick`. */
function setup(): void {
  twoTooltipsFixture = TestBed.createComponent(TwoTooltipsHostComponent);
  twoTooltipsFixture.detectChanges();
  focusMonitor = TestBed.inject(FocusMonitor);
}

async function configureTwoTooltips(): Promise<void> {
  await TestBed.configureTestingModule({ imports: [TwoTooltipsHostComponent] }).compileComponents();
}

describe('IdsTooltipDirective hover and focus', () => {
  beforeEach(configureTwoTooltips);

  it('should show on keyboard focus immediately and hide on blur', fakeAsync(() => {
    setup();
    keyboardFocus(trigger('first'));
    expect(openTooltips()).toEqual(['First']);

    blur(trigger('first'));
    step();
    expect(openTooltips()).toEqual([]);
    flush();
  }));

  it('should show on hover after the show delay and hide after the hide delay', fakeAsync(() => {
    setup();
    mouse(trigger('first'), 'mouseenter');
    step(SHOW_DELAY - 1);
    expect(openTooltips()).toEqual([]);
    step(1);
    expect(openTooltips()).toEqual(['First']);

    mouse(trigger('first'), 'mouseleave');
    step(HIDE_DELAY - 1);
    expect(openTooltips()).toEqual(['First']);
    step(1);
    expect(openTooltips()).toEqual([]);
    flush();
  }));

  it('should stay open on mouseleave while the trigger has keyboard focus', fakeAsync(() => {
    setup();
    keyboardFocus(trigger('first'));
    mouse(trigger('first'), 'mouseenter');
    mouse(trigger('first'), 'mouseleave');
    step(HIDE_DELAY);
    expect(openTooltips()).toEqual(['First']);

    const tooltip = document.querySelector('ids-tooltip')!;
    mouse(tooltip, 'mouseenter');
    mouse(tooltip, 'mouseleave');
    step(HIDE_DELAY);
    expect(openTooltips()).toEqual(['First']);

    blur(trigger('first'));
    step();
    expect(openTooltips()).toEqual([]);
    flush();
  }));

  it('should stay open on blur while the pointer is over the trigger', fakeAsync(() => {
    setup();
    keyboardFocus(trigger('first'));
    mouse(trigger('first'), 'mouseenter');
    blur(trigger('first'));
    step(HIDE_DELAY);
    expect(openTooltips()).toEqual(['First']);

    mouse(trigger('first'), 'mouseleave');
    step(HIDE_DELAY);
    expect(openTooltips()).toEqual([]);
    flush();
  }));

  it('should stay open on blur while the pointer is over the tooltip', fakeAsync(() => {
    setup();
    keyboardFocus(trigger('first'));
    mouse(trigger('first'), 'mouseenter');
    const tooltip = document.querySelector('ids-tooltip')!;
    mouse(trigger('first'), 'mouseleave', tooltip);
    mouse(tooltip, 'mouseenter', trigger('first'));
    blur(trigger('first'));
    step(HIDE_DELAY);
    expect(openTooltips()).toEqual(['First']);

    mouse(tooltip, 'mouseleave');
    step(HIDE_DELAY);
    expect(openTooltips()).toEqual([]);
    flush();
  }));
});

describe('IdsTooltipDirective closing', () => {
  beforeEach(configureTwoTooltips);

  it('should close on Escape and keep the focus on the trigger', fakeAsync(() => {
    setup();
    keyboardFocus(trigger('first'));
    mouse(trigger('first'), 'mouseenter');

    trigger('first').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    step();
    expect(openTooltips()).toEqual([]);
    expect(document.activeElement).toBe(trigger('first'));
    flush();
  }));

  it('should hide on mousedown even if the trigger keeps the focus, and drop the keyboard focus state', fakeAsync(() => {
    setup();
    keyboardFocus(trigger('first'));
    mouse(trigger('first'), 'mouseenter');
    mouse(trigger('first'), 'mousedown');
    step();
    expect(openTooltips()).toEqual([]);
    expect(document.activeElement).toBe(trigger('first'));

    mouse(trigger('first'), 'mouseleave');
    mouse(trigger('first'), 'mouseenter');
    step(SHOW_DELAY);
    expect(openTooltips()).toEqual(['First']);

    mouse(trigger('first'), 'mouseleave');
    step(HIDE_DELAY);
    expect(openTooltips()).toEqual([]);
    flush();
  }));

  it('should cancel a pending hover show on mousedown', fakeAsync(() => {
    setup();
    mouse(trigger('first'), 'mouseenter');
    mouse(trigger('first'), 'mousedown');
    step(SHOW_DELAY);
    expect(openTooltips()).toEqual([]);
    flush();
  }));
});

describe('IdsTooltipDirective with multiple tooltips', () => {
  beforeEach(configureTwoTooltips);

  it('should move the tooltip to the hovered trigger from the focused one', fakeAsync(() => {
    setup();
    keyboardFocus(trigger('first'));
    mouse(trigger('second'), 'mouseenter');
    expect(openTooltips()).toEqual(['First']);

    step(SHOW_DELAY);
    expect(openTooltips()).toEqual(['Second']);
    expect(document.activeElement).toBe(trigger('first'));
    flush();
  }));

  it('should move the tooltip to the keyboard focused trigger from the hovered one', fakeAsync(() => {
    setup();
    mouse(trigger('first'), 'mouseenter');
    step(SHOW_DELAY);
    expect(openTooltips()).toEqual(['First']);

    keyboardFocus(trigger('second'));
    expect(openTooltips()).toEqual(['Second']);
    flush();
  }));
});
