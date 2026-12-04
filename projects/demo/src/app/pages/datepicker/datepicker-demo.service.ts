import { WidgetDocsService } from '../../services/widget-docs.service';

import { inject, Injectable } from '@angular/core';
import { FormControl } from '@angular/forms';
import { DemoApiControlConfig } from '@demo-types/demo-api-control.type';
import { DemoControl, DemoControlConfig } from '@demo-types/demo-control.type';
import { DemoMethodConfig } from '@demo-types/demo-method.type';
import { DemoSlotConfig } from '@demo-types/demo-slot.type';
import { convertEnumToStringArray } from '@demo-utils/convert-enum-to-string-array';
import { getDefaultFromDemoConfig } from '@demo-utils/get-defaults-from-demo-config';
import { getDemoApiTitle } from '@demo-utils/get-demo-api-title';
import { IdsSize, IdsSizeType } from '@i-cell/ids-angular/core';
import { IDS_DATEPICKER_DEFAULT_CONFIG_FACTORY, IdsDatepickerView, IdsDatepickerViewType } from '@i-cell/ids-angular/datepicker';
import { IDS_FORM_FIELD_DEFAULT_CONFIG_FACTORY, IDS_INPUT_DEFAULT_CONFIG_FACTORY } from '@i-cell/ids-angular/forms';
import { IdsOverlayPanelAppearance, IdsOverlayPanelAppearanceType } from '@i-cell/ids-angular/overlay-panel';
import { TranslateService } from '@ngx-translate/core';

const DATEPICKER_TRIGGER_DOCS_PATH = 'datepicker/trigger/datepicker-trigger.component.docs.json';
const FORM_FIELD_DOCS_PATH = 'forms/components/form-field/form-field.component.docs.json';
const DATEPICKER_DOCS_PATH = 'datepicker/datepicker.directive.docs.json';
const DATEPICKER_TRIGGER_SLOTS_DOCS_PATH = 'datepicker/trigger/datepicker-trigger.component.slots.docs.json';
const INPUT_DOCS_PATH = 'forms/components/input/input.directive.docs.json';

const formFieldDefaultConfig = IDS_FORM_FIELD_DEFAULT_CONFIG_FACTORY();
const datepickerDefaultConfig = IDS_DATEPICKER_DEFAULT_CONFIG_FACTORY();
const inputDefaultConfig = IDS_INPUT_DEFAULT_CONFIG_FACTORY();

type FormFieldInputControls = {
  size: IdsSizeType,
};

type DatepickerInputControls = {
  appearance: IdsOverlayPanelAppearanceType,
  minDate: string,
  maxDate: string,
  view: IdsDatepickerViewType,
  allowAdjacentMonthSelection: boolean,
  yearsPerPage: number,
  clearable: boolean,
  ariaLabelClear: string,
  disabled: boolean,
  required: boolean,
  readonly: boolean,
};

@Injectable()
export class DatepickerDemoService {
  private readonly _apiTitleTranslate = inject(TranslateService);
  private readonly _widgetDocs = inject(WidgetDocsService);

  public readonly formFieldInputControlConfig: DemoControlConfig<FormFieldInputControls> = {
    size: {
      description: this._widgetDocs.getDescription(FORM_FIELD_DOCS_PATH, 'size', 'Form field size.'),
      type: 'IdsSizeType',
      default: formFieldDefaultConfig.size,
      control: DemoControl.SELECT,
      list: convertEnumToStringArray(IdsSize),
    },
  };

