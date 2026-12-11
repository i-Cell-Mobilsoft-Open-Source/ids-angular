import { IdsIconButtonComponent } from './icon-button.component';
import { IDS_ICON_BUTTON_PARENT } from './tokens/icon-button-parent';
import { IdsIconButtonAppearance, IdsIconButtonAppearanceType } from './types/icon-button-appearance.type';
import { IdsIconButtonVariant, IdsIconButtonVariantType } from './types/icon-button-variant.type';

import { Component, signal, Type, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, RouterLink } from '@angular/router';
import { IdsSize, IdsSizeType } from '@i-cell/ids-angular/core';
import { IdsIconComponent } from '@i-cell/ids-angular/icon';
import { IdsTooltipDirective, IdsTooltipVariantType } from '@i-cell/ids-angular/tooltip';
import { axe } from 'jest-axe';

@Component({
  imports: [
    IdsIconButtonComponent,
    IdsIconComponent,
  ],
  template: `
    <button
      idsIconButton
      type="button"
      aria-label="Search"
      [appearance]="appearance"
      [size]="size"
      [variant]="variant"
      [disabled]="disabled"
      [allowCustomContent]="allowCustomContent"
      (click)="clicks = clicks + 1"
    >
      @if (withIcon) {
        <ids-icon fontIcon="search" />
      }
      @if (withCustomContent) {
        <span class="custom">Custom</span>
      }
    </button>
  `,
})
class IconButtonHostComponent {
  public appearance: IdsIconButtonAppearanceType = IdsIconButtonAppearance.FILLED;
  public size: IdsSizeType = IdsSize.COMPACT;
  public variant: IdsIconButtonVariantType = IdsIconButtonVariant.PRIMARY;
  public disabled = false;
  public allowCustomContent = false;
  public withIcon = true;
  public withCustomContent = false;
  public clicks = 0;
}

@Component({
  imports: [
    IdsIconButtonComponent,
    IdsIconComponent,
  ],
  template: '<button idsIconButton type="button" aria-label="Default"><ids-icon fontIcon="search" /></button>',
})
class DefaultIconButtonHostComponent {}

@Component({
  imports: [
    IdsIconButtonComponent,
    IdsIconComponent,
  ],
  template: `
    <a idsIconButton href="https://example.com/page" aria-label="Open" [disabled]="disabled">
      <ids-icon fontIcon="search" />
    </a>
  `,
})
class LinkHostComponent {
  public disabled = false;
}

@Component({
  imports: [
    IdsIconButtonComponent,
    IdsIconComponent,
    RouterLink,
  ],
  template: `
    <a idsIconButton routerLink="/target" aria-label="Open" [disabled]="disabled">
      <ids-icon fontIcon="search" />
    </a>
  `,
})
class RouterLinkHostComponent {
  public disabled = false;
}

const parentAppearance = signal<IdsIconButtonAppearanceType>(IdsIconButtonAppearance.STANDARD);
const parentVariant = signal<IdsIconButtonVariantType>(IdsIconButtonVariant.ERROR);
const parentSize = signal<IdsSizeType>(IdsSize.SPACIOUS);
const parentDisabled = signal(false);

@Component({
  imports: [
    IdsIconButtonComponent,
    IdsIconComponent,
  ],
  providers: [
    {
      provide: IDS_ICON_BUTTON_PARENT,
      useValue: {
        embeddedIconButtonAppearance: parentAppearance,
        embeddedIconButtonVariant: parentVariant,
        embeddedIconButtonSize: parentSize,
        disabled: parentDisabled,
      },
    },
  ],
  template: `
    <button idsIconButton type="button" aria-label="Embedded" appearance="filled" size="compact" variant="primary">
      <ids-icon fontIcon="search" />
    </button>
  `,
})
class EmbeddedIconButtonHostComponent {}

@Component({
  imports: [
    IdsIconButtonComponent,
    IdsIconComponent,
  ],
  providers: [
    {
      provide: IDS_ICON_BUTTON_PARENT,
      useValue: {
        embeddedIconButtonAppearance: parentAppearance,
        embeddedIconButtonVariant: parentVariant,
      },
    },
  ],
  template: `
    <button idsIconButton type="button" aria-label="Embedded" size="dense" disabled>
      <ids-icon fontIcon="search" />
    </button>
  `,
})
class MinimalParentHostComponent {}

