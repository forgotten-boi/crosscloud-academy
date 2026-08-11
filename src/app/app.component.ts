import { Component, inject } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';

import { ThemeService } from './core/services/theme.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  // Injected eagerly (not lazily on first use from a page) so its OS-theme
  // listener attaches at startup rather than whenever some page happens to
  // reference the service.
  private readonly theme = inject(ThemeService);
}
