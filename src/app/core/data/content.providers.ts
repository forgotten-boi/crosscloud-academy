import { Provider } from '@angular/core';

import { environment } from '../../../environments/environment';
import { ApiContentRepository } from './api-content.repository';
import { ContentRepository } from './content.repository';
import { LocalContentRepository } from './local-content.repository';

/**
 * Binds the one implementation the app runs with. Every consumer injects the
 * abstract `ContentRepository`, so this is the entire cost of moving the guide
 * to a server.
 */
export function provideContent(): Provider[] {
  return [
    {
      provide: ContentRepository,
      useClass: environment.contentSource === 'api' ? ApiContentRepository : LocalContentRepository,
    },
  ];
}
