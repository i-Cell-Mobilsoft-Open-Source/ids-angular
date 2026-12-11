import { DatepickerDemoService } from './datepicker-demo.service';

import { ControlTableComponent } from '../../components/control-table/control-table.component';
import { DemoAndCodeComponent } from '../../components/tabs/demo-and-code/demo-and-code.component';
import { TryoutControlComponent } from '../../components/tryout/tryout-controls.component';
import { TryoutComponent } from '../../components/tryout/tryout.component';
import { DATEPICKER_EXAMPLES } from '../../components-example/datepicker/datepicker-examples';
import { IdsExampleViewerComponent } from '../../shared/ids-example-viewer/ids-example-viewer.component';

import { Component, inject } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { IdsDatepickerDirective, IdsDatepickerTriggerComponent } from '@i-cell/ids-angular/datepicker';
import {
  IdsErrorMessageComponent,
  IdsFormFieldComponent,
  IdsInputDirective,
  IdsLabelDirective,
  IdsFormFieldActionDirective,
  IdsErrorDefinitionDirective,
} from '@i-cell/ids-angular/forms';
import { IdsIconComponent } from '@i-cell/ids-angular/icon';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-datepicker-demo',
  imports: [
    TryoutComponent,
    IdsFormFieldComponent,
    IdsLabelDirective,
    IdsInputDirective,
    IdsFormFieldActionDirective,
    IdsErrorMessageComponent,
    IdsErrorDefinitionDirective,
    FormsModule,
    ReactiveFormsModule,
    TranslateModule,
    IdsDatepickerDirective,
    IdsDatepickerTriggerComponent,
    IdsIconComponent,
    DemoAndCodeComponent,
    TryoutControlComponent,
    ControlTableComponent,
    IdsExampleViewerComponent,
  ],
  templateUrl: './datepicker-demo.component.html',
  styleUrls: [
    '../demo-page.scss',
    './datepicker-demo.component.scss',
  ],
})
export class DatepickerDemoComponent {
  protected _datepickerDemoService = inject(DatepickerDemoService);
  public readonly datepickerExamples = DATEPICKER_EXAMPLES;
}
