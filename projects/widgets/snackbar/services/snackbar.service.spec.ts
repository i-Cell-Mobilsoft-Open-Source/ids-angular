import { IdsSnackbarService } from './snackbar.service';

import { IDS_SNACKBAR_DEFAULT_CONFIG } from '../snackbar-defaults';
import { IdsSnackbarGroupComponent } from '../snackbar-group.component';
import { IdsSnackbarPosition } from '../types/snackbar-position.type';

import { OverlayContainer } from '@angular/cdk/overlay';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

describe('IdsSnackbarService', () => {
  let service: IdsSnackbarService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });
    // These service tests cover overlay positioning, independently of group animations.
    TestBed.overrideComponent(IdsSnackbarGroupComponent, {
      set: {
        animations: [],
        template: `
          @for (snackbar of snackbars(); track snackbar.id) {
            <ids-snackbar [message]="snackbar.message" />
          }
        `,
      },
    });
  });

  afterEach(() => {
    service.clear();
  });

  it('should be created', () => {
    service = TestBed.inject(IdsSnackbarService);
    expect(service).toBeTruthy();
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
