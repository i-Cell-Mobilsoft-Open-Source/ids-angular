import { IDS_SNACKBAR_DEFAULT_CONFIG, IdsSnackbarDefaultConfig } from './snackbar-defaults';
import { IdsSnackbarComponent } from './snackbar.component';
import { IdsSnackbarVariantType } from './types/snackbar-variant.type';

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IdsSize } from '@i-cell/ids-angular/core';

describe('IdsSnackbarComponent icons', () => {
  let fixture: ComponentFixture<IdsSnackbarComponent>;
  const variants: [IdsSnackbarVariantType, string | null][] = [
    [
      'dark',
      null,
    ],
    [
      'info',
      'information-circle-outline',
    ],
    [
      'success',
      'done-circle-outline',
    ],
    [
      'warning',
      'warning-outline',
    ],
    [
      'error',
      'alert-circle-outline',
    ],
  ];

  function leadingIcon(): Element | null {
    return fixture.nativeElement.querySelector('.ids-snackbar__leading-element ids-icon');
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [IdsSnackbarComponent] });
    fixture = TestBed.createComponent(IdsSnackbarComponent);
    fixture.componentRef.setInput('message', 'Icon test');
  });

  it.each(variants)('preserves the default icon for %s when the flag is omitted, true or undefined', (variant, icon) => {
    fixture.componentRef.setInput('variant', variant);
    fixture.detectChanges();
    expect(leadingIcon()?.getAttribute('fontIcon') ?? null).toBe(icon);
    for (const useDefaultIcon of [
      true,
      undefined,
    ]) {
      fixture.componentRef.setInput('useDefaultIcon', useDefaultIcon);
      fixture.detectChanges();
      expect(leadingIcon()?.getAttribute('fontIcon') ?? null).toBe(icon);
    }
  });

  it.each(variants)('supports disabling defaults, custom icons and empty icons for %s', (variant) => {
    fixture.componentRef.setInput('variant', variant);
    for (const useDefaultIcon of [
      true,
      false,
    ]) {
      fixture.componentRef.setInput('useDefaultIcon', useDefaultIcon);
      fixture.componentRef.setInput('icon', 'warning-outline');
      fixture.detectChanges();
      expect(leadingIcon()?.getAttribute('fontIcon')).toBe('warning-outline');
      fixture.componentRef.setInput('icon', '');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.ids-snackbar__leading-element')).toBeNull();
    }
    fixture.componentRef.setInput('icon', undefined);
    fixture.componentRef.setInput('allowDismiss', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.ids-snackbar__leading-element')).toBeNull();
    expect(fixture.nativeElement.querySelector('[idsIconButton] ids-icon')?.getAttribute('fontIcon')).toBe('close');
  });

  it('updates icons when the flag, variant or custom icon changes', () => {
    fixture.componentRef.setInput('useDefaultIcon', false);
    fixture.detectChanges();
    expect(leadingIcon()).toBeNull();
    fixture.componentRef.setInput('useDefaultIcon', true);
    fixture.detectChanges();
    expect(leadingIcon()?.getAttribute('fontIcon')).toBe('information-circle-outline');
    fixture.componentRef.setInput('variant', 'success');
    fixture.detectChanges();
    expect(leadingIcon()?.getAttribute('fontIcon')).toBe('done-circle-outline');
    fixture.componentRef.setInput('icon', 'warning-outline');
    fixture.componentRef.setInput('useDefaultIcon', false);
    fixture.detectChanges();
    expect(leadingIcon()?.getAttribute('fontIcon')).toBe('warning-outline');
    fixture.componentRef.setInput('icon', undefined);
    fixture.detectChanges();
    expect(leadingIcon()).toBeNull();
    fixture.componentRef.setInput('useDefaultIcon', undefined);
    fixture.detectChanges();
    expect(leadingIcon()?.getAttribute('fontIcon')).toBe('done-circle-outline');
  });
});

let buttonFixture: ComponentFixture<IdsSnackbarComponent>;
const buttonAction = jest.fn();

function configuredButtons(): HTMLButtonElement[] {
  return Array.from(buttonFixture.nativeElement.querySelectorAll('button'));
}

