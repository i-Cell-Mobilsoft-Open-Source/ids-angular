import {
  AUTOCOMPLETE_BASIC_FRUIT_KEYS,
  filterAutocompleteFruitOptions,
  getAutocompleteFruitLabel,
} from '../autocomplete-example.utils';

import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IdsAutocompleteChipListComponent,
  IdsAutocompleteComponent,
  IdsAutocompleteTriggerDirective,
  IdsFormFieldComponent,
  IdsLabelDirective,
  IdsOptionComponent,
} from '@i-cell/ids-angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-autocomplete-clearable-example',
  imports: [
    FormsModule,
    IdsAutocompleteChipListComponent,
    IdsAutocompleteComponent,
    IdsAutocompleteTriggerDirective,
    IdsFormFieldComponent,
    IdsLabelDirective,
    IdsOptionComponent,
    TranslateModule,
  ],
  templateUrl: './autocomplete-clearable-example.component.html',
})
export class AutocompleteClearableExampleComponent {
  private _translate = inject(TranslateService);

  public readonly options = AUTOCOMPLETE_BASIC_FRUIT_KEYS;

  public singleQuery = '';
  public multiQuery = '';
  public value: string | null = 'APPLE';
  public values: string[] = [
    'APPLE',
    'CHERRY',
  ];

  public getFruitLabel(key: string): string {
    return getAutocompleteFruitLabel(this._translate, key);
  }

  public filterOptions(query: string): string[] {
    return filterAutocompleteFruitOptions(this._translate, this.options, query);
  }

  public onSingleInput(event: Event): void {
    this.singleQuery = (event.target as HTMLInputElement).value;
  }

  public onMultiInput(event: Event): void {
    this.multiQuery = (event.target as HTMLInputElement).value;
  }
}