  public readonly datepickerInputControlConfig: DemoControlConfig<DatepickerInputControls> = {
    minDate: {
      description: this._widgetDocs.getDescription(DATEPICKER_DOCS_PATH, 'minDate', 'The datepicker\'s minimum date'),
      type: 'Date',
      default: '-',
      demoDefault: '',
      control: DemoControl.DATE,
    },
    maxDate: {
      description: this._widgetDocs.getDescription(DATEPICKER_DOCS_PATH, 'maxDate', 'The datepicker\'s maximum date'),
      type: 'Date',
      default: '-',
      demoDefault: '',
      control: DemoControl.DATE,
    },
    view: {
      description: this._widgetDocs.getDescription(
        DATEPICKER_DOCS_PATH,
        'view',
        'The starting view of the datepicker\'s calendar popup (day, month, year)',
      ),
      type: 'IdsDatepickerView',
      default: datepickerDefaultConfig.view,
      control: DemoControl.SELECT,
      list: convertEnumToStringArray(IdsDatepickerView),
    },
    appearance: {
      description: this._widgetDocs.getDescription(
        DATEPICKER_DOCS_PATH,
        'appearance',
        'The appearance of the datepicker\'s calendar popup',
      ),
      type: 'IdsOverlayPanelAppearanceType',
      default: datepickerDefaultConfig.appearance,
      control: DemoControl.SELECT,
      list: convertEnumToStringArray(IdsOverlayPanelAppearance),
    },
    allowAdjacentMonthSelection: {
      description: this._widgetDocs.getDescription(
        DATEPICKER_DOCS_PATH,
        'allowAdjacentMonthSelection',
        'Allow selection of visible days from the previous or next month.',
      ),
      type: 'boolean',
      default: datepickerDefaultConfig.allowAdjacentMonthSelection,
      control: DemoControl.SWITCH,
    },
    yearsPerPage: {
      description: this._widgetDocs.getDescription(
        DATEPICKER_DOCS_PATH,
        'yearsPerPage',
        'The number of years displayed per page in the year view of the datepicker\'s calendar popup',
      ),
      type: 'number',
      default: datepickerDefaultConfig.yearsPerPage,
      control: DemoControl.NUMBER,
    },
    clearable: {
      description: this._widgetDocs.getDescription(INPUT_DOCS_PATH, 'clearable', 'Whether the input shows a clear button.'),
      type: 'boolean',
      default: inputDefaultConfig.clearable,
      control: DemoControl.SWITCH,
    },
    ariaLabelClear: {
      description: this._widgetDocs.getDescription(
        INPUT_DOCS_PATH,
        'ariaLabelClear',
        'Tooltip label and aria-label for the clear button.',
      ),
      type: 'string',
      default: '',
      demoDefault: 'clear',
      control: DemoControl.TEXT,
    },
    disabled: {
      description: this._widgetDocs.getDescription([
        DATEPICKER_DOCS_PATH,
        INPUT_DOCS_PATH,
      ], 'disabled', 'Whether the input is disabled or not.'),
      type: 'boolean',
      default: false,
      control: DemoControl.SWITCH,
      onModelChange: (isDisabled?: boolean) => {
        if (isDisabled) {
          this.control.disable();
        } else {
          this.control.enable();
        }
      },
    },
    required: {
      description: this._widgetDocs.getDescription([
        DATEPICKER_DOCS_PATH,
        INPUT_DOCS_PATH,
      ], 'required', 'Whether the input is required or not.'),
      type: 'boolean',
      default: false,
      control: DemoControl.SWITCH,
    },
    readonly: {
      description: this._widgetDocs.getDescription([
        DATEPICKER_DOCS_PATH,
        INPUT_DOCS_PATH,
      ], 'readonly', 'Whether the input is readonly or not.'),
      type: 'boolean',
      default: false,
      control: DemoControl.SWITCH,
    },
  };

  public readonly datepickerMethodConfig: DemoMethodConfig = [
    {
      name: 'writeValue(obj:unknown): void',
      description: 'Writes a new value to the element.',
      returnType: 'void',
      parameters: ['obj'],
      parameterTypes: ['unknown'],
      parameterDescriptions: ['The value to be written.'],
    },
    {
      name: 'registerOnChange(fn: ()=>void)',
      description: 'Registers a callback function that should be called when the control\'s value changes in the UI.',
      parameters: ['fn'],
      parameterTypes: ['()=>void'],
      parameterDescriptions: ['The callback function.'],
      returnType: 'void',
    },
    {
      name: 'registerOnTouched(fn: ()=>unknown)',
      description: 'Registers a callback function that should be called when the control is touched.',
      parameters: ['fn'],
      parameterTypes: ['()=>unknown'],
      parameterDescriptions: ['The callback function.'],
      returnType: 'void',
    },
    {
      name: 'validate(control: AbstractControl): ValidationErrors | null',
      description: 'Validates the control\'s value and returns validation errors if the value is invalid, or null if the value is valid.',
      returnType: 'ValidationErrors | null',
      parameters: ['control'],
      parameterTypes: ['AbstractControl'],
      parameterDescriptions: ['The control to validate.'],
    },
    {
      name: 'registerOnValidatorChange(fn: () => void): void',
      description: 'Registers a callback function that should be called when the validator needs to be re-evaluated.',
      returnType: 'void',
      parameters: ['fn'],
      parameterTypes: ['() => void'],
      parameterDescriptions: ['The callback function to register.'],
    },
    {
      name: 'open(): void',
      description: 'Opens the datepicker\'s calendar popup.',
      returnType: 'void',
    },
    {
      name: 'close(): void',
      description: 'Closes the datepicker\'s calendar popup.',
      returnType: 'void',
    },
  ];

  public pageSelectorMethodConfig: DemoMethodConfig = [
    {
      name: 'hasPreviousPage(): boolean',
      description: 'Checks if there is a previous page in the date selector (day, month, year).',
      returnType: 'boolean',
    },
    {
      name: 'gotoPreviousPage()',
      description: 'Goes to the previous page in the date selector (day, month, year).',
      returnType: 'void',
    },

    {
      name: 'hasNextPage(): boolean',
      description: 'Checks if there is a next page in the date selector (day, month, year).',
      returnType: 'boolean',
    },
    {
      name: 'gotoNextPage()',
      description: 'Goes to the next page in the date selector (day, month, year).',
      returnType: 'void',
    },
  ];

