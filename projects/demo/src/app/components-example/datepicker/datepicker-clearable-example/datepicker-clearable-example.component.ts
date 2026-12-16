import { Component } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { IdsDatepickerDirective, IdsDatepickerTriggerComponent } from '@i-cell/ids-angular/datepicker';
import { IdsFormFieldActionDirective, IdsFormFieldComponent, IdsInputDirective, IdsLabelDirective } from '@i-cell/ids-angular/forms';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-datepicker-clearable-example',
  imports: [
    FormsModule,
    IdsDatepickerDirective,
    IdsDatepickerTriggerComponent,
    IdsFormFieldActionDirective,
    IdsFormFieldComponent,
    IdsInputDirective,
    IdsLabelDirective,
    ReactiveFormsModule,
    TranslateModule,
  ],
  templateUrl: './datepicker-clearable-example.component.html',
})
export class DatepickerClearableExampleComponent {
  public date: Date | null = new Date('2026-10-15T00:00:00');
  public control = new FormControl<Date | null>(new Date('2026-10-15T00:00:00'));
}
