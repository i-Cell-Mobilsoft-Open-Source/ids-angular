import { IdsSideNavItemComponent } from './side-nav-item.component';
import { IdsSideNavSectionComponent } from './side-nav-section.component';
import { IdsSideNavComponent } from './side-nav.component';

import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { IdsIconComponent } from '@i-cell/ids-angular/icon';
import { IdsTooltipDirective } from '@i-cell/ids-angular/tooltip';
import { axe } from 'jest-axe';

@Component({
  imports: [
    IdsSideNavComponent,
    IdsSideNavSectionComponent,
    IdsSideNavItemComponent,
    IdsIconComponent,
  ],
  template: `
    <nav idsSideNav aria-label="Main" [hasLabel]="hasLabel" [hasActiveIndicator]="hasActiveIndicator">
      <ids-side-nav-section>
        <ids-side-nav-item data-testid="home" label="Home" target="/home" [disabled]="disabled" [hasTooltip]="hasTooltip">
          <ids-icon icon-trailing fontIcon="open-in-new" />
          <ids-icon icon-leading fontIcon="home" />
        </ids-side-nav-item>
        <ids-side-nav-item data-testid="components" label="Components" [target]="componentsTarget" [expanded]="expanded">
          <ids-side-nav-item label="Avatar" target="/avatar" />
          <ids-side-nav-item label="Button" target="/button" />
        </ids-side-nav-item>
      </ids-side-nav-section>
      <ul idsSideNavSection>
        <li idsSideNavItem data-testid="settings" label="Settings">
          <ng-template #idsSideNavItemChildren>
            <li idsSideNavItem label="Profile" target="/profile"></li>
          </ng-template>
        </li>
      </ul>
    </nav>
  `,
})
class TestHostComponent {
  public hasLabel = true;
  public hasActiveIndicator = false;
  public hasTooltip = false;
  public disabled = false;
  public expanded = false;
  public componentsTarget = '';
}

type HostState = Partial<Pick<TestHostComponent, keyof TestHostComponent>>;
type TestId = 'home' | 'components' | 'settings';

/** Wider than the (zero) client width of every element in jsdom. */
const clippedScrollWidth = 200;

let fixture: ComponentFixture<TestHostComponent>;
let element: HTMLElement;
let router: Router;

function createHost(state: HostState = {}): void {
  fixture = TestBed.createComponent(TestHostComponent);
  element = fixture.nativeElement as HTMLElement;
  set(state);
}

function set(state: HostState): void {
  Object.assign(fixture.componentInstance, state);
  fixture.detectChanges();
}

async function navigate(url: string): Promise<void> {
  await router.navigateByUrl(url);
  fixture.detectChanges();
}

function item(testId: TestId): HTMLElement {
  return element.querySelector<HTMLElement>(`[data-testid="${testId}"]`)!;
}

function link(testId: TestId): HTMLAnchorElement {
  return item(testId).querySelector<HTMLAnchorElement>(':scope > a')!;
}

function chevron(testId: TestId): HTMLButtonElement {
  return link(testId).querySelector<HTMLButtonElement>('button')!;
}

function submenuLabels(testId: TestId): string[] {
  return Array.from(item(testId).querySelectorAll('.ids-side-nav-item-expandable-submenu .ids-side-nav-item-label'))
    .map((label) => label.textContent!);
}

function tooltipDisabled(): boolean | undefined {
  return fixture.debugElement.query(By.css('[data-testid="home"] > a')).injector.get(IdsTooltipDirective).disabled();
}

function dispatch<T extends Event>(target: Element, event: T): T {
  target.dispatchEvent(event);
  fixture.detectChanges();
  return event;
}

function click(target: Element, init: MouseEventInit = {}): MouseEvent {
  return dispatch(target, new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
}

function auxClick(target: Element, button: number): MouseEvent {
  return dispatch(target, new MouseEvent('auxclick', { bubbles: true, cancelable: true, button }));
}

function press(target: Element, code: string): KeyboardEvent {
  return dispatch(target, new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true }));
}

/**
 * Known accessibility defects of the current implementation, disabled until they are fixed:
 * - aria-required-children, aria-required-parent, aria-allowed-role, list: an expandable item is a `group`
 *   (not allowed on `li`) wrapping a link and a plain `ul`, so its child `treeitem`s are not owned by a `group` or `tree`,
 *   and the `ul` contains non-`li` elements
 * - aria-allowed-attr, aria-prohibited-attr: without a target the summary `a` has no role,
 *   so its `aria-expanded` and `aria-label` are not allowed
 * - button-name: the chevron icon button of an expandable item has no accessible name
 */
const disabledAxeRules = [
  'aria-required-children',
  'aria-required-parent',
  'aria-allowed-role',
  'list',
  'aria-allowed-attr',
  'aria-prohibited-attr',
  'button-name',
];