  public formFieldDefaults = getDefaultFromDemoConfig<FormFieldInputControls>(this.formFieldInputControlConfig);
  public datepickerDefaults = getDefaultFromDemoConfig<DatepickerInputControls>(this.datepickerInputControlConfig);

  public formFieldModel: FormFieldInputControls = { ...this.formFieldDefaults };
  public datepickerModel: DatepickerInputControls = { ...this.datepickerDefaults };

  public input = '';
  public nestedScrollInput = '';
  public control = new FormControl('');

  public reset(): void {
    this.formFieldModel = { ...this.formFieldDefaults };
    this.datepickerModel = { ...this.datepickerDefaults };

    this.input = '';
    this.nestedScrollInput = '';
    this.control.enable();
    this.control.setValue('');
  }

  public readonly datepickerPropControlConfig: DemoControlConfig<unknown> = {
    formatter: {
      description: this._widgetDocs.getDescription(
        DATEPICKER_DOCS_PATH,
        'formatter',
        'Function used to format a Date value into the text shown in the input.',
      ),
      type: '(date: Date) => string',
      default: '-',
    },
    parser: {
      description: this._widgetDocs.getDescription(
        DATEPICKER_DOCS_PATH,
        'parser',
        'Function used to parse the text typed in the input back into a Date value.',
      ),
      type: '(value: string) => Date | null',
      default: '-',
    },
    openedInput: {
      description: this._widgetDocs.getDescription(
        DATEPICKER_DOCS_PATH,
        'openedInput',
        'Whether the datepicker\'s calendar popup should be open initially (alias: "opened").',
      ),
      type: 'boolean',
      default: false,
    },
    monthSelected: {
      description: this._widgetDocs.getDescription(
        DATEPICKER_DOCS_PATH,
        'monthSelected',
        'Emitted when a month is selected in the calendar popup.',
      ),
      type: 'EventEmitter<Date>',
      default: '-',
    },
    yearSelected: {
      description: this._widgetDocs.getDescription(
        DATEPICKER_DOCS_PATH,
        'yearSelected',
        'Emitted when a year is selected in the calendar popup.',
      ),
      type: 'EventEmitter<Date>',
      default: '-',
    },
  };

  public getMethodConfig(): DemoMethodConfig[] {
    return [
      this.datepickerMethodConfig,
      this.pageSelectorMethodConfig,
    ];
  }

  public getMethodTitles(): string[] {
    return [
      'Datepicker Methods',
      'Date Selector Methods (day, month, year)',
    ];
  }

  public readonly triggerPropControlConfig: DemoControlConfig<unknown> = {
    datepicker: {
      description: this._widgetDocs.getDescription(
        DATEPICKER_TRIGGER_DOCS_PATH,
        'datepicker',
        'The IdsDatepickerDirective instance the trigger opens the calendar popup for (alias: "for"). Required.',
      ),
      type: 'IdsDatepickerDirective',
      default: '-',
    },
    ariaLabel: {
      description: this._widgetDocs.getDescription(DATEPICKER_TRIGGER_DOCS_PATH, 'ariaLabel', 'aria-label for the trigger button.'),
      type: 'string | null',
      default: null,
    },
    size: {
      description: this._widgetDocs.getDescription(DATEPICKER_TRIGGER_DOCS_PATH, 'size', 'Size of the datepicker trigger button.'),
      type: 'IdsSizeType',
      default: IdsSize.DENSE,
    },
  };

  public getApiConfig(): DemoApiControlConfig[] {
    return [
      {
        title: getDemoApiTitle(this._apiTitleTranslate, 'COMPONENTS.FORM_FIELD', 'API.PROPERTY_GROUP.DEFAULT'),
        config: this.formFieldInputControlConfig,
      },
      {
        title: getDemoApiTitle(this._apiTitleTranslate, 'COMPONENTS.DATEPICKER', 'API.PROPERTY_GROUP.DEFAULT'),
        config: { ...this.datepickerInputControlConfig, ...this.datepickerPropControlConfig },
      },
      {
        title: getDemoApiTitle(this._apiTitleTranslate, 'COMPONENTS.DATEPICKER', 'API.PROPERTY_GROUP.TRIGGER_COMPONENT'),
        config: this.triggerPropControlConfig,
      },
    ];
  }

  public readonly triggerSlotControlConfig: DemoSlotConfig = [
    {
      name: 'icon',
      selector: '[slot="icon"]',
      description: this._widgetDocs.getDescription(
        DATEPICKER_TRIGGER_SLOTS_DOCS_PATH,
        'icon',
        'Content projected into the trigger button (marked with slot="icon"). Defaults to a calendar icon if nothing is projected.',
      ),
    },
  ];

  public getSlotConfig(): DemoSlotConfig[] {
    return [this.triggerSlotControlConfig];
  }

  public getSlotTitles(): string[] {
    return ['Datepicker trigger'];
  }
}
