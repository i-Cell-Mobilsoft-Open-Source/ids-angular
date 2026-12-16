import { IdsSideNavSectionComponent } from './side-nav-section.component';
import { IdsSideNavTitleComponent } from './side-nav-title.component';
import { IdsSideNavComponent } from './side-nav.component';

import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { IdsIconComponent } from '@i-cell/ids-angular/icon';
import { axe } from 'jest-axe';

@Component({
  imports: [
    IdsSideNavComponent,
    IdsSideNavSectionComponent,
    IdsSideNavTitleComponent,
    IdsIconComponent,
  ],
  template: `
    <nav idsSideNav aria-label="Main" [hasLabel]="hasLabel">
      <ids-side-nav-section>
        <ids-side-nav-title data-testid="element" label="Components">
          <!-- one icon per block, because only a single root element of a block can be projected by selector -->
          @if (icons) {
            <ids-icon icon-trailing fontIcon="chevron-right" />
          }
          @if (icons) {
            <ids-icon icon-leading fontIcon="cart" />
          }
        </ids-side-nav-title>
      </ids-side-nav-section>
      <ul idsSideNavSection>
        <li idsSideNavTitle data-testid="attribute" label="Settings"></li>
      </ul>
    </nav>
  `,
})
class TestHostComponent {
  public hasLabel = true;
  public icons = false;
}

type HostState = Partial<Pick<TestHostComponent, keyof TestHostComponent>>;

let fixture: ComponentFixture<TestHostComponent>;
let element: HTMLElement;

function createHost(state: HostState = {}): void {
  fixture = TestBed.createComponent(TestHostComponent);
  element = fixture.nativeElement as HTMLElement;
  Object.assign(fixture.componentInstance, state);
  fixture.detectChanges();
}

function title(testId: 'element' | 'attribute' = 'element'): HTMLElement {
  return element.querySelector<HTMLElement>(`[data-testid="${testId}"]`)!;
}

function label(testId: 'element' | 'attribute' = 'element'): string | undefined {
  return title(testId).querySelector('.ids-side-nav-title-label')?.textContent;
}

beforeEach(async() => {
  await TestBed.configureTestingModule({
    imports: [TestHostComponent],
    providers: [provideRouter([])],
  }).compileComponents();
});

describe('IdsSideNavTitleComponent rendering', () => {
  it('should render the label with both selectors', () => {
    createHost();

    expect(title().classList).toContain('ids-side-nav-title');
    expect(label()).toBe('Components');
    expect(label('attribute')).toBe('Settings');
  });

  it('should project the leading icon before and the trailing icon after the label', () => {
    createHost({ icons: true });

    const children = Array.from(title().children).map((child) => child.getAttribute('fontIcon') ?? child.className);
    expect(children).toEqual([
      'cart',
      'ids-side-nav-title-label',
      'chevron-right',
    ]);
  });

  it('should hide the label when the nav has no label', () => {
    createHost({ hasLabel: false, icons: true });

    expect(label()).toBeUndefined();
    expect(title().querySelectorAll('ids-icon')).toHaveLength(2);
  });
});

describe('IdsSideNavTitleComponent accessibility', () => {
  it('should expose the titles as tree items', () => {
    createHost();

    expect(title().getAttribute('role')).toBe('treeitem');
    expect(title('attribute').getAttribute('role')).toBe('treeitem');
  });

  it.each<{ name: string, state: HostState }>([
    { name: 'by default', state: {} },
    { name: 'with icons', state: { icons: true } },
  ])('should have no axe violations $name', async({ state }) => {
    createHost(state);

    expect(await axe(element)).toHaveNoViolations();
  });
});