async function expectNoAxeViolations(): Promise<void> {
  const rules = Object.fromEntries(disabledAxeRules.map((rule) => [
    rule,
    { enabled: false },
  ]));
  expect(await axe(element, { rules })).toHaveNoViolations();
}

beforeEach(async() => {
  await TestBed.configureTestingModule({
    imports: [TestHostComponent],
    providers: [provideRouter([{ path: '**', children: [] }])],
  }).compileComponents();

  router = TestBed.inject(Router);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('IdsSideNavItemComponent rendering', () => {
  it('should render a single item as a link with the leading icon, the label and the trailing icon', () => {
    createHost();

    expect(item('home').className).toBe('ids-side-nav-item');
    expect(link('home').classList).toContain('ids-side-nav-item-single');
    expect(link('home').getAttribute('href')).toBe('/home');
    expect(Array.from(link('home').children).map((child) => child.getAttribute('fontIcon') ?? child.className)).toEqual([
      'home',
      'ids-side-nav-item-label',
      'open-in-new',
    ]);
  });

  it('should render an expandable item with a chevron and its projected children', () => {
    createHost();

    expect(item('components').classList).toContain('ids-side-nav-item-expandable');
    expect(item('components').style.getPropertyValue('--submenu-items-count')).toBe('2');
    expect(link('components').classList).toContain('ids-side-nav-item-expandable-summary');
    expect(link('components').hasAttribute('href')).toBe(false);
    expect(chevron('components').querySelector('ids-icon')!.getAttribute('fontIcon')).toBe('chevron-down');
    expect(submenuLabels('components')).toEqual([
      'Avatar',
      'Button',
    ]);
  });

  it('should render the children of the idsSideNavItemChildren template', () => {
    createHost();

    expect(item('settings').classList).toContain('ids-side-nav-item-expandable');
    expect(submenuLabels('settings')).toEqual(['Profile']);
  });

  it('should hide the label when the nav has no label', () => {
    createHost({ hasLabel: false });

    expect(link('home').querySelector('.ids-side-nav-item-label')).toBeNull();
  });
});

describe('IdsSideNavItemComponent tooltip', () => {
  it('should only enable the tooltip with hasTooltip or a clipped label, and never when disabled', () => {
    const resizeCallbacks: ResizeObserverCallback[] = [];
    const disconnect = jest.fn();
    jest.spyOn(globalThis, 'ResizeObserver').mockImplementation((callback) => {
      resizeCallbacks.push(callback);
      return { observe: jest.fn(), unobserve: jest.fn(), disconnect };
    });
    createHost();
    expect(tooltipDisabled()).toBe(true);

    set({ hasTooltip: true });
    expect(tooltipDisabled()).toBe(false);

    set({ hasTooltip: false });
    jest.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(clippedScrollWidth);
    resizeCallbacks.forEach((callback) => callback([], {} as ResizeObserver));
    fixture.detectChanges();
    expect(tooltipDisabled()).toBe(false);

    set({ disabled: true });
    expect(tooltipDisabled()).toBe(true);

    fixture.destroy();
    expect(disconnect).toHaveBeenCalledTimes(resizeCallbacks.length);
  });
});

describe('IdsSideNavItemComponent active state', () => {
  it('should mark the item of the current url as active, with an indicator only if the nav has one', async() => {
    createHost();
    await navigate('/home');

    expect(link('home').getAttribute('aria-current')).toBe('true');
    expect(link('home').hasAttribute('is-active')).toBe(true);
    expect(link('home').hasAttribute('is-active-indicator')).toBe(false);

    set({ hasActiveIndicator: true });
    expect(link('home').hasAttribute('is-active-indicator')).toBe(true);
  });

  it('should expand the parent of an active child and keep it expanded until the expanded input changes', async() => {
    createHost();
    await navigate('/avatar');
    expect(link('components').getAttribute('aria-expanded')).toBe('true');

    await navigate('/home');
    expect(link('components').getAttribute('aria-expanded')).toBe('true');

    set({ expanded: true });
    set({ expanded: false });
    expect(link('components').getAttribute('aria-expanded')).toBe('false');
  });
});

describe('IdsSideNavItemComponent interaction', () => {
  let navigateByUrl: jest.SpyInstance;
  let open: jest.SpyInstance;

  beforeEach(() => {
    navigateByUrl = jest.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    open = jest.spyOn(window, 'open').mockReturnValue(null);
    createHost({ componentsTarget: '/components' });
  });

  it.each([
    '.ids-side-nav-item-label',
    '[icon-leading]',
    '[icon-trailing]',
  ])('should navigate to the target when clicking on "%s"', (selector) => {
    const event = click(link('home').querySelector(selector)!);

    expect(event.defaultPrevented).toBe(true);
    expect(navigateByUrl).toHaveBeenCalledWith('/home');
  });

  it('should toggle an expandable item with a target by its chevron and navigate by its label', () => {
    click(chevron('components'));
    expect(link('components').getAttribute('aria-expanded')).toBe('true');

    click(chevron('components').querySelector('ids-icon')!);
    expect(link('components').getAttribute('aria-expanded')).toBe('false');
    expect(navigateByUrl).not.toHaveBeenCalled();

    click(link('components').querySelector('.ids-side-nav-item-label')!);
    expect(navigateByUrl).toHaveBeenCalledWith('/components');
  });

  it('should toggle an expandable item without a target by clicking anywhere on it', () => {
    click(link('settings'));

    expect(link('settings').getAttribute('aria-expanded')).toBe('true');
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it.each([
    { name: 'a ctrl click', event: (): Event => click(link('home'), { ctrlKey: true }) },
    { name: 'a meta click', event: (): Event => click(link('home'), { metaKey: true }) },
    { name: 'a middle click', event: (): Event => auxClick(link('home'), 1) },
  ])('should open the target in a new tab on $name', ({ event }) => {
    expect(event().defaultPrevented).toBe(true);
    expect(open).toHaveBeenCalledWith(`${location.origin}/home`, '_blank', 'noopener');
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('should not open a new tab on other aux clicks or without a target', () => {
    auxClick(link('home'), 2);
    auxClick(link('settings'), 1);
    click(link('settings'), { ctrlKey: true });

    expect(open).not.toHaveBeenCalled();
  });

  it.each([
    'Enter',
    'Space',
  ])('should navigate on the link and toggle on the chevron with "%s"', (code) => {
    expect(press(link('home'), code).defaultPrevented).toBe(true);
    expect(navigateByUrl).toHaveBeenCalledWith('/home');

    press(chevron('components'), code);
    expect(link('components').getAttribute('aria-expanded')).toBe('true');
  });

  it.each([
    'ArrowUp',
    'ArrowDown',
    'Escape',
  ])('should toggle an expandable item with "%s"', (code) => {
    press(link('components'), code);
    expect(link('components').getAttribute('aria-expanded')).toBe('true');

    press(link('components'), code);
    expect(link('components').getAttribute('aria-expanded')).toBe('false');
  });

  it('should ignore other keys, toggling a single item and navigating without a target', () => {
    expect(press(link('home'), 'Tab').defaultPrevented).toBe(false);
    press(link('home'), 'ArrowDown');
    press(link('settings'), 'Enter');

    expect(link('home').hasAttribute('aria-expanded')).toBe(false);
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('should do nothing when disabled', () => {
    set({ disabled: true });

    expect(click(link('home')).defaultPrevented).toBe(true);
    expect(click(link('home'), { ctrlKey: true }).defaultPrevented).toBe(true);
    expect(auxClick(link('home'), 1).defaultPrevented).toBe(true);
    expect(press(link('home'), 'Enter').defaultPrevented).toBe(false);
    expect(navigateByUrl).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });
});

describe('IdsSideNavItemComponent accessibility', () => {
  it('should expose a single item as a focusable, labelled tree item', () => {
    createHost({ hasLabel: false });

    expect(item('home').getAttribute('role')).toBe('treeitem');
    expect(link('home').getAttribute('tabindex')).toBe('0');
    expect(link('home').getAttribute('aria-label')).toBe('Home');
    expect(link('home').getAttribute('aria-current')).toBe('false');
    expect(link('home').hasAttribute('aria-expanded')).toBe(false);
  });

  it('should expose an expandable item as a group with its expanded state', () => {
    createHost();
    expect(item('components').getAttribute('role')).toBe('group');
    expect(link('components').getAttribute('aria-expanded')).toBe('false');

    set({ expanded: true });
    expect(link('components').getAttribute('aria-expanded')).toBe('true');
    expect(item('components').querySelector('.ids-side-nav-item-expandable-submenu')!.classList).toContain('expanded');
    expect(chevron('components').querySelector('ids-icon')!.getAttribute('fontIcon')).toBe('chevron-up');
  });

  it('should take a disabled item out of the tab order and remove its link', () => {
    createHost({ disabled: true });

    expect(link('home').hasAttribute('tabindex')).toBe(false);
    expect(link('home').hasAttribute('href')).toBe(false);
    expect(link('home').hasAttribute('disabled')).toBe(true);
    expect(link('home').hasAttribute('aria-disabled')).toBe(true);
  });

  it.each<{ name: string, state: HostState, url?: string }>([
    { name: 'by default', state: {} },
    { name: 'when expanded', state: { expanded: true } },
    { name: 'without labels', state: { hasLabel: false } },
    { name: 'with a disabled item', state: { disabled: true } },
    { name: 'with an active item and indicator', state: { hasActiveIndicator: true }, url: '/avatar' },
  ])('should have no axe violations $name', async({ state, url }) => {
    createHost(state);
    if (url) {
      await navigate(url);
    }

    await expectNoAxeViolations();
  });
});
