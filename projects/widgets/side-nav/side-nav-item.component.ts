import { IDS_SIDE_NAV_PARENT } from './tokens/ids-side-nav-parent';
import { IDS_SIDE_NAV_ROUTER } from './tokens/ids-side-nav-router';

import { ConnectedPosition } from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  contentChild,
  contentChildren,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
  TemplateRef,
  viewChild,
  untracked,
  afterEveryRender,
  afterNextRender,
} from '@angular/core';
import { isActive, IsActiveMatchOptions } from '@angular/router';
import { coerceBooleanAttribute } from '@i-cell/ids-angular/core';
import { IdsDividerComponent } from '@i-cell/ids-angular/divider';
import { IdsIconComponent } from '@i-cell/ids-angular/icon';
import { IdsIconButtonComponent } from '@i-cell/ids-angular/icon-button';
import { IdsOverlayPanelComponent } from '@i-cell/ids-angular/overlay-panel';
import { IdsTooltipDirective } from '@i-cell/ids-angular/tooltip';

const OVERLAY_OPEN_DELAY_MS = 100;
const OVERLAY_CLOSE_DELAY_MS = 150;

const OVERLAY_POSITIONS: ConnectedPosition[] = [
  {
    originX: 'end',
    originY: 'top',
    overlayX: 'start',
    overlayY: 'top',
  },
  {
    originX: 'end',
    originY: 'bottom',
    overlayX: 'start',
    overlayY: 'bottom',
  },
];

/**
 * Side navigation item
 * - it can be a single list element or an expandable list element, containing another list of elements
 * - it can be used with selectors like `ids-side-nav-item` or `li[idsSideNavItem]`
 * - children can be provided with content projection:
 *    - either project `ids-side-nav-item` elements
 *    - or list elements as `<li>` elements in an ng-template, marked with `idsSideNavItemChildren` variable
 * - when the side nav has no labels (`hasLabel` is false), the children of an expandable item are shown in an overlay panel
 *   (opened by hover, click or keyboard) instead of the inline expansion
 */
