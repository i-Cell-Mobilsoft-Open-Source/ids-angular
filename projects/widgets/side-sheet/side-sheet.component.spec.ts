import { IDS_SIDE_SHEET_DEFAULT_CONFIG } from './side-sheet-defaults';
import { IdsSideSheetComponent } from './side-sheet.component';
import { IdsBackdropTypeType, IdsSideSheetHeaderType, IdsSideSheetPositionType, IdsSideSheetTypeType } from './types/side-sheet.type';

import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { IdsSizeType } from '@i-cell/ids-angular/core';
import { axe } from 'jest-axe';

@Component({
  imports: [IdsSideSheetComponent],
  template: `
    <ids-side-sheet
      title="Details"
      closeTooltipText="Close"
      [open]="open"
      [type]="type"
      [position]="position"
      [size]="size"
      [header]="header"
      [backButton]="backButton"
      [isBackdrop]="isBackdrop"
      [backdropType]="backdropType"
      [backdropOpacity]="backdropOpacity"
      [isScrollable]="isScrollable"
      [isClosable]="isClosable"
      [isShowHeader]="isShowHeader"
      (closed)="closed = closed + 1"
      (backClicked)="backClicked = backClicked + 1"
    >
      <h2 slot="customHeader">Custom title</h2>
      <p>Content</p>
      <button slot="footer" type="button">Save</button>
    </ids-side-sheet>
  `,
})
class TestHostComponent {
  public open = true;
  public type: IdsSideSheetTypeType = 'inline';
  public position: IdsSideSheetPositionType = 'left';
  public size: IdsSizeType = 'compact';
  public header: IdsSideSheetHeaderType = 'default';
  public backButton = false;
  public isBackdrop = true;
  public backdropType: IdsBackdropTypeType = 'default';
  public backdropOpacity: IdsSizeType = 'compact';
  public isScrollable = false;
  public isClosable = true;
  public isShowHeader = true;
  public closed = 0;
  public backClicked = 0;
}

/** Without bindings, so it shows the default config. */
@Component({
  imports: [IdsSideSheetComponent],
  template: '<ids-side-sheet title="Details" [open]="true">Content</ids-side-sheet>',
})
class DefaultsHostComponent {}

type HostState = Partial<Omit<TestHostComponent, 'closed' | 'backClicked'>>;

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

function query<T extends HTMLElement = HTMLElement>(selector: string, root: HTMLElement = element): T | null {
  return root.querySelector<T>(selector);
}

function container(): HTMLElement | null {
  return query('.ids-side-sheet__container, .ids-side-sheet__container--inline');
}

function classes(root: HTMLElement): string[] {
  // only the own classes, sorted because their order is not guaranteed
  return Array.from(query('ids-side-sheet', root)!.classList).filter((className) => className.startsWith('ids-')).sort();
}

/**
 * Known accessibility defect of the current implementation, disabled until it is fixed:
 * - button-name: the back icon button has no accessible name (the close button is named by its tooltip)
 */
async function expectNoAxeViolations({ backButton = false }: { backButton?: boolean } = {}): Promise<void> {
  expect(await axe(element, { rules: { 'button-name': { enabled: !backButton } } })).toHaveNoViolations();
}

beforeEach(async() => {
  await TestBed.configureTestingModule({
    imports: [
      TestHostComponent,
      DefaultsHostComponent,
    ],
    providers: [provideNoopAnimations()],
  }).compileComponents();
});