@Component({
  imports: [
    IdsIconButtonComponent,
    IdsIconComponent,
    IdsTooltipDirective,
  ],
  template: `
    <span id="external-label">External</span>
    <button
      idsIconButton
      type="button"
      [aria-label]="ariaLabel"
      [aria-labelledby]="ariaLabelledby"
      [idsTooltip]="tooltip"
    >
      <ids-icon fontIcon="search" />
    </button>
  `,
})
class AriaLabelHostComponent {
  public ariaLabel: string | null = null;
  public ariaLabelledby: string | null = null;
  public tooltip = '';
}

@Component({
  imports: [
    IdsIconButtonComponent,
    IdsIconComponent,
    IdsTooltipDirective,
  ],
  template: `
    <button idsIconButton type="button" [attr.aria-label]="attrLabel" [idsTooltip]="tooltip">
      <ids-icon fontIcon="search" />
    </button>
  `,
})
class AttrAriaLabelHostComponent {
  public attrLabel: string | null = 'Bound label';
  public tooltip = '';
}

@Component({
  imports: [
    IdsIconButtonComponent,
    IdsIconComponent,
    IdsTooltipDirective,
  ],
  template: `
    <button
      idsIconButton
      type="button"
      idsTooltip="Delete"
      [size]="size"
      [variant]="variant"
      [disabled]="disabled"
      [idsTooltipSize]="tooltipSize"
      [idsTooltipVariant]="tooltipVariant"
      [idsTooltipDisabled]="tooltipDisabled"
    >
      <ids-icon fontIcon="search" />
    </button>
  `,
})
class TooltipInheritanceHostComponent {
  public size: IdsSizeType = IdsSize.DENSE;
  public variant: IdsIconButtonVariantType = IdsIconButtonVariant.PRIMARY;
  public disabled = false;
  public tooltipSize: IdsSizeType | undefined = undefined;
  public tooltipVariant: IdsTooltipVariantType | undefined = undefined;
  public tooltipDisabled: boolean | undefined = undefined;
  public readonly tooltip = viewChild.required(IdsTooltipDirective);
}

@Component({
  imports: [
    IdsIconButtonComponent,
    IdsIconComponent,
    IdsTooltipDirective,
  ],
  providers: [
    {
      provide: IDS_ICON_BUTTON_PARENT,
      useValue: {
        embeddedIconButtonAppearance: parentAppearance,
        embeddedIconButtonVariant: parentVariant,
        embeddedIconButtonSize: parentSize,
        disabled: parentDisabled,
      },
    },
  ],
  template: `
    <button idsIconButton type="button" idsTooltip="Delete" size="compact" variant="primary">
      <ids-icon fontIcon="search" />
    </button>
  `,
})
class EmbeddedTooltipHostComponent {
  public readonly tooltip = viewChild.required(IdsTooltipDirective);
}

