import { IDS_SNACKBAR_DEFAULT_CONFIG, IDS_SNACKBAR_DEFAULT_CONFIG_FACTORY, IdsSnackbarDefaultConfig, MIN_DURATION, READ_SPEED_PER_ACTION, READ_SPEED_PER_CHAR } from './snackbar-defaults';
import { IdsSnackbarAction } from './types/snackbar-data.type';
import { IdsSnackbarVariant, IdsSnackbarVariantType } from './types/snackbar-variant.type';

import { A11yModule } from '@angular/cdk/a11y';
import { AfterViewInit, ChangeDetectionStrategy, Component, computed, input, OnDestroy, output, ViewEncapsulation } from '@angular/core';
import { IdsButtonAppearanceType, IdsButtonComponent, IdsButtonVariant } from '@i-cell/ids-angular/button';
import { coerceBooleanAttribute, ComponentBaseWithDefaults, IdsSizeType } from '@i-cell/ids-angular/core';
import { IdsIconComponent } from '@i-cell/ids-angular/icon';
import { IdsIconButtonAppearanceType, IdsIconButtonComponent } from '@i-cell/ids-angular/icon-button';
import { Subject, timer } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'ids-snackbar',
  imports: [
    IdsIconButtonComponent,
    IdsIconComponent,
    IdsButtonComponent,
    A11yModule,
  ],
  templateUrl: './snackbar.component.html',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.role]': '_role()',
    '(mouseenter)': '_onMouseEnter()',
    '(mouseleave)': '_onMouseLeave()',
  },
})
export class IdsSnackbarComponent extends ComponentBaseWithDefaults<IdsSnackbarDefaultConfig> implements AfterViewInit, OnDestroy {
  protected override get _hostName(): string {
    return 'snackbar';
  }

  private readonly _autoCloseSubject = new Subject<void>();

  protected readonly _defaultConfig = this._getDefaultConfig(IDS_SNACKBAR_DEFAULT_CONFIG_FACTORY(), IDS_SNACKBAR_DEFAULT_CONFIG);

  public size = input<IdsSizeType | undefined>();
  public actionButtonAppearance = input<IdsButtonAppearanceType | undefined>();
  public actionButtonSize = input<IdsSizeType | undefined>();
  public closeButtonSize = input<IdsSizeType | undefined>();
  public closeLabelButtonAppearance = input<IdsButtonAppearanceType | undefined>();
  public closeIconButtonAppearance = input<IdsIconButtonAppearanceType | undefined>();

  protected _actionButtonAppearance = computed(() => this.actionButtonAppearance() ?? this._defaultConfig.actionButtonAppearance);
  protected _closeLabelButtonAppearance = computed(() =>
    this.closeLabelButtonAppearance() ?? this._defaultConfig.closeLabelButtonAppearance,
  );

  protected _closeIconButtonAppearance = computed(() =>
    this.closeIconButtonAppearance() ?? this._defaultConfig.closeIconButtonAppearance,
  );

  protected _actionButtonSize = computed(() =>
    this.actionButtonSize() ?? this._defaultConfig.actionButtonSize ?? this.size() ?? this._defaultConfig.size,
  );

  protected _closeButtonSize = computed(() =>
    this.closeButtonSize() ?? this._defaultConfig.closeButtonSize ?? this.size() ?? this._defaultConfig.size,
  );

  public message = input.required<string>();
  public variant = input<IdsSnackbarVariantType | undefined>();
  public icon = input<string | undefined>();
  public useDefaultIcon = input<boolean, boolean | undefined>(true, {
    transform: (value) => (value === undefined ? true : coerceBooleanAttribute(value)),
  });

  protected _variant = computed(() => this.variant() ?? IdsSnackbarVariant.INFO);
  public actions = input<IdsSnackbarAction[] | undefined>([]);
  public allowDismiss = input<boolean, boolean | undefined>(false, { transform: coerceBooleanAttribute });
  public closeButtonLabel = input<string | undefined>();
  public autoClose = input<boolean, boolean | undefined>(false, { transform: coerceBooleanAttribute });
  public urgent = input<boolean, boolean | undefined>(false, { transform: coerceBooleanAttribute });

  public closed = output<void>();

  private _canAutoClose = computed(() => this.autoClose());
  private _duration = computed(() => {
    const actionReadDuration = (this.actions()?.length ?? 0) * READ_SPEED_PER_ACTION;
    return Math.max(this.message().length * READ_SPEED_PER_CHAR + actionReadDuration, MIN_DURATION);
  });

  protected _hostClasses = computed(() =>
    this._getHostClasses([
      this._variant(),
      this.allowDismiss() && !this.closeButtonLabel() ? 'width-close-x-button' : null,
      this.allowDismiss() && !this.closeButtonLabel() ? [
        'close-button-size',
        this._closeButtonSize(),
      ] : null,
    ]),
  );

  protected _role = computed(() => (this.urgent() ? 'alert' : 'status'));
  protected _buttonVariant = computed(() =>
    (this._variant() === IdsSnackbarVariant.DARK ? IdsButtonVariant.LIGHT : IdsButtonVariant.SURFACE),
  );

  private _defaultIcon = computed<string | null>(() => {
    switch (this._variant()) {
      case IdsSnackbarVariant.DARK:
        return null;
      case IdsSnackbarVariant.INFO:
        return 'information-circle-outline';
      case IdsSnackbarVariant.SUCCESS:
        return 'done-circle-outline';
      case IdsSnackbarVariant.WARNING:
        return 'warning-outline';
      case IdsSnackbarVariant.ERROR:
        return 'alert-circle-outline';

      default:
        return null;
    }
  });

  protected _safeIcon = computed(() => this.icon() ?? (this.useDefaultIcon() ? this._defaultIcon() : null));

  protected _onMouseEnter(): void {
    this._stopTimer();
  }

  protected _onMouseLeave(): void {
    this._startTimer();
  }

  private _startTimer(): void {
    if (this._canAutoClose()) {
      timer(this._duration())
        .pipe(takeUntil(this._autoCloseSubject))
        .subscribe(() => {
          this.close();
        });
    }
  }

  private _stopTimer(): void {
    if (this._canAutoClose()) {
      this._autoCloseSubject.next();
    }
  }

  public ngAfterViewInit(): void {
    this._startTimer();
  }

  public close(): void {
    this._stopTimer();
    this.closed.emit();
  }

  public callAction(action: () => void): void {
    action();
    this.close();
  }

  public ngOnDestroy(): void {
    this._autoCloseSubject.complete();
  }
}
