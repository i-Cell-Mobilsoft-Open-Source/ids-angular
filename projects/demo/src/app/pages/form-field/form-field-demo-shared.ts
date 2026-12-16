import { WidgetDocsService } from '../../services/widget-docs.service';

import { computed, Signal } from '@angular/core';
import { DemoControl, DemoControlConfig } from '@demo-types/demo-control.type';
import { DemoMethodConfig } from '@demo-types/demo-method.type';
import { convertEnumToStringArray } from '@demo-utils/convert-enum-to-string-array';
import { IdsSize, IdsSizeType } from '@i-cell/ids-angular/core';
import {
  IDS_FORM_FIELD_DEFAULT_CONFIG_FACTORY,
  IDS_INPUT_DEFAULT_CONFIG_FACTORY,
  IdsFormFieldVariant,
  IdsFormFieldVariantType,
} from '@i-cell/ids-angular/forms';

const FORM_FIELD_DOCS_PATH = 'forms/components/form-field/form-field.component.docs.json';
const INPUT_DOCS_PATH = 'forms/components/input/input.directive.docs.json';
const defaultConfig = IDS_FORM_FIELD_DEFAULT_CONFIG_FACTORY();
const inputDefaultConfig = IDS_INPUT_DEFAULT_CONFIG_FACTORY();

export type FormFieldInputControls = {
  size: IdsSizeType,
  variant: IdsFormFieldVariantType,
};

export type FormFieldInputHelperControls = {
  hasLeadingIcon: boolean,
  hasPrefix: boolean,
  prefix: string,
  hasSuffix: boolean,
  suffix: string,
  hasTrailingIcon: boolean,
  hasAction: boolean,
  label: string,
  hintMessage: string,
  dynamicRequired: boolean,
};

export type FormFieldTextareaHelperControls = {
  label: string,
  hintMessage: string,
};

export type InputInputControls = {
  placeholder: string,
  readonly: boolean,
  disabled: boolean,
  required: boolean,
  canHandleSuccessState: boolean,
  name: string,
  clearable: boolean,
  ariaLabelClear: string,
};

export type ClearableControls = {
  clearable: boolean,
  ariaLabelClear: string,
};

export type InputClearControls = Pick<InputInputControls, keyof ClearableControls>;

const CLEARABLE_FALLBACK_DESCRIPTION = 'Whether a clear button is shown when the field has a value.';
const ARIA_LABEL_CLEAR_FALLBACK_DESCRIPTION = 'Tooltip label and aria-label of the clear button.';

function withDescriptionPrefix(description: Signal<string>, prefix?: string): Signal<string> {
  return prefix ? computed(() => `${prefix} ${description()}`) : description;
}

export function getClearableControl(
  widgetDocs: WidgetDocsService,
  docsPath: string,
  defaultValue: boolean,
  descriptionPrefix?: string,
): DemoControlConfig<Pick<ClearableControls, 'clearable'>>['clearable'] {
  return {
    description: withDescriptionPrefix(
      widgetDocs.getDescription(docsPath, 'clearable', CLEARABLE_FALLBACK_DESCRIPTION),
      descriptionPrefix,
    ),
    type: 'boolean',
    default: defaultValue,
    control: DemoControl.SWITCH,
  };
}

export function getAriaLabelClearControl(
  widgetDocs: WidgetDocsService,
  docsPath: string,
  descriptionPrefix?: string,
): DemoControlConfig<Pick<ClearableControls, 'ariaLabelClear'>>['ariaLabelClear'] {
  return {
    description: withDescriptionPrefix(
      widgetDocs.getDescription(docsPath, 'ariaLabelClear', ARIA_LABEL_CLEAR_FALLBACK_DESCRIPTION),
      descriptionPrefix,
    ),
    type: 'string',
    default: '',
    demoDefault: 'Clear',
    control: DemoControl.TEXT,
  };
}

/**
 * Clear controls of `idsInput` (input, textarea, datepicker).
 * @param descriptionPrefix optional prefix, e.g. `(idsInput)` when the controls are listed under another widget
 */
export function getInputClearControlConfig(
  widgetDocs: WidgetDocsService,
  descriptionPrefix?: string,
): DemoControlConfig<InputClearControls> {
  return {
    clearable: getClearableControl(widgetDocs, INPUT_DOCS_PATH, inputDefaultConfig.clearable, descriptionPrefix),
    ariaLabelClear: getAriaLabelClearControl(widgetDocs, INPUT_DOCS_PATH, descriptionPrefix),
  };
}

export function getFormFieldInputControlConfig(widgetDocs: WidgetDocsService): DemoControlConfig<FormFieldInputControls> {
  return {
    size: {
      description: widgetDocs.getDescription(FORM_FIELD_DOCS_PATH, 'size', 'Size of the form field.'),
      type: 'IdsSizeType',
      default: defaultConfig.size,
      control: DemoControl.SELECT,
      list: convertEnumToStringArray(IdsSize),
    },
    variant: {
      description: widgetDocs.getDescription(FORM_FIELD_DOCS_PATH, 'variant', 'Variant of the form field.'),
      type: 'IdsFormFieldVariantType',
      default: defaultConfig.variant,
      control: DemoControl.SELECT,
      list: convertEnumToStringArray(IdsFormFieldVariant),
    },
  };
}

export const formFieldMethodControlConfig: DemoMethodConfig = [
  {
    name: 'getConnectedOverlayOrigin()',
    description: 'Gets the connected overlay origin element. This is the element to which the overlay will be connected.',
    returnType: 'ElementRef',
  },
  {
    name: 'containerClick(event: MouseEvent)',
    description: 'Simulates a click on the form field container. ' +
                ' This is used to test if the form field can handle clicks on the container.',
    returnType: 'void',
    parameters: ['event'],
    parameterTypes: ['MouseEvent'],
    parameterDescriptions: ['The click event.'],
  },
];
