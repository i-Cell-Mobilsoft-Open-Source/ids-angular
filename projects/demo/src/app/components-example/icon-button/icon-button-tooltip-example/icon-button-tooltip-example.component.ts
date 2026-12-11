import { Component } from '@angular/core';
import { IdsIconComponent } from '@i-cell/ids-angular/icon';
import { IdsIconButtonComponent } from '@i-cell/ids-angular/icon-button';
import { IdsTooltipDirective } from '@i-cell/ids-angular/tooltip';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-icon-button-tooltip-example',
  imports: [
    IdsIconButtonComponent,
    IdsIconComponent,
    IdsTooltipDirective,
    TranslateModule,
  ],
  templateUrl: './icon-button-tooltip-example.component.html',
})
export class IconButtonTooltipExampleComponent {}
