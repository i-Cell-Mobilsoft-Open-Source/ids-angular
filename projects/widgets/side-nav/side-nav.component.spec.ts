import { IDS_SIDE_NAV_DEFAULT_CONFIG } from './side-nav-defaults';
import { IdsSideNavItemComponent } from './side-nav-item.component';
import { IdsSideNavSectionComponent } from './side-nav-section.component';
import { IdsSideNavComponent } from './side-nav.component';
import { IdsSideNavVariantType } from './types/side-nav-variant.type';

import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { IdsSizeType } from '@i-cell/ids-angular/core';
import { axe } from 'jest-axe';

@Component({
  imports: [
    IdsSideNavComponent,
    IdsSideNavSectionComponent,
    IdsSideNavItemComponent,
  ],
  template: `
    <!-- the default nav has no style bindings, so it shows the default config -->
    @if (styled) {
      <nav idsSideNav aria-label="Main" [size]="size" [variant]="variant">
        <ids-side-nav-section>
          <ids-side-nav-item label="Components">
            <ids-side-nav-item label="Avatar" target="/avatar" />
          </ids-side-nav-item>
        </ids-side-nav-section>
      </nav>
    } @else {
      <nav idsSideNav aria-label="Main">
        <ids-side-nav-section>
          <ids-side-nav-item label="Components">
            <ids-side-nav-item label="Avatar" target="/avatar" />
          </ids-side-nav-item>
        </ids-side-nav-section>
      </nav>
    }
  `,
})
class TestHostComponent {
  public styled = false;
  public size: IdsSizeType = 'compact';
  public variant: IdsSideNavVariantType = 'surface';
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

function classes(selector: string): string[] {
  // only the own classes, sorted because their order is not guaranteed
  return Array.from(element.querySelector(selector)!.classList).filter((className) => className.startsWith('ids-')).sort();
}

beforeEach(async() => {
  await TestBed.configureTestingModule({
    imports: [TestHostComponent],
    providers: [provideRouter([])],
  }).compileComponents();
});

describe('IdsSideNavComponent rendering', () => {
  it('should apply the default config classes to the nav and its embedded icon buttons', () => {
    createHost();

    expect(classes('nav')).toEqual([
      'ids-side-nav',
      'ids-side-nav-compact',
      'ids-side-nav-standard',
      'ids-side-nav-surface',
    ]);
    expect(classes('button')).toEqual([
      'ids-icon-button',
      'ids-icon-button-compact',
      'ids-icon-button-standard',
      'ids-icon-button-surface',
    ]);
  });

  it('should use the provided default config', () => {
    TestBed.overrideProvider(IDS_SIDE_NAV_DEFAULT_CONFIG, { useValue: { size: 'dense', variant: 'light' } });
    createHost();

    expect(classes('nav')).toEqual([
      'ids-side-nav',
      'ids-side-nav-dense',
      'ids-side-nav-light',
      'ids-side-nav-standard',
    ]);
  });

  it.each<{ size: IdsSizeType, iconButtonSize: IdsSizeType }>([
    { size: 'comfortable', iconButtonSize: 'comfortable' },
    { size: 'spacious', iconButtonSize: 'comfortable' },
  ])('should apply the $size size and pass $iconButtonSize to the embedded icon buttons', ({ size, iconButtonSize }) => {
    createHost({ styled: true, size, variant: 'light' });

    expect(classes('nav')).toEqual(expect.arrayContaining([
      `ids-side-nav-${size}`,
      'ids-side-nav-light',
    ]));
    expect(classes('button')).toEqual(expect.arrayContaining([
      `ids-icon-button-${iconButtonSize}`,
      'ids-icon-button-light',
    ]));
  });
});

describe('IdsSideNavComponent accessibility', () => {
  it('should have no axe violations', async() => {
    createHost();
    // known defects of the expandable item, see side-nav-item.component.spec.ts
    const rules = Object.fromEntries([
      'aria-required-children',
      'aria-required-parent',
      'list',
      'aria-allowed-attr',
      'aria-prohibited-attr',
      'button-name',
    ].map((rule) => [
      rule,
      { enabled: false },
    ]));

    expect(await axe(element, { rules })).toHaveNoViolations();
  });
});