function createWithButtons(config?: IdsSnackbarDefaultConfig): void {
  TestBed.configureTestingModule({
    imports: [IdsSnackbarComponent],
    providers: config ? [
      {
        provide: IDS_SNACKBAR_DEFAULT_CONFIG,
        useValue: config,
      },
    ] : [],
  });
  buttonFixture = TestBed.createComponent(IdsSnackbarComponent);
  buttonFixture.componentRef.setInput('message', 'Test message');
  buttonFixture.componentRef.setInput('actions', [{ label: 'Action', action: buttonAction }]);
  buttonFixture.componentRef.setInput('allowDismiss', true);
  buttonFixture.detectChanges();
  buttonAction.mockClear();
}

describe('IdsSnackbarComponent size', () => {
  it.each(Object.values(IdsSize))('inherits the application-wide %s size for the snackbar and all buttons', (size) => {
    createWithButtons({ size });
    expect(buttonFixture.nativeElement.classList).toContain(`ids-snackbar-${size}`);
    expect(configuredButtons()[0].classList).toContain(`ids-button-${size}`);
    expect(configuredButtons()[1].classList).toContain(`ids-icon-button-${size}`);
    buttonFixture.componentRef.setInput('closeButtonLabel', 'Close');
    buttonFixture.detectChanges();
    expect(configuredButtons()[1].classList).toContain(`ids-button-${size}`);
  });

  it.each(Object.values(IdsSize))('overrides the application-wide size with %s for the snackbar and all buttons', (size) => {
    createWithButtons({ size: size === 'dense' ? 'compact' : 'dense' });
    buttonFixture.componentRef.setInput('size', size);
    buttonFixture.detectChanges();
    expect(buttonFixture.nativeElement.classList).toContain(`ids-snackbar-${size}`);
    expect(configuredButtons()[0].classList).toContain(`ids-button-${size}`);
    expect(configuredButtons()[1].classList).toContain(`ids-icon-button-${size}`);
    buttonFixture.componentRef.setInput('closeButtonLabel', 'Close');
    buttonFixture.detectChanges();
    for (const button of configuredButtons()) {
      expect(button.classList).toContain(`ids-button-${size}`);
    }
  });

  it('restores the application-wide size when the snackbar size is cleared', () => {
    createWithButtons({ size: 'spacious' });
    buttonFixture.componentRef.setInput('size', 'dense');
    buttonFixture.detectChanges();
    buttonFixture.componentRef.setInput('size', undefined);
    buttonFixture.detectChanges();
    expect(buttonFixture.nativeElement.classList).toContain('ids-snackbar-spacious');
    expect(buttonFixture.nativeElement.classList).not.toContain('ids-snackbar-dense');
    expect(configuredButtons()[0].classList).toContain('ids-button-spacious');
    expect(configuredButtons()[1].classList).toContain('ids-icon-button-spacious');
  });
});

