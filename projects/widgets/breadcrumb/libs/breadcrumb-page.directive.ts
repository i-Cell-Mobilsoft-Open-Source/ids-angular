import { Directive } from '@angular/core';

@Directive({
  selector: 'span[idsBreadcrumbPage]',
  host: {
    'aria-current': 'page',
    'class': 'ids-breadcrumb-page',
  },
})
export class IdsBreadcrumbPageDirective {}