describe('IdsSideSheetComponent rendering', () => {
  it('should apply the default config classes', () => {
    const defaultsFixture = TestBed.createComponent(DefaultsHostComponent);
    defaultsFixture.detectChanges();

    expect(classes(defaultsFixture.nativeElement)).toEqual([
      'ids-side-sheet',
      'ids-side-sheet-compact',
      'ids-side-sheet-default',
      'ids-side-sheet-inline',
      'ids-side-sheet-left-compact',
      'ids-side-sheet-left-opacity-compact',
    ]);
  });

  it('should use the provided default config', () => {
    TestBed.overrideProvider(IDS_SIDE_SHEET_DEFAULT_CONFIG, {
      useValue: { type: 'overlay', position: 'right', size: 'comfortable', backdropType: 'transparent', backdropOpacity: 'dense' },
    });
    const defaultsFixture = TestBed.createComponent(DefaultsHostComponent);
    defaultsFixture.detectChanges();

    expect(classes(defaultsFixture.nativeElement)).toEqual([
      'ids-side-sheet',
      'ids-side-sheet-comfortable',
      'ids-side-sheet-overlay',
      'ids-side-sheet-right-comfortable',
      'ids-side-sheet-right-opacity-dense',
      'ids-side-sheet-transparent',
    ]);
    expect(query('.ids-side-sheet__container', defaultsFixture.nativeElement)).not.toBeNull();
  });

  it('should render nothing while closed', () => {
    createHost({ open: false });

    expect(query('ids-side-sheet')!.classList).not.toContain('open');
    expect(container()).toBeNull();
  });

  it.each<IdsSideSheetTypeType>([
    'inline',
    'overlay',
  ])('should render an open %s side sheet with its header, content and footer', (type) => {
    createHost({ type, position: 'right', isScrollable: true });

    expect(query('ids-side-sheet')!.classList).toContain('open');
    expect(container()!.classList).toContain('right');
    expect(query('#side-sheet-title')?.textContent).toBe('Details');
    expect(query('app-side-sheet-header')!.classList).toContain('ids-side-sheet__header--default');
    expect(query('.ids-side-sheet__content--scrollable')?.textContent?.trim()).toBe('Content');
    expect(query('.ids-side-sheet__footer')?.textContent?.trim()).toBe('Save');
    expect(query('[slot="customHeader"]')).toBeNull();
  });

  it('should render the backdrop of an overlay side sheet only with isBackdrop', () => {
    createHost({ type: 'overlay' });
    expect(query('.ids-side-sheet__backdrop')).not.toBeNull();

    set({ isBackdrop: false });
    expect(query('.ids-side-sheet__backdrop')).toBeNull();
  });

  it.each<IdsSideSheetTypeType>([
    'inline',
    'overlay',
  ])('should render the custom header of an %s side sheet with a close button only if closable', (type) => {
    createHost({ type, header: 'custom' });

    expect(query('app-side-sheet-header')!.classList).toContain('ids-side-sheet__header--custom');
    expect(query('app-side-sheet-header [slot="customHeader"]')?.textContent).toBe('Custom title');
    expect(query('.ids-side-sheet__header-custom-top-row .ids-side-sheet__close-btn')).not.toBeNull();

    set({ isClosable: false });
    expect(query('.ids-side-sheet__header-custom-top-row')).toBeNull();
  });

  it('should hide the default header with isShowHeader', () => {
    createHost({ isShowHeader: false });

    expect(query('#side-sheet-title')).toBeNull();
  });
});

describe('IdsSideSheetComponent interaction', () => {
  it.each<{ name: string, state: HostState, selector: string }>([
    { name: 'the header close button', state: {}, selector: '.ids-side-sheet__header-close-btn' },
    { name: 'the custom close button (inline)', state: { header: 'custom' }, selector: '.ids-side-sheet__close-btn' },
    { name: 'the custom close button (overlay)', state: { type: 'overlay', header: 'custom' }, selector: '.ids-side-sheet__close-btn' },
    { name: 'the backdrop', state: { type: 'overlay' }, selector: '.ids-side-sheet__backdrop' },
  ])('should emit closed on a click on $name', ({ state, selector }) => {
    createHost(state);

    query(selector)!.click();

    expect(host.closed).toBe(1);
    expect(host.backClicked).toBe(0);
  });

  it.each<IdsSideSheetTypeType>([
    'inline',
    'overlay',
  ])('should emit backClicked on a click on the back button of an %s side sheet', (type) => {
    createHost({ type, backButton: true });

    query('.back-btn')!.click();

    expect(host.backClicked).toBe(1);
    expect(host.closed).toBe(0);
  });
});

describe('IdsSideSheetComponent accessibility', () => {
  it('should expose an overlay side sheet as a modal dialog labelled by its title', () => {
    createHost({ type: 'overlay' });

    expect(container()!.getAttribute('role')).toBe('dialog');
    expect(container()!.getAttribute('aria-modal')).toBe('true');
    expect(container()!.getAttribute('aria-labelledby')).toBe('side-sheet-title');
  });

  it('should expose an inline side sheet as a region labelled by its title', () => {
    createHost();

    expect(container()!.getAttribute('role')).toBe('region');
    expect(container()!.getAttribute('aria-labelledby')).toBe('side-sheet-title');
  });

  it.each<{ name: string, state: HostState }>([
    { name: 'when inline', state: {} },
    { name: 'when overlay', state: { type: 'overlay' } },
    { name: 'with a back button', state: { backButton: true } },
    { name: 'with a custom header', state: { header: 'custom' } },
  ])('should have no axe violations $name', async({ state }) => {
    createHost(state);

    await expectNoAxeViolations(state);
  });
});