describe('IdsSnackbarComponent button configuration', () => {
  it('uses outlined action buttons, a standard icon close button and the default snackbar size', () => {
    createWithButtons();
    const [
      actionButton,
      closeButton,
    ] = configuredButtons();
    expect(actionButton.classList).toContain('ids-button-outlined');
    expect(actionButton.classList).toContain('ids-button-comfortable');
    expect(closeButton.classList).toContain('ids-icon-button-standard');
    expect(closeButton.classList).toContain('ids-icon-button-comfortable');

    buttonFixture.componentRef.setInput('closeButtonLabel', 'Close');
    buttonFixture.detectChanges();
    for (const button of configuredButtons()) {
      expect(button.classList).toContain('ids-button-outlined');
    }
  });

  it.each([
    'filled',
    'outlined',
    'text',
  ])('applies %s to actions and both close button forms', (appearance) => {
    createWithButtons();
    buttonFixture.componentRef.setInput('buttonAppearance', appearance);
    buttonFixture.detectChanges();
    expect(configuredButtons()[0].classList).toContain(`ids-button-${appearance}`);
    expect(configuredButtons()[1].classList).toContain(`ids-icon-button-${appearance === 'text' ? 'standard' : appearance}`);
    buttonFixture.componentRef.setInput('closeButtonLabel', 'Close');
    buttonFixture.detectChanges();
    for (const button of configuredButtons()) {
      expect(button.classList).toContain(`ids-button-${appearance}`);
    }
  });

  it('keeps the icon close button standard by default, but outlined when outlined is set explicitly', () => {
    createWithButtons();
    expect(configuredButtons()[0].classList).toContain('ids-button-outlined');
    expect(configuredButtons()[1].classList).toContain('ids-icon-button-standard');

    buttonFixture.componentRef.setInput('buttonAppearance', 'outlined');
    buttonFixture.detectChanges();
    expect(configuredButtons()[0].classList).toContain('ids-button-outlined');
    expect(configuredButtons()[1].classList).toContain('ids-icon-button-outlined');
    expect(configuredButtons()[1].classList).not.toContain('ids-icon-button-standard');
  });

  it('marks the host for close icon button spacing only when the icon close button is shown', () => {
    createWithButtons();
    expect(buttonFixture.nativeElement.classList).toContain('ids-snackbar-width-close-x-button');

    buttonFixture.componentRef.setInput('closeButtonLabel', 'Close');
    buttonFixture.detectChanges();
    expect(buttonFixture.nativeElement.classList).not.toContain('ids-snackbar-width-close-x-button');

    buttonFixture.componentRef.setInput('closeButtonLabel', undefined);
    buttonFixture.componentRef.setInput('allowDismiss', false);
    buttonFixture.detectChanges();
    expect(buttonFixture.nativeElement.classList).not.toContain('ids-snackbar-width-close-x-button');
  });

  it('updates all buttons and restores defaults when the appearance is cleared', () => {
    createWithButtons({ size: 'spacious' });
    buttonFixture.componentRef.setInput('buttonAppearance', 'text');
    buttonFixture.detectChanges();
    expect(configuredButtons()[0].classList).toContain('ids-button-spacious');
    expect(configuredButtons()[0].classList).toContain('ids-button-text');
    expect(configuredButtons()[1].classList).toContain('ids-icon-button-spacious');
    expect(configuredButtons()[1].classList).toContain('ids-icon-button-standard');

    buttonFixture.componentRef.setInput('buttonAppearance', 'filled');
    buttonFixture.detectChanges();
    expect(configuredButtons()[0].classList).toContain('ids-button-filled');
    expect(configuredButtons()[0].classList).not.toContain('ids-button-text');
    expect(configuredButtons()[1].classList).toContain('ids-icon-button-filled');
    expect(configuredButtons()[1].classList).not.toContain('ids-icon-button-standard');

    buttonFixture.componentRef.setInput('buttonAppearance', undefined);
    buttonFixture.detectChanges();
    expect(configuredButtons()[0].classList).toContain('ids-button-outlined');
    expect(configuredButtons()[1].classList).toContain('ids-icon-button-standard');
    buttonFixture.componentRef.setInput('closeButtonLabel', 'Close');
    buttonFixture.detectChanges();
    for (const button of configuredButtons()) {
      expect(button.classList).toContain('ids-button-spacious');
      expect(button.classList).toContain('ids-button-outlined');
    }
  });

  it('preserves variant selection and action/close behavior with customized buttons', () => {
    createWithButtons();
    const closed = jest.fn();
    buttonFixture.componentInstance.closed.subscribe(closed);
    buttonFixture.componentRef.setInput('variant', 'dark');
    buttonFixture.componentRef.setInput('buttonAppearance', 'text');
    buttonFixture.detectChanges();
    expect(configuredButtons()[0].classList).toContain('ids-button-light');
    expect(configuredButtons()[1].classList).toContain('ids-icon-button-light');
    configuredButtons()[0].click();
    expect(buttonAction).toHaveBeenCalledTimes(1);
    expect(closed).toHaveBeenCalledTimes(1);
    configuredButtons()[1].click();
    expect(closed).toHaveBeenCalledTimes(2);
    buttonFixture.componentRef.setInput('closeButtonLabel', 'Close');
    buttonFixture.detectChanges();
    closed.mockClear();
    configuredButtons()[1].click();
    expect(closed).toHaveBeenCalledTimes(1);
  });
});

