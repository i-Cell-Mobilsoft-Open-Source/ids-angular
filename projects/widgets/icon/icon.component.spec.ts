import { IDS_ICON_DEFAULT_CONFIG } from './icon-defaults';
import { IdsIconComponent } from './icon.component';
import { IDS_ICON_PARENT } from './tokens/icon-parent';

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Provider, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DomSanitizer } from '@angular/platform-browser';
import { axe } from 'jest-axe';
import { config } from 'rxjs';

const svgMarkup = '<svg viewBox="0 0 24 24"><path d="M0 0h24v24H0z" /></svg>';

let fixture: ComponentFixture<IdsIconComponent>;
let element: HTMLElement;
let http: HttpTestingController;

async function configure(providers: Provider[] = []): Promise<void> {
  TestBed.resetTestingModule();
  await TestBed.configureTestingModule({
    imports: [IdsIconComponent],
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      ...providers,
    ],
  }).compileComponents();
  http = TestBed.inject(HttpTestingController);
}

async function render(): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
}

async function setInputs(inputs: Record<string, unknown>): Promise<void> {
  Object.entries(inputs).forEach(([
    name,
    value,
  ]) => fixture.componentRef.setInput(name, value));
  await render();
}

async function create(inputs: Record<string, unknown> = {}): Promise<void> {
  fixture = TestBed.createComponent(IdsIconComponent);
  element = fixture.nativeElement as HTMLElement;
  await setInputs(inputs);
}

/** Sorted, because the order of the class bindings is not guaranteed. */
function classes(): string[] {
  return Array.from(element.classList).sort();
}

function flushSvg(url: string, body = svgMarkup): void {
  const request = http.expectOne(url);
  expect(request.request.responseType).toBe('text');
  request.flush(body);
}

beforeEach(async() => {
  await configure();
});

afterEach(() => {
  http.verify();
  jest.restoreAllMocks();
});

describe('IdsIconComponent rendering', () => {
  it('should render an svg sourced icon with the default configuration', async() => {
    await create();

    expect(classes()).toEqual([
      'ids-icon',
      'ids-icon-smallcollection-compact',
      'ids-icon-surface',
      'ids-icon-svg',
    ]);
    expect(element.id).toMatch(/^ids-icon-\d+$/);
    expect(element.hasAttribute('fonticon')).toBe(false);
    expect(element.childNodes).toHaveLength(0);
  });

  it('should render a font icon with the given size, size collection and variant', async() => {
    await create({ fontIcon: 'moon', size: 'comfortable', sizeCollection: 'big', variant: 'primary' });

    expect(classes()).toEqual([
      'ids-icon',
      'ids-icon-bigcollection-comfortable',
      'ids-icon-font',
      'ids-icon-primary',
    ]);
    expect(element.getAttribute('fonticon')).toBe('moon');
  });

  it('should use a provided default configuration and map the font names', async() => {
    await configure([
      {
        provide: IDS_ICON_DEFAULT_CONFIG,
        useValue: { size: 'dense', sizeCollection: 'big', variant: 'brand', fontNameMappings: { home: 'house' } },
      },
    ]);
    await create({ fontIcon: 'home' });

    expect(classes()).toEqual(expect.arrayContaining([
      'ids-icon-bigcollection-dense',
      'ids-icon-brand',
    ]));
    expect(element.getAttribute('fonticon')).toBe('house');

    await setInputs({ fontIcon: 'moon' });
    expect(element.getAttribute('fonticon')).toBe('moon');
  });

  it('should prefer the variant of the parent component', async() => {
    await configure([
      {
        provide: IDS_ICON_PARENT,
        useValue: { embeddedIconVariant: signal('light') },
      },
    ]);
    await create({ fontIcon: 'moon', variant: 'primary' });

    expect(classes()).toContain('ids-icon-light');
    expect(classes()).not.toContain('ids-icon-primary');
  });

  it('should throw when a font icon and an svg icon are used together', () => {
    fixture = TestBed.createComponent(IdsIconComponent);
    fixture.componentRef.setInput('fontIcon', 'moon');
    fixture.componentRef.setInput('svgIcon', 'user');

    expect(() => fixture.detectChanges()).toThrow('ids-icon: Font icon and svg icon can not be used together!');
    http.match(() => true);
  });
});

describe('IdsIconComponent svg loading', () => {
  it('should load the svg from the root without an assets path', async() => {
    await create({ svgIcon: 'user' });
    flushSvg('/user.svg');

    expect(element.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 24 24');
  });

  it('should load the svg from the configured assets path', async() => {
    await configure([
      {
        provide: IDS_ICON_DEFAULT_CONFIG,
        useValue: { iconAssetsPath: 'assets/icons' },
      },
    ]);
    await create({ svgIcon: 'user' });

    flushSvg('assets/icons/user.svg');
    expect(element.querySelectorAll('svg')).toHaveLength(1);
  });

  it('should replace the previous svg and the text nodes, but keep the other elements', async() => {
    await create({ svgIcon: 'user' });
    flushSvg('/user.svg');
    element.append('text', document.createElement('span'));

    await setInputs({ svgIcon: 'moon' });
    flushSvg('/moon.svg', '<svg id="moon"></svg>');

    expect(Array.from(element.childNodes).map((node) => node.nodeName.toLowerCase())).toEqual([
      'span',
      'svg',
    ]);
    expect(element.querySelector('svg')!.id).toBe('moon');
  });

  it('should not request the svg when the sanitizer rejects its url', async() => {
    jest.spyOn(TestBed.inject(DomSanitizer), 'sanitize').mockReturnValue(null);

    await create({ svgIcon: 'user' });

    http.expectNone('/user.svg');
    expect(element.querySelector('svg')).toBeNull();
  });

  it('should report an error when the response contains no svg', async() => {
    const onUnhandledError = jest.fn();
    jest.replaceProperty(config, 'onUnhandledError', onUnhandledError);
    await create({ svgIcon: 'user' });

    flushSvg('/user.svg', '<div></div>');
    // RxJS reports the error of a subscriber in a later macrotask
    await new Promise((resolve) => setTimeout(resolve));

    expect(onUnhandledError).toHaveBeenCalledWith(new Error('ids-icon: Svg element creation failed!'));
    expect(element.querySelector('svg')).toBeNull();
  });
});

describe('IdsIconComponent accessibility', () => {
  it('should be a decorative image by default', async() => {
    await create({ fontIcon: 'moon' });

    expect(element.getAttribute('role')).toBe('img');
    expect(element.getAttribute('aria-hidden')).toBe('true');
  });

  it('should be exposed when it is not hidden', async() => {
    await create({ fontIcon: 'moon', 'aria-hidden': 'false' });

    expect(element.getAttribute('aria-hidden')).toBe('false');
  });

  it.each<[string, () => Promise<void>]>([
    [
      'as a decorative font icon',
      (): Promise<void> => create({ fontIcon: 'moon' }),
    ],
    [
      'as a decorative svg icon',
      async(): Promise<void> => {
        await create({ svgIcon: 'user' }); flushSvg('/user.svg');
      },
    ],
    [
      'as a labelled meaningful icon',
      async(): Promise<void> => {
        await create({ fontIcon: 'moon', 'aria-hidden': false });
        element.setAttribute('aria-label', 'Dark mode');
      },
    ],
  ])('should have no axe violations %s', async(_name, setup) => {
    await setup();

    expect(await axe(element)).toHaveNoViolations();
  });
});
