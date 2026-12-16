import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IdsFormFieldComponent, IdsInputDirective, IdsLabelDirective } from '@i-cell/ids-angular/forms';
import { TranslateModule } from '@ngx-translate/core';

const SAMPLE_TEXT = 'Lorem ipsum dolor sit amet,\nconsectetur adipiscing elit,\nsed do eiusmod tempor.';

@Component({
  selector: 'app-form-field-textarea-clearable-example',
  imports: [
    FormsModule,
    IdsFormFieldComponent,
    IdsLabelDirective,
    IdsInputDirective,
    TranslateModule,
  ],
  templateUrl: './form-field-textarea-clearable-example.component.html',
})
export class FormFieldTextareaClearableExampleComponent {
  public value = SAMPLE_TEXT;
  public notClearableValue = SAMPLE_TEXT;
}