@Component({
  selector: 'ids-side-nav-item, li[idsSideNavItem]',
  imports: [
    IdsDividerComponent,
    IdsIconComponent,
    IdsIconButtonComponent,
    IdsOverlayPanelComponent,
    IdsTooltipDirective,
    NgTemplateOutlet,
  ],
  template: `
    <a
      #triggerRef
      idsTooltipPosition="east"
      [idsTooltip]="label()"
      [idsTooltipDisabled]="(!_labelClipped() && !_tooltipEnabled()) || !label() || disabled() || _overlayOpen()"
      [idsTooltipIgnoreClipped]="true"
      [class.ids-side-nav-item-single]="!_expandable()"
      [class.ids-side-nav-item-expandable-collapsed]="_expandable() && !_labelVisible()"
      [class.ids-side-nav-item-expandable-summary]="_expandable() && _labelVisible()"
      [attr.tabindex]="!disabled() ? 0 : null"
      [attr.disabled]="disabled() ? '' : null"
      [attr.is-active]="_triggerActive() ? '' : null"
      [attr.aria-disabled]="disabled() ? '' : null"
      [attr.aria-current]="active() ? 'page' : null"
      [attr.role]="_overlayMode() ? 'button' : null"
      [attr.aria-haspopup]="_overlayMode() ? 'true' : null"
      [attr.aria-expanded]="!_expandable() ? null : (_overlayMode() ? _overlayOpen() : _expanded()) ? 'true' : 'false'"
      [attr.aria-label]="label()"
      [attr.href]="disabled() || _overlayMode() ? null : (target() || null)"
      (keydown)="_onKeyDown($event)"
      (click)="_onClick($event)"
      (auxclick)="_onAuxClick($event)"
      (mouseenter)="_onTriggerMouseEnter()"
      (mouseleave)="_onTriggerMouseLeave()"
    >
      @if (_triggerActive() && _parent?.hasActiveIndicator()) {
        <div class="ids-side-nav-item-active-indicator"></div>
      }
      @if (_iconLeading()) {
        <ng-content select="[icon-leading]" />
      }
      @if (_labelVisible()) {
        <span #labelRef class="ids-side-nav-item-label">{{ label() }}</span>
      }
      @if (_iconTrailing()) {
        <ng-content select="[icon-trailing]" />
      }
      @if (_expandable() && !_overlayMode()) {
        <button idsIconButton type="button" [disabled]="disabled()">
          <ids-icon aria-hidden="true" alt="" [fontIcon]="_expanded() ? 'chevron-up' : 'chevron-down'" />
        </button>
      }
    </a>
    <ng-template #childrenTpl>
      <ng-content select="ids-side-nav-item,[idsSideNavItem]" />
      <ng-container *ngTemplateOutlet="_contentTemplate()" />
    </ng-template>
    @if (_expandable()) {
      @if (_overlayMode()) {
        <ids-overlay-panel
          [origin]="_triggerRef()!"
          [open]="_overlayOpen()"
          [positions]="_overlayPositions"
          [variant]="'light'"
          [size]="'compact'"
          [appearance]="'elevated'"
          [autoFocus]="_overlayAutoFocus()"
          (openChange)="_onOverlayOpenChange($event)"
        >
          <div
            #panelRef
            class="ids-side-nav ids-side-nav-overlay"
            [class]="_overlayClasses()"
            (mouseenter)="_onPanelMouseEnter()"
            (mouseleave)="_onPanelMouseLeave()"
            (click)="_onPanelClick($event)"
            (keydown)="_onPanelKeyDown($event)"
          >
            <ul class="ids-side-nav-section" role="tree">
              <li class="ids-side-nav-item" [attr.role]="'treeitem'">
                <a
                  class="ids-side-nav-item-single"
                  [attr.tabindex]="target() ? 0 : null"
                  [attr.href]="target() || null"
                  [attr.is-active]="active() ? '' : null"
                  [attr.aria-current]="active() ? 'page' : null"
                  [attr.aria-label]="label()"
                  (click)="_onOverlayParentClick($event)"
                >
                  @if (active() && _parent?.hasActiveIndicator()) {
                    <div class="ids-side-nav-item-active-indicator"></div>
                  }
                  @if (_leadingIcon(); as icon) {
                    <ids-icon [fontIcon]="icon.font ?? ''" [svgIcon]="icon.svg ?? ''" />
                  }
                  <span class="ids-side-nav-item-label">{{ label() }}</span>
                </a>
              </li>
              <li role="none">
                <ids-divider [variant]="'surface'" [size]="'compact'" />
              </li>
              <li role="none">
                <ul class="ids-side-nav-overlay-items" role="group">
                  <ng-container *ngTemplateOutlet="childrenTpl" />
                </ul>
              </li>
            </ul>
          </div>
        </ids-overlay-panel>
      } @else {
        <ul class="ids-side-nav-item-expandable-submenu" [class.expanded]="_expanded()">
          <ng-container *ngTemplateOutlet="childrenTpl" />
        </ul>
      }
    }
    <ng-content select="ng-template" />
  `,
  host: {
    class: 'ids-side-nav-item',
    '[class.ids-side-nav-item-expandable]': '_expandable()',
    '[attr.role]': '_expandable() ? "group" : "treeitem"',
  },
})
export class IdsSideNavItemComponent {
  protected readonly _parent = inject(IDS_SIDE_NAV_PARENT, { optional: true });
  private readonly _router = inject(IDS_SIDE_NAV_ROUTER, { skipSelf: true });
  private readonly _parentItem = inject(IdsSideNavItemComponent, { optional: true, skipSelf: true });

  public disabled = input(false, { transform: (value: boolean | string) => coerceBooleanAttribute(value) });
  public label = input.required<string>();
  public hasTooltip = input<unknown, boolean>(false, { transform: booleanAttribute });
  public target = input<string>('');
  public templateChildren = input<TemplateRef<HTMLElement>>();
  public isActiveMatchOptions = input<IsActiveMatchOptions>({
    paths: 'exact',
    queryParams: 'exact',
    fragment: 'ignored',
    matrixParams: 'ignored',
  });

