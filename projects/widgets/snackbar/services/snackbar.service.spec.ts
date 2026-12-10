/// <reference types="node" />

import { IdsSnackbarService } from './snackbar.service';

import { IDS_SNACKBAR_DEFAULT_CONFIG } from '../snackbar-defaults';
import { IdsSnackbarGroupComponent } from '../snackbar-group.component';
import { IdsSnackbarData } from '../types/snackbar-data.type';
import { IdsSnackbarPosition } from '../types/snackbar-position.type';

import { OverlayContainer } from '@angular/cdk/overlay';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Keep the production data bindings; these tests do not exercise legacy animations.
const groupTemplateWithoutAnimations = readFileSync(join(__dirname, '../snackbar-group.component.html'), 'utf8')
  .replace(/\s+\[@snackbarAnimation\]="[\s\S]*?"/u, '')
  .replace(/\s+\(@snackbarAnimation\.(?:start|done)\)="[^"]*"/gu, '');

function disableGroupAnimations(): void {
  TestBed.overrideComponent(IdsSnackbarGroupComponent, {
    set: { animations: [], template: groupTemplateWithoutAnimations },
  });
}

describe('IdsSnackbarService', () => {
  let service: IdsSnackbarService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });
    disableGroupAnimations();
  });

  afterEach(() => {
    service.clear();
  });

  it('should be created', () => {
    service = TestBed.inject(IdsSnackbarService);
    expect(service).toBeTruthy();
  });

  it('passes icon settings through the group and preserves defaults when omitted', () => {
    service = TestBed.inject(IdsSnackbarService);
    const cases: [Partial<IdsSnackbarData>, string | null][] = [
      [
        {},
        'information-circle-outline',
      ],
      [
        { useDefaultIcon: undefined },
        'information-circle-outline',
      ],
      [
        { useDefaultIcon: true },
        'information-circle-outline',
      ],
      [
        { useDefaultIcon: false },
        null,
      ],
      [
        { useDefaultIcon: false, icon: 'warning-outline' },
        'warning-outline',
      ],
      [
        { useDefaultIcon: true, icon: 'warning-outline' },
        'warning-outline',
      ],
      [
        { useDefaultIcon: true, icon: '' },
        null,
      ],
      [
        { useDefaultIcon: false, icon: '' },
        null,
      ],
    ];
    for (const [data] of cases) {
      service.add({ message: 'Icon test', allowDismiss: true, ...data });
    }
    TestBed.tick();
    const snackbars = TestBed.inject(OverlayContainer).getContainerElement().querySelectorAll('ids-snackbar');
    expect(snackbars).toHaveLength(cases.length);
    cases.forEach(([
      , expectedIcon,
    ], index) => {
      const leadingElement = snackbars[index].querySelector('.ids-snackbar__leading-element');
      expect(leadingElement?.querySelector('ids-icon')?.getAttribute('fontIcon') ?? null).toBe(expectedIcon);
      if (expectedIcon === null) {
        expect(leadingElement).toBeNull();
      }
      expect(snackbars[index].querySelector('[idsIconButton] ids-icon')?.getAttribute('fontIcon')).toBe('close');
    });
  });

  it.each(Object.values(IdsSnackbarPosition))('should leave spacing to the group at %s by default', (position) => {
    TestBed.overrideProvider(IDS_SNACKBAR_DEFAULT_CONFIG, { useValue: { position } });
    service = TestBed.inject(IdsSnackbarService);
    service.add({ message: 'First snackbar' });
    service.add({ message: 'Second snackbar' });
    TestBed.tick();
    service.update();

    const container = TestBed.inject(OverlayContainer).getContainerElement();
    const panel = container.querySelector<HTMLElement>('.cdk-overlay-pane')!;
    expect(panel.style.marginTop || '0px').toBe('0px');
    expect(panel.style.marginBottom || '0px').toBe('0px');
    expect(panel.style.marginLeft || '0px').toBe('0px');
    expect(panel.style.marginRight || '0px').toBe('0px');
    expect(panel.querySelectorAll('ids-snackbar')).toHaveLength(2);
  });

  it('should preserve an explicitly configured viewport margin', () => {
    TestBed.overrideProvider(IDS_SNACKBAR_DEFAULT_CONFIG, { useValue: { viewportMargin: 32 } });
    service = TestBed.inject(IdsSnackbarService);
    service.add({ message: 'Custom viewport margin' });
    TestBed.tick();
    service.update();

    const panel = TestBed.inject(OverlayContainer).getContainerElement().querySelector<HTMLElement>('.cdk-overlay-pane')!;
    expect(panel.style.marginBottom).toBe('32px');
  });
});

describe('IdsSnackbarService button configuration', () => {
  let service: IdsSnackbarService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: IDS_SNACKBAR_DEFAULT_CONFIG, useValue: { size: 'spacious', buttonAppearance: 'text' } },
      ],
    });
    disableGroupAnimations();
    service = TestBed.inject(IdsSnackbarService);
  });

  afterEach(() => service.clear());

  it.each([
    '',
    'Close',
  ])('passes button settings through the real group with close label "%s"', (closeButtonLabel) => {
    service.add({
      message: 'Project defaults', actions: [{ label: 'Action', action: jest.fn() }], allowDismiss: true,
    });
    service.add({
      message: 'Custom settings',
      actions: [{ label: 'Custom action', action: jest.fn() }],
      allowDismiss: true,
      closeButtonLabel,
      buttonAppearance: 'filled',
    });
    TestBed.tick();
    const snackbars = TestBed.inject(OverlayContainer).getContainerElement().querySelectorAll('ids-snackbar');
    const defaultButtons = snackbars[0].querySelectorAll('button');
    expect(defaultButtons[0].classList).toContain('ids-button-spacious');
    expect(defaultButtons[0].classList).toContain('ids-button-text');
    expect(defaultButtons[1].classList).toContain('ids-icon-button-spacious');
    expect(defaultButtons[1].classList).toContain('ids-icon-button-standard');
    const customButtons = snackbars[1].querySelectorAll('button');
    expect(customButtons[0].classList).toContain('ids-button-spacious');
    expect(customButtons[0].classList).toContain('ids-button-filled');
    const closePrefix = closeButtonLabel ? 'ids-button' : 'ids-icon-button';
    expect(customButtons[1].classList).toContain(`${closePrefix}-spacious`);
    expect(customButtons[1].classList).toContain(`${closePrefix}-filled`);
    customButtons[1].click();
    TestBed.tick();
    expect(service.snackbars()).toHaveLength(1);
  });

  it('applies a per-snackbar size to the snackbar and all of its buttons', () => {
    service.add({ message: 'Default size', actions: [{ label: 'Action', action: jest.fn() }], allowDismiss: true });
    service.add({ message: 'Compact', size: 'compact', actions: [{ label: 'Action', action: jest.fn() }], allowDismiss: true });
    TestBed.tick();
    const snackbars = TestBed.inject(OverlayContainer).getContainerElement().querySelectorAll('ids-snackbar');
    expect(snackbars[0].classList).toContain('ids-snackbar-spacious');
    expect(snackbars[0].querySelector('[idsButton]')?.classList).toContain('ids-button-spacious');
    expect(snackbars[1].classList).toContain('ids-snackbar-compact');
    expect(snackbars[1].classList).not.toContain('ids-snackbar-spacious');
    expect(snackbars[1].querySelector('[idsButton]')?.classList).toContain('ids-button-compact');
    expect(snackbars[1].querySelector('[idsIconButton]')?.classList).toContain('ids-icon-button-compact');
  });
});
