import { IDS_ICON_BUTTON_DEFAULT_CONFIG, IDS_ICON_BUTTON_DEFAULT_CONFIG_FACTORY, IdsIconButtonDefaultConfig } from './icon-button-defaults';
import { IDS_ICON_BUTTON_PARENT } from './tokens/icon-button-parent';
import { IdsIconButtonAppearanceType } from './types/icon-button-appearance.type';
import { IdsIconButtonVariant, IdsIconButtonVariantType } from './types/icon-button-variant.type';

import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  Signal,
  ViewEncapsulation,
  computed,
  contentChildren,
  effect,
  inject,
  input,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ComponentBaseWithDefaults,
  IdsSizeType,
  coerceBooleanAttribute,
} from '@i-cell/ids-angular/core';
import { IdsIconComponent } from '@i-cell/ids-angular/icon';
import { IDS_TOOLTIP_PARENT, IdsTooltipDirective, IdsTooltipParent, IdsTooltipVariant } from '@i-cell/ids-angular/tooltip';

const defaultConfig = IDS_ICON_BUTTON_DEFAULT_CONFIG_FACTORY();

@Component({
  selector: 'button[idsIconButton], a[idsIconButton]',
  imports: [],
  templateUrl: './icon-button.component.html',
  providers: [
    {
      provide: IDS_TOOLTIP_PARENT,
      useFactory: (): IdsTooltipParent => {
        // Resolved lazily: the icon button injects the tooltip directive while it is being constructed,
        // so injecting the icon button here directly would be a circular dependency.
        const injector = inject(Injector);
        const button = (): IdsIconButtonComponent => injector.get(IdsIconButtonComponent);
        return {
          size: computed(() => button().parentOrSelfSize()),
          variant: computed(() => (button().parentOrSelfVariant() === IdsIconButtonVariant.LIGHT ? IdsTooltipVariant.LIGHT : null)),
          disabled: computed(() => button().parentOrSelfDisabled()),
        };
      },
    },
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.disabled]': '_parentOrSelfDisabled() ? "" : null',
    '[attr.aria-disabled]': '_parentOrSelfDisabled()',
  },
})
export class IdsIconButtonComponent extends ComponentBaseWithDefaults<IdsIconButtonDefaultConfig> {
  protected override get _hostName(): string {
    return 'icon-button';
  }

  private readonly _parent = inject(IDS_ICON_BUTTON_PARENT, { optional: true });
  private _hostElement = inject<ElementRef<HTMLElement>>(ElementRef<HTMLElement>).nativeElement;
  private _routerLink = inject(RouterLink, { optional: true, self: true });
  private _tooltip = inject(IdsTooltipDirective, { optional: true, self: true });

  protected readonly _defaultConfig = this._getDefaultConfig(defaultConfig, IDS_ICON_BUTTON_DEFAULT_CONFIG);

  public appearance = input<IdsIconButtonAppearanceType>(this._defaultConfig.appearance);
  public active = input(false, { transform: coerceBooleanAttribute });
  public size = input<IdsSizeType>(this._defaultConfig.size);
  public variant = input<IdsIconButtonVariantType>(this._defaultConfig.variant);
  public disabled = input(false, { transform: coerceBooleanAttribute });
  public allowCustomContent = input(false, { transform: coerceBooleanAttribute });
  public ariaLabel = input<string | null | undefined>(null, { alias: 'aria-label' });
  public ariaLabelledby = input<string | null | undefined>(null, { alias: 'aria-labelledby' });

  /** Attribute values written by this component, so they can be told apart from ones set via `[attr.*]` bindings. */
  private _appliedAriaAttributes: Record<string, string | null> = {};

  protected _icons = contentChildren(IdsIconComponent);

  private _parentOrSelfAppearance = computed(() => this._parent?.embeddedIconButtonAppearance() ?? this.appearance());
  private _parentOrSelfSize = computed(() => {
    const embeddedIconButtonSize = this._parent?.embeddedIconButtonSize;
    return embeddedIconButtonSize ? embeddedIconButtonSize() : this.size();
  });

  private _parentOrSelfVariant = computed(() => this._parent?.embeddedIconButtonVariant() ?? this.variant());

  public get parentOrSelfSize(): Signal<IdsSizeType> {
    return this._parentOrSelfSize;
  }

  public get parentOrSelfVariant(): Signal<IdsIconButtonVariantType> {
    return this._parentOrSelfVariant;
  }

  public get parentOrSelfDisabled(): Signal<boolean> {
    return this._parentOrSelfDisabled;
  }

  protected _parentOrSelfDisabled = computed(() => {
    const parentDisabled = this._parent?.disabled;
    return parentDisabled ? parentDisabled() : this.disabled();
  });

  protected _hostClasses = computed(() => this._getHostClasses([
    this._parentOrSelfAppearance(),
    this._parentOrSelfSize(),
    this._parentOrSelfVariant(),
    this.disabled() ? 'disabled' : null,
    this.active() && !this._parentOrSelfDisabled() ? 'active' : null,
  ]));

  private get _buttonType(): string | null {
    return this._hostElement.tagName === 'BUTTON' ? 'button' : null;
  }

  constructor() {
    super();

    // Attributes are written from an effect instead of host bindings, because a dynamic host binding would win over
    // (and wipe) `[attr.aria-label]` / `[attr.aria-labelledby]` bindings that consumers put on the host element.
    effect(() => {
      const ariaLabel = this.ariaLabel();
      const ariaLabelledby = this.ariaLabelledby();
      const tooltipMessage = this._tooltip?.message();

      this._syncAriaAttribute('aria-labelledby', ariaLabelledby || null, true);
      if (ariaLabel) {
        this._syncAriaAttribute('aria-label', ariaLabel, true);
      } else {
        const isLabelledElsewhere = Boolean(ariaLabelledby) || this._hasForeignAttribute('aria-labelledby');
        this._syncAriaAttribute('aria-label', isLabelledElsewhere ? null : tooltipMessage || null, false);
      }
    });

    effect(() => {
      if (this._buttonType) {
        return;
      }

      const link = this._hostElement as HTMLAnchorElement;

      if (this.disabled()) {
        this._disableLink(link);
      } else {
        this._enableLink(link);
      }
    });
  }

  private _hasForeignAttribute(name: string): boolean {
    const current = this._hostElement.getAttribute(name);
    return current !== null && current !== this._appliedAriaAttributes[name];
  }

  /**
   * Writes `value` to the attribute, or removes the value this component wrote earlier when `value` is null.
   * Without `overrideForeign`, a value set by someone else (e.g. an `[attr.aria-label]` binding) is left untouched.
   */
  private _syncAriaAttribute(name: string, value: string | null, overrideForeign: boolean): void {
    const isForeign = this._hasForeignAttribute(name);

    if (value !== null && (overrideForeign || !isForeign)) {
      this._hostElement.setAttribute(name, value);
      this._appliedAriaAttributes[name] = value;
      return;
    }

    if (value === null && !isForeign && this._appliedAriaAttributes[name] != null) {
      this._hostElement.removeAttribute(name);
    }
    this._appliedAriaAttributes[name] = null;
  }

  private _disableLink(link: HTMLAnchorElement): void {
    if (!this._routerLink) {
      link.setAttribute('data-href', link.href);
    }
    link.removeAttribute('href');
  }

  private _enableLink(link: HTMLAnchorElement): void {
    const prevHref = this._routerLink?.href ?? link.getAttribute('data-href') ?? '';

    if (prevHref) {
      link.href = prevHref;
      link.removeAttribute('data-href');
    }
  }
}
