import { IdsNestedBlockScrollStrategy } from './nested-block-scroll-strategy';
import {
  IDS_OVERLAY_PANEL_DEFAULT_CONFIG,
  IDS_OVERLAY_PANEL_DEFAULT_CONFIG_FACTORY,
  IdsOverlayPanelDefaultConfig,
} from './overlay-panel-defaults';
import { IdsOverlayScrollLockService } from './overlay-scroll-lock.service';
import { IdsOverlayPanelAppearanceType } from './types/overlay-panel-appearance.type';
import { IdsOverlayPanelVariantType } from './types/overlay-panel-variant.type';

import { A11yModule, CdkTrapFocus } from '@angular/cdk/a11y';
import { CdkMenu } from '@angular/cdk/menu';
import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  ConnectedPosition,
  OverlayModule,
} from '@angular/cdk/overlay';
import { NgClass } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  computed,
  Component,
  contentChild,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { ComponentBaseWithDefaults, IdsDocumentScrollStrategyService, IdsSizeType } from '@i-cell/ids-angular/core';

const defaultConfig = IDS_OVERLAY_PANEL_DEFAULT_CONFIG_FACTORY();

@Component({
  selector: 'ids-overlay-panel',
  imports: [
    OverlayModule,
    A11yModule,
    NgClass,
  ],
  templateUrl: './overlay-panel.component.html',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
})
export class IdsOverlayPanelComponent extends ComponentBaseWithDefaults<IdsOverlayPanelDefaultConfig> {
  protected override get _hostName(): string {
    return 'overlay-panel';
  }

  protected readonly _defaultConfig = this._getDefaultConfig(defaultConfig, IDS_OVERLAY_PANEL_DEFAULT_CONFIG);

  private readonly _documentScrollStrategy = inject(IdsDocumentScrollStrategyService);
  private readonly _overlayPanelDestroyRef = inject(DestroyRef);
  private readonly _overlayScrollLock = inject(IdsOverlayScrollLockService);

  public open = model<boolean>(false);
  public origin = input.required<CdkOverlayOrigin | ElementRef>();
  public positions = input<ConnectedPosition[]>(this._defaultConfig.positions);

  public appearance = input<IdsOverlayPanelAppearanceType>(this._defaultConfig.appearance);
  public size = input<IdsSizeType>(this._defaultConfig.size);
  public variant = input<IdsOverlayPanelVariantType>(this._defaultConfig.variant);
  public panelClasses = input<string>('');
  public width = input<string | number>();
  public autoFocus = input<unknown, boolean>(true, { transform: booleanAttribute });
  public attached = output<void>();
  private readonly _overlayDir = viewChild(CdkConnectedOverlay);

  protected readonly _scrollStrategy = new IdsNestedBlockScrollStrategy(
    this._documentScrollStrategy.create(),
    this._overlayScrollLock,
  );

  protected _hasCdkMenu = computed(() => !!this._cdkMenu());
  private _cdkMenu = contentChild(CdkMenu, { descendants: true });
  private _focusTrap = viewChild(CdkTrapFocus);
  private _markedScrollAncestors: HTMLElement[] = [];

  constructor() {
    super();

    this._overlayPanelDestroyRef.onDestroy(() => this._unmarkOriginScrollAncestors());

    effect(() => {
      if (this._focusTrap() && this.autoFocus()) {
        this._focusTrap()?.focusTrap.focusInitialElementWhenReady({ preventScroll: true });
      }
    });

    effect(() => {
      const overlayRef = this._overlayDir()?.overlayRef;
      const overlayWidth = this.width();

      untracked(() => overlayRef?.updateSize({ width: overlayWidth }));
    });
  }

  public toggle(): void {
    if (this.open()) {
      this._close();

      return;
    }

    this._markOriginScrollAncestors();
    this.open.set(true);
  }

  public updatePosition(): void {
    this._overlayDir()?.overlayRef?.updatePosition();
  }

  public updateSize(width: string | number | undefined = this.width()): void {
    this._overlayDir()?.overlayRef?.updateSize({ width });
  }

  protected _close(): void {
    if (this.open()) {
      this.open.set(false);
    }

    this._unmarkOriginScrollAncestors();
  }

  protected _overlayAttached(): void {
    this._markOriginScrollAncestors();
    this._scrollStrategy.refresh();
    this.attached.emit();
  }

  private _markOriginScrollAncestors(): void {
    this._unmarkOriginScrollAncestors();

    const scrollableAncestors = this._overlayScrollLock.getScrollableAncestors(this.origin());

    this._overlayScrollLock.markScrollLockTargets(scrollableAncestors);
    this._markedScrollAncestors = scrollableAncestors;
    this._scrollStrategy.setScrollLockTargets(scrollableAncestors);
  }

  private _unmarkOriginScrollAncestors(): void {
    this._overlayScrollLock.unmarkScrollLockTargets(this._markedScrollAncestors);
    this._markedScrollAncestors = [];
    this._scrollStrategy.setScrollLockTargets([]);
  }

  protected _panelClasses = computed(() => this._getHostClasses([
    this.appearance(),
    this.size(),
    this.variant(),
    this._hasCdkMenu() ? 'has-menu' : null,
  ]),
  );

  protected _hostClasses = computed(() => '');
}
