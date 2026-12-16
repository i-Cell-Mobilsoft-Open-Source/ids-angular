import { IdsSideNavItemComponent } from './side-nav-item.component';
import { IdsSideNavSectionComponent } from './side-nav-section.component';
import { IdsSideNavComponent } from './side-nav.component';

import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { axe } from 'jest-axe';

@Component({
  imports: [
    IdsSideNavComponent,
    IdsSideNavSectionComponent,
    IdsSideNavItemComponent,
  ],
  template: `
    <nav idsSideNav aria-label="Main">
      <ids-side-nav-section data-testid="element">
        <ids-side-nav-item label="Home" target="/home" />
      </ids-side-nav-section>
      <ul idsSideNavSection data-testid="attribute">
        <li idsSideNavItem label="Settings" target="/settings"></li>
      </ul>
    </nav>
  `,
})
class TestHostComponent {}

let fixture: ComponentFixture<TestHostComponent>;
let element: HTMLElement;

function section(testId: 'element' | 'attribute'): HTMLElement {
  return element.querySelector<HTMLElement>(`[data-testid="${testId}"]`)!;
}

beforeEach(async() => {
  await TestBed.configureTestingModule({
    imports: [TestHostComponent],
    providers: [provideRouter([])],
  }).compileComponents();

  fixture = TestBed.createComponent(TestHostComponent);
  element = fixture.nativeElement as HTMLElement;
  fixture.detectChanges();
});

describe('IdsSideNavSectionComponent rendering', () => {
  it.each([
    'element',
    'attribute',
  ] as const)('should project its items with the %s selector', (testId) => {
    expect(section(testId).classList).toContain('ids-side-nav-section');
    expect(section(testId).querySelectorAll('.ids-side-nav-item')).toHaveLength(1);
  });
});

describe('IdsSideNavSectionComponent accessibility', () => {
  it('should expose the sections as trees', () => {
    expect(section('element').getAttribute('role')).toBe('tree');
    expect(section('attribute').getAttribute('role')).toBe('tree');
  });

  it('should have no axe violations', async() => {
    expect(await axe(element)).toHaveNoViolations();
  });
});