  public active = computed(() => (this.target() ? isActive(this.target(), this._router, this.isActiveMatchOptions())() : false));
  public expanded = input(false, { transform: booleanAttribute });

  protected _expandable = computed(() => this._contentChildren().length > 0 || this._contentTemplate());
  protected _expanded = linkedSignal({
    source: () => ({
      fromInput: this.expanded(),
      hasActiveChild: this._contentChildren().some((contentChild) => contentChild.active()),
    }),
    computation: ({ fromInput, hasActiveChild }, previous) => {
      if (hasActiveChild) {
        return true;
      }
      if (previous !== undefined && previous.source.fromInput === fromInput) {
        return previous.value;
      }
      return fromInput;
    },
  });

  protected _inOverlay: () => boolean = computed(
    () => (this._parentItem ? this._parentItem._overlayMode() || this._parentItem._inOverlay() : false),
  );

  protected _overlayMode = computed(() => !!this._expandable() && !!this._parent && !this._parent.hasLabel() && !this._inOverlay());
  protected _labelVisible = computed(() => !!this._parent?.hasLabel() || this._inOverlay());
  protected _tooltipEnabled = computed(() => this.hasTooltip() && !this._inOverlay());
  protected _hasActiveChild: () => boolean = computed(
    () => this._contentChildren().some((child) => child.active() || child._hasActiveChild()),
  );

  protected _triggerActive = computed(() => this.active() || (this._overlayMode() && this._hasActiveChild()));

  protected readonly _overlayPositions = OVERLAY_POSITIONS;
  protected readonly _overlayOpen = signal(false);
  protected readonly _overlayAutoFocus = signal(true);
  protected _overlayClasses = computed(() => [
    this._parent?.appearance(),
    this._parent?.variant(),
    this._parent?.size(),
  ].filter(Boolean).map((modifier) => `ids-side-nav-${modifier}`).join(' '));

  protected _iconLeading = contentChildren<IdsIconComponent>('[icon-leading]');
  protected _iconTrailing = contentChildren<IdsIconComponent>('[icon-trailing]');
  protected readonly _contentTemplate = contentChild('idsSideNavItemChildren', { read: TemplateRef });
  protected readonly _labelClipped = signal(false);
  protected readonly _triggerRef = viewChild<ElementRef<HTMLElement>>('triggerRef');
  private readonly _panelRef = viewChild<ElementRef<HTMLElement>>('panelRef');
  private readonly _contentChildren = contentChildren(IdsSideNavItemComponent);
  private readonly _icons = contentChildren(IdsIconComponent);
  private readonly _iconElements = contentChildren(IdsIconComponent, { read: ElementRef });
  protected readonly _leadingIcon = computed(() => {
    const index = this._iconElements().findIndex((element) => (element.nativeElement as HTMLElement).hasAttribute('icon-leading'));
    const icon = index >= 0 ? this._icons()[index] : undefined;
    return icon ? {
      font: icon.fontIcon(),
      svg: icon.svgIconName(),
    } : null;
  });

  private readonly _labelRef = viewChild<ElementRef<HTMLElement>>('labelRef');
  private _elementRef = inject(ElementRef);
  private _overlayPinned = false;
  private _pinnedClosedByOutsideClick = false;
  private _openTimer: ReturnType<typeof setTimeout> | null = null;
  private _closeTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      const contentLength = this._contentChildren().length;

