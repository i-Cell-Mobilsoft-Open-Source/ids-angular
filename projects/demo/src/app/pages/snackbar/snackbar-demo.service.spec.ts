import { SnackbarDemoService } from './snackbar-demo.service';

import { WidgetDocsService } from '../../services/widget-docs.service';

import { OverlayContainer } from '@angular/cdk/overlay';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { IdsSnackbarGroupComponent, IdsSnackbarService } from '@i-cell/ids-angular/snackbar';
import { TranslateService } from '@ngx-translate/core';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const groupTemplate = readFileSync(join(__dirname, '../../../../../widgets/snackbar/snackbar-group.component.html'), 'utf8')
  .replace(/\s+\[@snackbarAnimation\]="[\s\S]*?"/u, '')
  .replace(/\s+\(@snackbarAnimation\.(?:start|done)\)="[^"]*"/gu, '');

describe('SnackbarDemoService preview configuration', () => {
  let service: SnackbarDemoService;
  let overlay: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        SnackbarDemoService,
        provideRouter([]),
        { provide: TranslateService, useValue: {} },
        { provide: WidgetDocsService, useValue: { getDescription: jest.fn().mockReturnValue(signal('')) } },
      ],
    });
    TestBed.overrideComponent(IdsSnackbarGroupComponent, {
      set: { animations: [], template: groupTemplate },
    });
    service = TestBed.inject(SnackbarDemoService);
    overlay = TestBed.inject(OverlayContainer).getContainerElement();
    service.model.allowDismiss = true;
    service.helperModel.useAction = true;
  });

  it('shares snackbar size and button appearance across all buttons', () => {
    service.helperModel.defaultSize = 'spacious';
    service.openSnackbar();
    TestBed.tick();

    expect(overlay.querySelector('ids-snackbar-group')?.classList).toContain('ids-snackbar-group-spacious');
    expect(overlay.querySelector('[idsButton]')?.classList).toContain('ids-button-spacious');
    expect(overlay.querySelector('[idsIconButton]')?.classList).toContain('ids-icon-button-spacious');

    service.model.buttonAppearance = 'text';
    service.openSnackbar();
    TestBed.tick();

    const snackbars = overlay.querySelectorAll('ids-snackbar');
    expect(snackbars).toHaveLength(2);
    expect(snackbars[0].querySelector('[idsButton]')?.classList).toContain('ids-button-outlined');
    expect(snackbars[0].querySelector('[idsIconButton]')?.classList).toContain('ids-icon-button-standard');
    expect(snackbars[1].querySelector('[idsButton]')?.classList).toContain('ids-button-text');
    expect(snackbars[1].querySelector('[idsIconButton]')?.classList).toContain('ids-icon-button-standard');
    expect(snackbars[1].querySelector('[idsButton]')?.classList).toContain('ids-button-spacious');
    expect(snackbars[1].querySelector('[idsIconButton]')?.classList).toContain('ids-icon-button-spacious');
  });

  it('replaces the preview when its configuration changes without changing the root service', () => {
    const rootService = TestBed.inject(IdsSnackbarService);
    service.openSnackbar();
    TestBed.tick();

    service.helperModel.defaultSize = 'compact';
    service.helperModel.position = 'top-right';
    service.helperModel.viewportMargin = 24;
    service.helperModel.newestAtStartPosition = true;
    service.openSnackbar();
    TestBed.tick();

    const group = overlay.querySelector('ids-snackbar-group');
    expect(overlay.querySelectorAll('ids-snackbar')).toHaveLength(1);
    expect(group?.classList).toContain('ids-snackbar-group-compact');
    expect(group?.classList).toContain('ids-snackbar-group-position-top-right');
    expect(group?.classList).toContain('ids-snackbar-group-newest-at-start');
    expect(overlay.querySelector<HTMLElement>('.cdk-overlay-pane')?.style.marginTop).toBe('24px');
    expect(rootService.snackbars()).toHaveLength(0);
  });

  it('clears the preview on reset and restores the default size', () => {
    service.helperModel.defaultSize = 'spacious';
    service.openSnackbar();
    TestBed.tick();

    service.reset();
    TestBed.tick();
    expect(overlay.querySelector('ids-snackbar-group')).toBeNull();

    service.openSnackbar();
    TestBed.tick();
    expect(overlay.querySelector('ids-snackbar-group')?.classList).toContain('ids-snackbar-group-comfortable');
  });
});