async function render(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

async function create<T>(type: Type<T>): Promise<ComponentFixture<T>> {
  const fixture = TestBed.createComponent(type);
  await render(fixture);
  return fixture;
}

function buttonOf(fixture: ComponentFixture<unknown>): HTMLElement {
  return (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[idsIconButton]')!;
}

beforeEach(async() => {
  parentAppearance.set(IdsIconButtonAppearance.STANDARD);
  parentVariant.set(IdsIconButtonVariant.ERROR);
  parentSize.set(IdsSize.SPACIOUS);
  parentDisabled.set(false);
  await TestBed.configureTestingModule({
    imports: [
      IconButtonHostComponent,
      DefaultIconButtonHostComponent,
      LinkHostComponent,
      RouterLinkHostComponent,
      EmbeddedIconButtonHostComponent,
      MinimalParentHostComponent,
      AriaLabelHostComponent,
      AttrAriaLabelHostComponent,
      TooltipInheritanceHostComponent,
      EmbeddedTooltipHostComponent,
    ],
    providers: [provideRouter([])],
  }).compileComponents();
});

describe('IdsIconButtonComponent rendering', () => {
  it('should render with the default configuration', async() => {
    const button = buttonOf(await create(DefaultIconButtonHostComponent));

    expect(button.classList.contains('ids-icon-button')).toBe(true);
    expect(button.classList.contains('ids-icon-button-filled')).toBe(true);
    expect(button.classList.contains('ids-icon-button-compact')).toBe(true);
    expect(button.classList.contains('ids-icon-button-primary')).toBe(true);
    expect(button.classList.contains('ids-icon-button-disabled')).toBe(false);
  });

  it('should generate a unique id', async() => {
    const first = buttonOf(await create(DefaultIconButtonHostComponent));
    const second = buttonOf(await create(DefaultIconButtonHostComponent));

    expect(first.id).toMatch(/^ids-icon-button-\d+$/);
    expect(second.id).not.toBe(first.id);
  });

  it.each(Object.values(IdsIconButtonAppearance))('should apply the %s appearance class', async(appearance) => {
    const fixture = await create(IconButtonHostComponent);
    fixture.componentInstance.appearance = appearance;
    await render(fixture);

    expect(buttonOf(fixture).classList.contains(`ids-icon-button-${appearance}`)).toBe(true);
  });

  it.each(Object.values(IdsIconButtonVariant))('should apply the %s variant class', async(variant) => {
    const fixture = await create(IconButtonHostComponent);
    fixture.componentInstance.variant = variant;
    await render(fixture);

    expect(buttonOf(fixture).classList.contains(`ids-icon-button-${variant}`)).toBe(true);
  });

  it.each(Object.values(IdsSize))('should apply the %s size class', async(size) => {
    const fixture = await create(IconButtonHostComponent);
    fixture.componentInstance.size = size;
    await render(fixture);

    expect(buttonOf(fixture).classList.contains(`ids-icon-button-${size}`)).toBe(true);
  });

  it('should project the icon', async() => {
    const button = buttonOf(await create(IconButtonHostComponent));

    expect(button.querySelectorAll('ids-icon')).toHaveLength(1);
  });

  it('should project nothing but icons by default', async() => {
    const fixture = await create(IconButtonHostComponent);
    fixture.componentInstance.withCustomContent = true;
    await render(fixture);

    expect(buttonOf(fixture).querySelector('.custom')).toBeNull();
    expect(buttonOf(fixture).querySelectorAll('ids-icon')).toHaveLength(1);
  });

  it('should project any content when custom content is allowed', async() => {
    const fixture = await create(IconButtonHostComponent);
    fixture.componentInstance.allowCustomContent = true;
    fixture.componentInstance.withCustomContent = true;
    await render(fixture);

    expect(buttonOf(fixture).querySelector('.custom')?.textContent).toBe('Custom');
  });

  it('should render no content without an icon', async() => {
    const fixture = await create(IconButtonHostComponent);
    fixture.componentInstance.withIcon = false;
    fixture.componentInstance.withCustomContent = true;
    await render(fixture);

    expect(buttonOf(fixture).children).toHaveLength(0);
  });
});

describe('IdsIconButtonComponent behavior', () => {
  it('should emit the click event when enabled', async() => {
    const fixture = await create(IconButtonHostComponent);

    buttonOf(fixture).click();

    expect(fixture.componentInstance.clicks).toBe(1);
  });

  it('should apply the disabled class and the native disabled attribute', async() => {
    const fixture = await create(IconButtonHostComponent);
    fixture.componentInstance.disabled = true;
    await render(fixture);

    const button = buttonOf(fixture) as HTMLButtonElement;
    expect(button.classList.contains('ids-icon-button-disabled')).toBe(true);
    expect(button.disabled).toBe(true);
  });

  it('should not emit the click event when disabled', async() => {
    const fixture = await create(IconButtonHostComponent);
    fixture.componentInstance.disabled = true;
    await render(fixture);

    buttonOf(fixture).click();

    expect(fixture.componentInstance.clicks).toBe(0);
  });

  it('should remove the disabled state again when re-enabled', async() => {
    const fixture = await create(IconButtonHostComponent);
    fixture.componentInstance.disabled = true;
    await render(fixture);
    fixture.componentInstance.disabled = false;
    await render(fixture);

    const button = buttonOf(fixture) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    expect(button.classList.contains('ids-icon-button-disabled')).toBe(false);
  });
});

describe('IdsIconButtonComponent as a link', () => {
  it('should keep the href of an enabled link', async() => {
    const link = buttonOf(await create(LinkHostComponent));

    expect(link.getAttribute('href')).toBe('https://example.com/page');
    expect(link.hasAttribute('data-href')).toBe(false);
  });

  it('should remove the href of a disabled link and store it in data-href', async() => {
    const fixture = await create(LinkHostComponent);
    fixture.componentInstance.disabled = true;
    await render(fixture);

    const link = buttonOf(fixture);
    expect(link.hasAttribute('href')).toBe(false);
    expect(link.getAttribute('data-href')).toBe('https://example.com/page');
  });

  it('should restore the href when the link is enabled again', async() => {
    const fixture = await create(LinkHostComponent);
    fixture.componentInstance.disabled = true;
    await render(fixture);
    fixture.componentInstance.disabled = false;
    await render(fixture);

    const link = buttonOf(fixture);
    expect(link.getAttribute('href')).toBe('https://example.com/page');
    expect(link.hasAttribute('data-href')).toBe(false);
  });

  it('should remove and restore the href of a router link without using data-href', async() => {
    const fixture = await create(RouterLinkHostComponent);
    expect(buttonOf(fixture).getAttribute('href')).toBe('/target');

    fixture.componentInstance.disabled = true;
    await render(fixture);
    expect(buttonOf(fixture).hasAttribute('href')).toBe(false);
    expect(buttonOf(fixture).hasAttribute('data-href')).toBe(false);

    fixture.componentInstance.disabled = false;
    await render(fixture);
    expect(buttonOf(fixture).getAttribute('href')).toBe('/target');
  });
});

describe('IdsIconButtonComponent inside a parent', () => {
  it('should use the appearance, variant and size of the parent instead of its own', async() => {
    const button = buttonOf(await create(EmbeddedIconButtonHostComponent));

    expect(button.classList.contains('ids-icon-button-standard')).toBe(true);
    expect(button.classList.contains('ids-icon-button-error')).toBe(true);
    expect(button.classList.contains('ids-icon-button-spacious')).toBe(true);
    expect(button.classList.contains('ids-icon-button-filled')).toBe(false);
    expect(button.classList.contains('ids-icon-button-primary')).toBe(false);
    expect(button.classList.contains('ids-icon-button-compact')).toBe(false);
  });

  it('should follow the changes of the parent', async() => {
    const fixture = await create(EmbeddedIconButtonHostComponent);
    parentAppearance.set(IdsIconButtonAppearance.OUTLINED);
    parentVariant.set(IdsIconButtonVariant.SUCCESS);
    parentSize.set(IdsSize.DENSE);
    await render(fixture);

    const button = buttonOf(fixture);
    expect(button.classList.contains('ids-icon-button-outlined')).toBe(true);
    expect(button.classList.contains('ids-icon-button-success')).toBe(true);
    expect(button.classList.contains('ids-icon-button-dense')).toBe(true);
  });

  it('should be disabled by the parent', async() => {
    const fixture = await create(EmbeddedIconButtonHostComponent);
    expect((buttonOf(fixture) as HTMLButtonElement).disabled).toBe(false);

    parentDisabled.set(true);
    await render(fixture);

    expect((buttonOf(fixture) as HTMLButtonElement).disabled).toBe(true);
  });

  it('should use its own size and disabled state when the parent does not define them', async() => {
    const button = buttonOf(await create(MinimalParentHostComponent)) as HTMLButtonElement;

    expect(button.classList.contains('ids-icon-button-dense')).toBe(true);
    expect(button.disabled).toBe(true);
    expect(button.classList.contains('ids-icon-button-standard')).toBe(true);
  });
});

describe('IdsIconButtonComponent accessibility', () => {
  it('should render a native button named by its aria-label', async() => {
    const button = buttonOf(await create(IconButtonHostComponent));

    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('aria-label')).toBe('Search');
  });

  it('should hide the decorative icon from assistive technology', async() => {
    const icon = buttonOf(await create(IconButtonHostComponent)).querySelector('ids-icon');

    expect(icon?.getAttribute('aria-hidden')).toBe('true');
  });

  it('should be focusable when enabled and announce it as enabled', async() => {
    const button = buttonOf(await create(IconButtonHostComponent));

    button.focus();

    expect(document.activeElement).toBe(button);
    expect(button.getAttribute('aria-disabled')).toBe('false');
  });

  it('should not be focusable when disabled and announce it as disabled', async() => {
    const fixture = await create(IconButtonHostComponent);
    fixture.componentInstance.disabled = true;
    await render(fixture);
    const button = buttonOf(fixture);

    button.focus();

    expect(document.activeElement).not.toBe(button);
    expect(button.getAttribute('aria-disabled')).toBe('true');
  });

  it('should announce a button disabled by its parent as disabled', async() => {
    const fixture = await create(EmbeddedIconButtonHostComponent);
    parentDisabled.set(true);
    await render(fixture);

    expect(buttonOf(fixture).getAttribute('aria-disabled')).toBe('true');
  });

  it('should keep an enabled link navigable and make a disabled link non-interactive', async() => {
    const fixture = await create(LinkHostComponent);
    expect(buttonOf(fixture).hasAttribute('href')).toBe(true);
    expect(buttonOf(fixture).getAttribute('aria-disabled')).toBe('false');

    fixture.componentInstance.disabled = true;
    await render(fixture);
    buttonOf(fixture).focus();

    expect(buttonOf(fixture).hasAttribute('href')).toBe(false);
    expect(buttonOf(fixture).getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).not.toBe(buttonOf(fixture));
  });

  it('should have no axe violations by default', async() => {
    const fixture = await create(IconButtonHostComponent);

    expect(await axe(fixture.nativeElement)).toHaveNoViolations();
  });

  it('should have no axe violations when disabled', async() => {
    const fixture = await create(IconButtonHostComponent);
    fixture.componentInstance.disabled = true;
    await render(fixture);

    expect(await axe(fixture.nativeElement)).toHaveNoViolations();
  });

  it('should have no axe violations as an enabled link', async() => {
    const fixture = await create(LinkHostComponent);

    expect(await axe(fixture.nativeElement)).toHaveNoViolations();
  });

  it('should have no axe violations inside a parent', async() => {
    const fixture = await create(EmbeddedIconButtonHostComponent);

    expect(await axe(fixture.nativeElement)).toHaveNoViolations();
  });
});

describe('IdsIconButtonComponent accessible name', () => {
  it('should render the aria-label input as attribute', async() => {
    const fixture = await create(AriaLabelHostComponent);
    fixture.componentInstance.ariaLabel = 'Search';
    await render(fixture);

    expect(buttonOf(fixture).getAttribute('aria-label')).toBe('Search');
  });

  it('should not render an aria-label without input and tooltip', async() => {
    const fixture = await create(AriaLabelHostComponent);

    expect(buttonOf(fixture).hasAttribute('aria-label')).toBe(false);
    expect(buttonOf(fixture).hasAttribute('aria-labelledby')).toBe(false);
  });

  it('should fall back to the tooltip message and follow its changes', async() => {
    const fixture = await create(AriaLabelHostComponent);
    fixture.componentInstance.tooltip = 'Delete';
    await render(fixture);

    expect(buttonOf(fixture).getAttribute('aria-label')).toBe('Delete');

    fixture.componentInstance.tooltip = 'Remove';
    await render(fixture);

    expect(buttonOf(fixture).getAttribute('aria-label')).toBe('Remove');

    fixture.componentInstance.tooltip = '';
    await render(fixture);

    expect(buttonOf(fixture).hasAttribute('aria-label')).toBe(false);
  });

  it('should prefer the explicit aria-label over the tooltip message', async() => {
    const fixture = await create(AriaLabelHostComponent);
    fixture.componentInstance.tooltip = 'Delete';
    fixture.componentInstance.ariaLabel = 'Delete item';
    await render(fixture);

    expect(buttonOf(fixture).getAttribute('aria-label')).toBe('Delete item');

    fixture.componentInstance.ariaLabel = null;
    await render(fixture);

    expect(buttonOf(fixture).getAttribute('aria-label')).toBe('Delete');
  });

  it('should render aria-labelledby and skip the tooltip fallback', async() => {
    const fixture = await create(AriaLabelHostComponent);
    fixture.componentInstance.tooltip = 'Delete';
    fixture.componentInstance.ariaLabelledby = 'external-label';
    await render(fixture);

    expect(buttonOf(fixture).getAttribute('aria-labelledby')).toBe('external-label');
    expect(buttonOf(fixture).hasAttribute('aria-label')).toBe(false);

    fixture.componentInstance.ariaLabelledby = null;
    await render(fixture);

    expect(buttonOf(fixture).hasAttribute('aria-labelledby')).toBe(false);
    expect(buttonOf(fixture).getAttribute('aria-label')).toBe('Delete');
  });

  it('should not override an aria-label set via attribute binding', async() => {
    const fixture = await create(AttrAriaLabelHostComponent);
    fixture.componentInstance.tooltip = 'Tooltip label';
    await render(fixture);

    expect(buttonOf(fixture).getAttribute('aria-label')).toBe('Bound label');

    fixture.componentInstance.attrLabel = 'Changed label';
    await render(fixture);

    expect(buttonOf(fixture).getAttribute('aria-label')).toBe('Changed label');
  });

  it('should have no axe violations when named only by its tooltip', async() => {
    const fixture = await create(AriaLabelHostComponent);
    fixture.componentInstance.tooltip = 'Delete';
    await render(fixture);

    expect(await axe(fixture.nativeElement)).toHaveNoViolations();
  });
});

describe('IdsIconButtonComponent tooltip', () => {
  function tooltipElement(): HTMLElement {
    return document.querySelector<HTMLElement>('ids-tooltip')!;
  }

  it('should pass its size to the tooltip and follow its changes', async() => {
    const fixture = await create(TooltipInheritanceHostComponent);
    fixture.componentInstance.tooltip().show();
    await render(fixture);

    expect(tooltipElement().classList.contains('ids-tooltip-dense')).toBe(true);

    fixture.componentInstance.size = IdsSize.COMFORTABLE;
    await render(fixture);

    expect(tooltipElement().classList.contains('ids-tooltip-comfortable')).toBe(true);
    expect(tooltipElement().classList.contains('ids-tooltip-dense')).toBe(false);
  });

  it('should prefer the explicit tooltip size over its own size', async() => {
    const fixture = await create(TooltipInheritanceHostComponent);
    fixture.componentInstance.tooltipSize = IdsSize.SPACIOUS;
    fixture.componentInstance.tooltip().show();
    await render(fixture);

    expect(tooltipElement().classList.contains('ids-tooltip-spacious')).toBe(true);
    expect(tooltipElement().classList.contains('ids-tooltip-dense')).toBe(false);

    fixture.componentInstance.size = IdsSize.COMFORTABLE;
    await render(fixture);

    expect(tooltipElement().classList.contains('ids-tooltip-spacious')).toBe(true);

    fixture.componentInstance.tooltipSize = undefined;
    await render(fixture);

    expect(tooltipElement().classList.contains('ids-tooltip-comfortable')).toBe(true);
    expect(tooltipElement().classList.contains('ids-tooltip-spacious')).toBe(false);
  });

  it('should pass the size inherited from its parent to the tooltip', async() => {
    const fixture = await create(EmbeddedTooltipHostComponent);
    fixture.componentInstance.tooltip().show();
    await render(fixture);

    expect(tooltipElement().classList.contains('ids-tooltip-spacious')).toBe(true);
    expect(tooltipElement().classList.contains('ids-tooltip-compact')).toBe(false);
  });

  it('should pass the variant and disabled state inherited from its parent to the tooltip', async() => {
    parentVariant.set(IdsIconButtonVariant.LIGHT);
    const fixture = await create(EmbeddedTooltipHostComponent);
    fixture.componentInstance.tooltip().show();
    await render(fixture);

    expect(tooltipElement().classList.contains('ids-tooltip-light')).toBe(true);

    parentDisabled.set(true);
    await render(fixture);

    expect(tooltipElement()).toBeNull();
  });
});

describe('IdsIconButtonComponent tooltip variant', () => {
  function tooltipElement(): HTMLElement {
    return document.querySelector<HTMLElement>('ids-tooltip')!;
  }

  async function createShown(variant: IdsIconButtonVariantType): Promise<ComponentFixture<TooltipInheritanceHostComponent>> {
    const fixture = TestBed.createComponent(TooltipInheritanceHostComponent);
    fixture.componentInstance.variant = variant;
    await render(fixture);
    fixture.componentInstance.tooltip().show();
    await render(fixture);
    return fixture;
  }

  it('should use a light tooltip for a light icon button', async() => {
    await createShown(IdsIconButtonVariant.LIGHT);

    expect(tooltipElement().classList.contains('ids-tooltip-light')).toBe(true);
    expect(tooltipElement().classList.contains('ids-tooltip-dark')).toBe(false);
  });

  it.each([
    IdsIconButtonVariant.PRIMARY,
    IdsIconButtonVariant.SURFACE,
    IdsIconButtonVariant.DARK,
    IdsIconButtonVariant.ERROR,
  ])('should use a dark tooltip for a %s icon button', async(variant) => {
    await createShown(variant);

    expect(tooltipElement().classList.contains('ids-tooltip-dark')).toBe(true);
  });

  it('should follow the variant changes of the icon button', async() => {
    const fixture = await createShown(IdsIconButtonVariant.PRIMARY);
    fixture.componentInstance.variant = IdsIconButtonVariant.LIGHT;
    await render(fixture);

    expect(tooltipElement().classList.contains('ids-tooltip-light')).toBe(true);
  });

  it('should prefer the explicit tooltip variant', async() => {
    const fixture = await createShown(IdsIconButtonVariant.LIGHT);
    fixture.componentInstance.tooltipVariant = 'dark';
    await render(fixture);

    expect(tooltipElement().classList.contains('ids-tooltip-dark')).toBe(true);

    fixture.componentInstance.variant = IdsIconButtonVariant.PRIMARY;
    fixture.componentInstance.tooltipVariant = 'light';
    await render(fixture);

    expect(tooltipElement().classList.contains('ids-tooltip-light')).toBe(true);
  });
});

describe('IdsIconButtonComponent tooltip disabled state', () => {
  function tooltipElement(): HTMLElement | null {
    return document.querySelector<HTMLElement>('ids-tooltip');
  }

  it('should not show the tooltip of a disabled icon button', async() => {
    const fixture = TestBed.createComponent(TooltipInheritanceHostComponent);
    fixture.componentInstance.disabled = true;
    await render(fixture);
    fixture.componentInstance.tooltip().show();
    await render(fixture);

    expect(tooltipElement()).toBeNull();
  });

  it('should hide the open tooltip when the icon button gets disabled', async() => {
    const fixture = await create(TooltipInheritanceHostComponent);
    fixture.componentInstance.tooltip().show();
    await render(fixture);
    expect(tooltipElement()).not.toBeNull();

    fixture.componentInstance.disabled = true;
    await render(fixture);

    expect(tooltipElement()).toBeNull();
  });

  it('should prefer the explicit tooltip disabled state', async() => {
    const fixture = TestBed.createComponent(TooltipInheritanceHostComponent);
    fixture.componentInstance.disabled = true;
    fixture.componentInstance.tooltipDisabled = false;
    await render(fixture);
    fixture.componentInstance.tooltip().show();
    await render(fixture);

    expect(tooltipElement()).not.toBeNull();

    fixture.componentInstance.disabled = false;
    fixture.componentInstance.tooltipDisabled = true;
    await render(fixture);

    expect(tooltipElement()).toBeNull();
  });
});
