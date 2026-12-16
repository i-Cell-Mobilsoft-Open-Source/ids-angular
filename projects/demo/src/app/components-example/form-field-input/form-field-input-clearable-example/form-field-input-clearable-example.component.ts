import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IdsFormFieldComponent, IdsInputDirective, IdsLabelDirective } from '@i-cell/ids-angular/forms';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-form-field-input-clearable-example',
  imports: [
    FormsModule,
    IdsFormFieldComponent,
    IdsLabelDirective,
    IdsInputDirective,
    TranslateModule,
  ],
  templateUrl: './form-field-input-clearable-example.component.html',
})
export class FormFieldInputClearableExampleComponent {
  public value = '';
}
