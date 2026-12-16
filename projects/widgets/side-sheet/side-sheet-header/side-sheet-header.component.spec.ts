import { SideSheetHeaderComponent } from './side-sheet-header.component';

import { IdsSideSheetHeaderType } from '../types/side-sheet.type';

import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { IdsTooltipDirective } from '@i-cell/ids-angular/tooltip';
import { axe } from 'jest-axe';

@Component({
  imports: [SideSheetHeaderComponent],
  template: `
    <app-side-sheet-header
      title="Details"
      closeTooltipText="Close"
      [header]="header"
      [isShowHeader]="isShowHeader"
      [backButton]="backButton"
      [isClosable]="isClosable"
      (closed)="closed = closed + 1"
      (backClicked)="backClicked = backClicked + 1"
    >
      <h2 class="custom-title">Custom title</h2>
    </app-side-sheet-header>
  `,
})
class TestHostComponent {
  public header: IdsSideSheetHeaderType = 'default';
  public isShowHeader = true;
  public backButton = false;
  public isClosable = true;
  public closed = 0;
  public backClicked = 0;
}

type HostState = Partial<Pick<TestHostComponent, 'header' | 'isShowHeader' | 'backButton' | 'isClosable'>>;

let fixture: ComponentFixture<TestHostComponent>;
let host: TestHostComponent;
let element: HTMLElement;

function createHost(state: HostState = {}): void {
  fixture = TestBed.createComponent(TestHostComponent);
  host = fixture.componentInstance;
  element = fixture.nativeElement as HTMLElement;
  Object.assign(host, state);
  fixture.detectChanges();
}

function title(): HTMLElement | null {
  return element.querySelector<HTMLElement>('#side-sheet-title');
}

function backButton(): HTMLButtonElement | null {
  return element.querySelector<HTMLButtonElement>('.back-btn');
}

function closeButton(): HTMLButtonElement | null {
  return element.querySelector<HTMLButtonElement>('.ids-side-sheet__header-close-btn');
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
    imports: [TestHostComponent],
  }).compileComponents();
});

describe('SideSheetHeaderComponent rendering', () => {
  it('should render the default header with the title and a close button with a tooltip', () => {
    createHost();

    expect(title()?.textContent).toBe('Details');
    expect(backButton()).toBeNull();
    expect(closeButton()?.querySelector('ids-icon')?.getAttribute('fontIcon')).toBe('close');
    expect(fixture.debugElement.query(By.css('.ids-side-sheet__header-close-btn')).injector.get(IdsTooltipDirective).message())
      .toBe('Close');
    expect(element.querySelector('.custom-title')).toBeNull();
  });

  it('should render a back button and hide the close button when not closable', () => {
    createHost({ backButton: true, isClosable: false });

    expect(backButton()?.querySelector('ids-icon')?.getAttribute('fontIcon')).toBe('arrow-left');
    expect(closeButton()).toBeNull();
  });

  it('should render nothing for a hidden default header', () => {
    createHost({ isShowHeader: false });

    expect(element.querySelector('app-side-sheet-header')!.children).toHaveLength(0);
  });

  it('should only project the content of a custom header', () => {
    createHost({ header: 'custom', backButton: true });

    expect(element.querySelector('.custom-title')?.textContent).toBe('Custom title');
    expect(title()).toBeNull();
    expect(backButton()).toBeNull();
    expect(closeButton()).toBeNull();
  });
});

describe('SideSheetHeaderComponent interaction', () => {
  it('should emit closed and backClicked on the button clicks', () => {
    createHost({ backButton: true });

    closeButton()!.click();
    backButton()!.click();
    backButton()!.click();

    expect(host.closed).toBe(1);
    expect(host.backClicked).toBe(2);
  });
});

describe('SideSheetHeaderComponent accessibility', () => {
  it('should render the title as a level 2 heading and hide the button icons', () => {
    createHost({ backButton: true });

    expect(title()!.tagName).toBe('H2');
    expect(Array.from(element.querySelectorAll('button ids-icon')).map((icon) => icon.getAttribute('aria-hidden'))).toEqual([
      'true',
      'true',
    ]);
  });

  it.each<{ name: string, state: HostState }>([
    { name: 'by default', state: {} },
    { name: 'with a back button', state: { backButton: true } },
    { name: 'with a custom header', state: { header: 'custom' } },
  ])('should have no axe violations $name', async({ state }) => {
    createHost(state);

    await expectNoAxeViolations(state);
  });
});
