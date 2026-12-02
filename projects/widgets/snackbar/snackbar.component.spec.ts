import { IDS_SNACKBAR_DEFAULT_CONFIG } from './snackbar-defaults';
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

describe('IdsSnackbarComponent button configuration', () => {
  let fixture: ComponentFixture<IdsSnackbarComponent>;
  const action = jest.fn();

  function buttons(): HTMLButtonElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('button'));
  }

  beforeEach(async() => {
    await TestBed.configureTestingModule({ imports: [IdsSnackbarComponent] }).compileComponents();
    fixture = TestBed.createComponent(IdsSnackbarComponent);
    fixture.componentRef.setInput('message', 'Test message');
    fixture.componentRef.setInput('actions', [{ label: 'Action', action }]);
    fixture.componentRef.setInput('allowDismiss', true);
    fixture.detectChanges();
    action.mockClear();
  });

  it('keeps the default appearances and inherits the default snackbar size', () => {
    const [
      actionButton,
      closeButton,
    ] = buttons();
    expect(actionButton.classList).toContain('ids-button-outlined');
    expect(actionButton.classList).toContain('ids-button-comfortable');
    expect(closeButton.classList).toContain('ids-icon-button-standard');
    expect(closeButton.classList).toContain('ids-icon-button-comfortable');
    expect(fixture.nativeElement.classList).toContain('ids-snackbar-close-button-size-comfortable');
  });

  it.each(Object.values(IdsSize))('inherits %s for actions and both close button forms', (size) => {
    fixture.componentRef.setInput('size', size);
    fixture.detectChanges();
    expect(buttons()[0].classList).toContain(`ids-button-${size}`);
    expect(buttons()[1].classList).toContain(`ids-icon-button-${size}`);
    fixture.componentRef.setInput('closeButtonLabel', 'Close');
    fixture.detectChanges();
    expect(buttons()[1].classList).toContain(`ids-button-${size}`);
  });

  it.each([
    'filled',
    'outlined',
    'text',
  ])('supports %s for action and label close buttons', (appearance) => {
    fixture.componentRef.setInput('actionButtonAppearance', appearance);
    fixture.componentRef.setInput('closeLabelButtonAppearance', appearance);
    fixture.componentRef.setInput('closeButtonLabel', 'Close');
    fixture.detectChanges();
    for (const button of buttons()) {
      expect(button.classList).toContain(`ids-button-${appearance}`);
    }
  });

  it.each([
    'filled',
    'outlined',
    'standard',
  ])('supports %s for the close icon button', (appearance) => {
    fixture.componentRef.setInput('closeIconButtonAppearance', appearance);
    fixture.detectChanges();
    expect(buttons()[1].classList).toContain(`ids-icon-button-${appearance}`);
  });

  it('supports independent size overrides and restores inheritance when cleared', () => {
    fixture.componentRef.setInput('size', 'spacious');
    fixture.componentRef.setInput('actionButtonSize', 'dense');
    fixture.componentRef.setInput('closeButtonSize', 'compact');
    fixture.detectChanges();
    expect(buttons()[0].classList).toContain('ids-button-dense');
    expect(buttons()[1].classList).toContain('ids-icon-button-compact');
    expect(fixture.nativeElement.classList).toContain('ids-snackbar-close-button-size-compact');
    fixture.componentRef.setInput('closeButtonLabel', 'Close');
    fixture.detectChanges();
    expect(buttons()[1].classList).toContain('ids-button-compact');
    fixture.componentRef.setInput('actionButtonSize', undefined);
    fixture.componentRef.setInput('closeButtonSize', undefined);
    fixture.componentRef.setInput('actionButtonAppearance', 'text');
    fixture.detectChanges();
    expect(buttons()[0].classList).toContain('ids-button-spacious');
    expect(buttons()[1].classList).toContain('ids-button-spacious');
    fixture.componentRef.setInput('actionButtonAppearance', undefined);
    fixture.detectChanges();
    expect(buttons()[0].classList).toContain('ids-button-outlined');
    expect(buttons()[0].classList).not.toContain('ids-button-text');
  });

  it('preserves variant selection and action/close behavior with customized buttons', () => {
    const closed = jest.fn();
    fixture.componentInstance.closed.subscribe(closed);
    fixture.componentRef.setInput('variant', 'dark');
    fixture.componentRef.setInput('actionButtonAppearance', 'text');
    fixture.componentRef.setInput('closeIconButtonAppearance', 'filled');
    fixture.detectChanges();
    expect(buttons()[0].classList).toContain('ids-button-light');
    expect(buttons()[1].classList).toContain('ids-icon-button-light');
    buttons()[0].click();
    expect(action).toHaveBeenCalledTimes(1);
    expect(closed).toHaveBeenCalledTimes(1);
    buttons()[1].click();
    expect(closed).toHaveBeenCalledTimes(2);
    fixture.componentRef.setInput('closeButtonLabel', 'Close');
    fixture.detectChanges();
    closed.mockClear();
    buttons()[1].click();
    expect(closed).toHaveBeenCalledTimes(1);
  });
});

describe('IdsSnackbarComponent project defaults', () => {
  it('uses project settings, allows explicit overrides and restores defaults', () => {
    TestBed.configureTestingModule({
      imports: [IdsSnackbarComponent],
      providers: [
        {
          provide: IDS_SNACKBAR_DEFAULT_CONFIG,
          useValue: {
            size: 'spacious', actionButtonAppearance: 'text', actionButtonSize: 'dense',
            closeButtonSize: 'compact', closeLabelButtonAppearance: 'filled', closeIconButtonAppearance: 'outlined',
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(IdsSnackbarComponent);
    fixture.componentRef.setInput('message', 'Configured snackbar');
    fixture.componentRef.setInput('actions', [{ label: 'Action', action: jest.fn() }]);
    fixture.componentRef.setInput('allowDismiss', true);
    fixture.detectChanges();
    const actionButton: HTMLButtonElement = fixture.nativeElement.querySelector('[idsButton]');
    const iconButton: HTMLButtonElement = fixture.nativeElement.querySelector('[idsIconButton]');
    expect(actionButton.classList).toContain('ids-button-text');
    expect(actionButton.classList).toContain('ids-button-dense');
    expect(iconButton.classList).toContain('ids-icon-button-outlined');
    expect(iconButton.classList).toContain('ids-icon-button-compact');
    fixture.componentRef.setInput('actionButtonSize', 'comfortable');
    fixture.componentRef.setInput('actionButtonAppearance', 'filled');
    fixture.componentRef.setInput('closeButtonSize', 'spacious');
    fixture.componentRef.setInput('closeIconButtonAppearance', 'standard');
    fixture.detectChanges();
    expect(actionButton.classList).toContain('ids-button-comfortable');
    expect(actionButton.classList).toContain('ids-button-filled');
    expect(iconButton.classList).toContain('ids-icon-button-spacious');
    expect(iconButton.classList).toContain('ids-icon-button-standard');
    fixture.componentRef.setInput('actionButtonSize', undefined);
    fixture.componentRef.setInput('actionButtonAppearance', undefined);
    fixture.componentRef.setInput('closeButtonLabel', 'Close');
    fixture.detectChanges();
    expect(actionButton.classList).toContain('ids-button-dense');
    expect(actionButton.classList).toContain('ids-button-text');
    expect(fixture.nativeElement.querySelectorAll('[idsButton]')[1].classList).toContain('ids-button-filled');
  });
});