describe('IdsSnackbarComponent container appearance', () => {
  let fixture: ComponentFixture<IdsSnackbarComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [IdsSnackbarComponent] });
    fixture = TestBed.createComponent(IdsSnackbarComponent);
    fixture.componentRef.setInput('message', 'Appearance test');
    fixture.componentRef.setInput('actions', [{ label: 'Action', action: jest.fn() }]);
    fixture.componentRef.setInput('allowDismiss', true);
  });

  it.each([
    '',
    'Close',
  ])('changes only button appearance with close label "%s", preserving the snackbar container', (closeButtonLabel) => {
    fixture.componentRef.setInput('closeButtonLabel', closeButtonLabel);
    fixture.componentRef.setInput('variant', 'success');
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const buttons = (): HTMLButtonElement[] => Array.from(host.querySelectorAll('button'));
    const container = host.querySelector<HTMLElement>('.ids-snackbar__content-wrapper')!;
    const hostClasses = host.className;
    const containerClasses = container.className;
    const containerStyle = container.getAttribute('style');

    for (const appearance of [
      'filled',
      'outlined',
      'text',
    ]) {
      fixture.componentRef.setInput('buttonAppearance', appearance);
      fixture.detectChanges();
      expect(buttons()[0].classList).toContain(`ids-button-${appearance}`);
      const closePrefix = closeButtonLabel ? 'ids-button' : 'ids-icon-button';
      const closeAppearance = !closeButtonLabel && appearance === 'text' ? 'standard' : appearance;
      expect(buttons()[1].classList).toContain(`${closePrefix}-${closeAppearance}`);
      expect(host.className).toBe(hostClasses);
      expect(host.classList).toContain('ids-snackbar-success');
      expect(container.className).toBe(containerClasses);
      expect(container.getAttribute('style')).toBe(containerStyle);
    }
  });
});

describe('IdsSnackbarComponent project defaults', () => {
  function create(appearance: IdsSnackbarDefaultConfig['buttonAppearance']): ComponentFixture<IdsSnackbarComponent> {
    TestBed.configureTestingModule({
      imports: [IdsSnackbarComponent],
      providers: [
        {
          provide: IDS_SNACKBAR_DEFAULT_CONFIG,
          useValue: { size: 'spacious', buttonAppearance: appearance },
        },
      ],
    });
    const fixture = TestBed.createComponent(IdsSnackbarComponent);
    fixture.componentRef.setInput('message', 'Configured snackbar');
    fixture.componentRef.setInput('actions', [{ label: 'Action', action: jest.fn() }]);
    fixture.componentRef.setInput('allowDismiss', true);
    fixture.detectChanges();
    return fixture;
  }

  it('uses the project appearance, allows snackbar overrides and restores the project appearance', () => {
    const fixture = create('text');
    const actionButton: HTMLButtonElement = fixture.nativeElement.querySelector('[idsButton]');
    const iconButton: HTMLButtonElement = fixture.nativeElement.querySelector('[idsIconButton]');
    expect(actionButton.classList).toContain('ids-button-text');
    expect(actionButton.classList).toContain('ids-button-spacious');
    expect(iconButton.classList).toContain('ids-icon-button-standard');
    expect(iconButton.classList).toContain('ids-icon-button-spacious');

    fixture.componentRef.setInput('buttonAppearance', 'filled');
    fixture.detectChanges();
    expect(actionButton.classList).toContain('ids-button-filled');
    expect(actionButton.classList).toContain('ids-button-spacious');
    expect(iconButton.classList).toContain('ids-icon-button-filled');
    expect(iconButton.classList).toContain('ids-icon-button-spacious');

    fixture.componentRef.setInput('buttonAppearance', undefined);
    fixture.detectChanges();
    expect(iconButton.classList).toContain('ids-icon-button-standard');
    fixture.componentRef.setInput('closeButtonLabel', 'Close');
    fixture.detectChanges();
    for (const button of fixture.nativeElement.querySelectorAll('[idsButton]')) {
      expect(button.classList).toContain('ids-button-spacious');
      expect(button.classList).toContain('ids-button-text');
    }
  });

  it('applies an explicit project appearance to the icon close button too', () => {
    const fixture = create('outlined');
    expect(fixture.nativeElement.querySelector('[idsButton]').classList).toContain('ids-button-outlined');
    expect(fixture.nativeElement.querySelector('[idsIconButton]').classList).toContain('ids-icon-button-outlined');
  });
});
