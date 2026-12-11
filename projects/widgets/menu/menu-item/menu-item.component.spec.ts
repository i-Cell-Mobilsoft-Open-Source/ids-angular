import { IDS_MENU_ITEM_DEFAULT_CONFIG } from './menu-item-defaults';
import { IdsMenuItemComponent } from './menu-item.component';
import { IdsMenuItemAppearanceType } from './types/menu-item-appearance.type';
import { IdsMenuItemVariantType } from './types/menu-item-variant.type';

import { CdkMenuBar } from '@angular/cdk/menu';
import { provideHttpClient } from '@angular/common/http';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, RouterLink } from '@angular/router';
import { IdsSizeType } from '@i-cell/ids-angular/core';
import { IdsIconComponent } from '@i-cell/ids-angular/icon';
import { axe } from 'jest-axe';

@Component({
  imports: [
    CdkMenuBar,
    IdsMenuItemComponent,
    IdsIconComponent,
    RouterLink,
  ],
  template: `
    <div cdkMenuBar aria-label="Main menu">
      <button
        type="button"
        idsMenuItem
        data-testid="button"
        [label]="label"
        [appearance]="appearance"
        [size]="size"
        [variant]="variant"
        [disabled]="disabled"
        [attr.aria-label]="ariaLabel"
      >
        @if (icons) {
          <ids-icon icon-trailing fontIcon="chevron_right" />
        }
        @if (icons) {
          <ids-icon icon-leading fontIcon="home" />
        }
      </button>
      <!-- links without appearance bindings, so they show the default config -->
      <a idsMenuItem data-testid="link" href="/plain" label="Plain link" [disabled]="disabled">
      </a>
      <a idsMenuItem data-testid="router-link" routerLink="/router" label="Router link" [disabled]="disabled">
      </a>
    </div>
  `,
})
class TestHostComponent {
  public label?: string = 'Home';
  public appearance: IdsMenuItemAppearanceType = 'text';
  public size: IdsSizeType = 'compact';
  public variant: IdsMenuItemVariantType = 'surface';
  public disabled = false;
  public icons = false;
  public ariaLabel: string | null = null;
}

type HostState = Partial<Pick<TestHostComponent, keyof TestHostComponent>>;

let fixture: ComponentFixture<TestHostComponent>;

function createHost(state: HostState = {}): void {
  fixture = TestBed.createComponent(TestHostComponent);
  set(state);
}

function set(state: HostState): void {
  Object.assign(fixture.componentInstance, state);
  fixture.detectChanges();
}

function item<T extends HTMLElement = HTMLElement>(testId: 'button' | 'link' | 'router-link'): T {
  return fixture.nativeElement.querySelector(`[data-testid="${testId}"]`);
}

function classes(testId: 'button' | 'link' | 'router-link' = 'button'): string[] {
  // because the order of the class bindings is not guaranteed
  return Array.from(item(testId).classList).sort();
}

beforeEach(() => {
  TestBed.configureTestingModule({
    imports: [TestHostComponent],
    providers: [
      provideHttpClient(),
      provideRouter([]),
    ],
  });
});

describe('IdsMenuItemComponent rendering', () => {
  it('should render a button item with id, type and label', () => {
    createHost();

    const button = item('button');
    expect(button.id).toMatch(/^ids-menu-item-\d+$/);
    expect(button.getAttribute('type')).toBe('button');
    expect(button.querySelector('.ids-menu-item-label--wrapper .ids-menu-item-label')?.textContent).toBe('Home');
  });

  it('should apply the default config classes', () => {
    createHost();

    expect(classes('link')).toEqual([
      'cdk-menu-item',
      'ids-menu-item',
      'ids-menu-item-compact',
      'ids-menu-item-surface',
      'ids-menu-item-text',
    ]);
  });

  it('should use the provided default config', () => {
    TestBed.overrideProvider(IDS_MENU_ITEM_DEFAULT_CONFIG, { useValue: { appearance: 'filled', size: 'dense', variant: 'light' } });
    createHost();

    expect(classes('link')).toEqual([
      'cdk-menu-item',
      'ids-menu-item',
      'ids-menu-item-dense',
      'ids-menu-item-filled',
      'ids-menu-item-light',
    ]);
  });

  it('should apply the appearance, size, variant and disabled classes', () => {
    createHost({ appearance: 'filled', size: 'comfortable', variant: 'light', disabled: true });

    expect(classes()).toEqual([
      'cdk-menu-item',
      'ids-menu-item',
      'ids-menu-item-comfortable',
      'ids-menu-item-disabled',
      'ids-menu-item-filled',
      'ids-menu-item-light',
    ]);
  });

  it('should render an icon-only item without label', () => {
    createHost({ label: undefined, icons: true });

    expect(classes()).toContain('ids-menu-item-no-label');
    expect(item('button').querySelector('.ids-menu-item-label')).toBeNull();
  });

  it('should project the leading icon before and the trailing icon after the label', () => {
    createHost({ icons: true });

    const children = Array.from(item('button').children).map((child) => child.getAttribute('fontIcon') ?? child.className);
    expect(children).toEqual([
      'home',
      'ids-menu-item-label--wrapper',
      'chevron_right',
    ]);
  });
});

describe('IdsMenuItemComponent links', () => {
  it('should remove and restore the href of a plain link', () => {
    createHost({ disabled: true });
    const link = item<HTMLAnchorElement>('link');

    expect(link.hasAttribute('href')).toBe(false);
    expect(link.getAttribute('data-href')).toBe(`${location.origin}/plain`);

    set({ disabled: false });
    expect(link.href).toBe(`${location.origin}/plain`);
    expect(link.hasAttribute('data-href')).toBe(false);
  });

  it('should remove and restore the href of a router link', () => {
    createHost();
    const link = item<HTMLAnchorElement>('router-link');

    set({ disabled: true });
    expect(link.hasAttribute('href')).toBe(false);
    expect(link.hasAttribute('data-href')).toBe(false);

    set({ disabled: false });
    expect(link.getAttribute('href')).toBe('/router');
  });
});

describe('IdsMenuItemComponent accessibility', () => {
  it('should expose every item as a menuitem', () => {
    createHost();

    const roles = [
      'button',
      'link',
      'router-link',
    ].map((testId) => item(testId as 'button').getAttribute('role'));
    expect(roles).toEqual([
      'menuitem',
      'menuitem',
      'menuitem',
    ]);
  });

  it('should mark disabled items with disabled and aria-disabled', () => {
    createHost({ disabled: true });

    expect(item('button').hasAttribute('disabled')).toBe(true);
    expect(item('button').getAttribute('aria-disabled')).toBe('true');
    expect(item('link').getAttribute('aria-disabled')).toBe('true');

    set({ disabled: false });
    expect(item('button').hasAttribute('disabled')).toBe(false);
    expect(item('button').hasAttribute('aria-disabled')).toBe(false);
  });

  it.each<{ name: string, state: HostState }>([
    { name: 'labelled items', state: {} },
    { name: 'icon-only item with aria-label', state: { label: undefined, icons: true, ariaLabel: 'Home' } },
    { name: 'labelled item with icons', state: { icons: true } },
    { name: 'disabled items', state: { disabled: true } },
    { name: 'filled light items', state: { appearance: 'filled', variant: 'light' } },
  ])('should have no axe violations: $name', async({ state }) => {
    createHost(state);

    expect(await axe(fixture.nativeElement)).toHaveNoViolations();
  });
});