      untracked(() => {
        if (this._expandable()) {
          this._elementRef.nativeElement.style.setProperty('--submenu-items-count', contentLength.toString());
        }
      });
    });

    effect(() => {
      if (!this._overlayMode() || this.disabled()) {
        untracked(() => this._closeOverlay());
      }
    });

    const host = inject(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => this._clearTimers());
    const update = (): void => {
      const element = this._labelRef()?.nativeElement;
      this._labelClipped.set(!!element && element.scrollWidth > element.clientWidth);
    };
    afterEveryRender({ read: update });
    afterNextRender({
      read: () => {
        const observer = new ResizeObserver(update);
        observer.observe(host);
        destroyRef.onDestroy(() => observer.disconnect());
      },
    });
  }

  protected _onClick(event: MouseEvent): void {
    if (this.disabled()) {
      event.preventDefault();
      return;
    }

    if (this._overlayMode()) {
      event.preventDefault();
      this._onTriggerActivate();
      return;
    }

    if ((event.ctrlKey || event.metaKey) && this.target()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this._openInNewTab();
      return;
    }

    const eventTarget = event.target as Element;

    if (!this.target()) {
      event.preventDefault();
      this._toggle();
    } else if (
      eventTarget.localName === 'button' ||
      (eventTarget.localName === 'ids-icon' && !eventTarget.hasAttribute('icon-leading') && !eventTarget.hasAttribute('icon-trailing'))
    ) {
      event.preventDefault();
      this._toggle();
    } else {
      event.preventDefault();
      this._navigate();
    }
  }

  protected _onAuxClick(event: MouseEvent): void {
    if (this.disabled()) {
      event.preventDefault();
      return;
    }

    if (this._overlayMode()) {
      return;
    }

    if (event.button === 1 && this.target()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this._openInNewTab();
    }
  }

  protected _onKeyDown(event: KeyboardEvent): void {
    if (this.disabled()) {
      return;
    }

    if (this._overlayMode()) {
      this._onTriggerKeyDown(event);
      return;
    }

    if (this._inOverlay() && [
      'ArrowUp',
      'ArrowDown',
      'Escape',
    ].includes(event.code)) {
      // handled by the overlay panel (focus movement, closing)
      return;
    }

    if ([
      'Enter',
      'Space',
    ].includes(event.code)) {
      event.preventDefault();
      if ((event.target as Element).localName === 'button' || (this._inOverlay() && !this.target())) {
        this._toggle();
      } else {
        this._navigate();
      }
    } else if ([
      'ArrowUp',
      'ArrowDown',
      'Escape',
    ].includes(event.code)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this._toggle();
    }
  }

  protected _toggle(): void {
    if (this._expandable()) {
      this._expanded.set(!this._expanded());
    }
  }

  protected _navigate(): void {
    const target = this.target();
    if (target) {
      this._router.navigateByUrl(target);
    }
  }

  protected _onTriggerMouseEnter(): void {
    if (!this._overlayMode() || this.disabled()) {
      return;
    }

    this._clearCloseTimer();
    if (!this._overlayOpen() && this._openTimer === null) {
      this._openTimer = setTimeout(() => {
        this._openTimer = null;
        this._openOverlay(false, false);
      }, OVERLAY_OPEN_DELAY_MS);
    }
  }

  protected _onTriggerMouseLeave(): void {
    this._clearOpenTimer();
    this._scheduleClose();
  }

  protected _onPanelMouseEnter(): void {
    this._clearCloseTimer();
  }

  protected _onPanelMouseLeave(): void {
    this._scheduleClose();
  }

  protected _onOverlayOpenChange(open: boolean): void {
    this._overlayOpen.set(open);
    if (open) {
      return;
    }

    this._pinnedClosedByOutsideClick = this._overlayPinned;
    this._overlayPinned = false;
    if (this._pinnedClosedByOutsideClick) {
      setTimeout(() => {
        this._pinnedClosedByOutsideClick = false;
      });
    }
  }

  protected _onOverlayParentClick(event: MouseEvent): void {
    event.preventDefault();
    if (!this.target()) {
      return;
    }

    if (event.ctrlKey || event.metaKey) {
      this._openInNewTab();
      return;
    }
    this._navigate();
  }

  protected _onPanelClick(event: MouseEvent): void {
    const eventTarget = event.target as Element;
    if (eventTarget.closest('button')) {
      return;
    }

    if (eventTarget.closest('a[href]')) {
      this._closeOverlay();
    }
  }

  protected _onPanelKeyDown(event: KeyboardEvent): void {
    switch (event.code) {
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        this._closeOverlay(true);
        break;
      case 'ArrowDown':
        event.preventDefault();
        event.stopPropagation();
        this._moveFocus(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        event.stopPropagation();
        this._moveFocus(-1);
        break;
      case 'Enter':
      case 'Space':
        if ((event.target as Element).closest('a[href]')) {
          this._closeOverlay();
        }
        break;
      default:
        break;
    }
  }

  private _onTriggerKeyDown(event: KeyboardEvent): void {
    switch (event.code) {
      case 'Enter':
      case 'Space':
      case 'ArrowDown':
      case 'ArrowRight':
        event.preventDefault();
        this._openOverlay(true, true);
        break;
      case 'Escape':
        if (this._overlayOpen()) {
          event.preventDefault();
          event.stopImmediatePropagation();
          this._closeOverlay();
        }
        break;
      default:
        break;
    }
  }

  private _onTriggerActivate(): void {
    if (this._pinnedClosedByOutsideClick) {
      return;
    }

    if (this._overlayOpen() && this._overlayPinned) {
      this._closeOverlay();
      return;
    }

    this._openOverlay(true, true);
  }

  private _openOverlay(pinned: boolean, focus: boolean): void {
    if (this.disabled() || !this._overlayMode()) {
      return;
    }

    this._clearTimers();
    if (!this._overlayOpen()) {
      this._overlayAutoFocus.set(focus);
      this._overlayPinned = pinned;
      this._overlayOpen.set(true);
      return;
    }

    if (pinned) {
      this._overlayPinned = true;
    }
    if (focus) {
      this._focusableItems()[0]?.focus();
    }
  }

  private _closeOverlay(restoreFocus = false): void {
    this._clearTimers();
    this._overlayPinned = false;
    if (this._overlayOpen()) {
      this._overlayOpen.set(false);
    }
    if (restoreFocus) {
      this._triggerRef()?.nativeElement.focus();
    }
  }

  private _scheduleClose(): void {
    if (!this._overlayOpen() || this._overlayPinned) {
      return;
    }

    this._clearCloseTimer();
    this._closeTimer = setTimeout(() => {
      this._closeTimer = null;
      if (!this._overlayPinned) {
        this._closeOverlay();
      }
    }, OVERLAY_CLOSE_DELAY_MS);
  }

  private _clearOpenTimer(): void {
    if (this._openTimer !== null) {
      clearTimeout(this._openTimer);
      this._openTimer = null;
    }
  }

  private _clearCloseTimer(): void {
    if (this._closeTimer !== null) {
      clearTimeout(this._closeTimer);
      this._closeTimer = null;
    }
  }

  private _clearTimers(): void {
    this._clearOpenTimer();
    this._clearCloseTimer();
  }

  private _focusableItems(): HTMLElement[] {
    const panel = this._panelRef()?.nativeElement;
    if (!panel) {
      return [];
    }

    return Array.from(panel.querySelectorAll<HTMLElement>('a[tabindex="0"]:not([disabled])'))
      // items of collapsed inline submenus are not reachable
      .filter((element) => !element.closest('.ids-side-nav-item-expandable-submenu:not(.expanded)'));
  }

  private _moveFocus(step: 1 | -1): void {
    const items = this._focusableItems();
    if (!items.length) {
      return;
    }

    const currentIndex = items.findIndex((element) => element === document.activeElement);
    const nextIndex = currentIndex < 0 ? 0 : (currentIndex + step + items.length) % items.length;
    items[nextIndex].focus();
  }

  private _openInNewTab(): void {
    const target = this.target();
    if (!target) {
      return;
    }

    const absoluteUrl = new URL(target, window.location.origin).toString();
    window.open(absoluteUrl, '_blank', 'noopener');
  }
}
