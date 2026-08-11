import { Component, inject } from '@angular/core';
import {
  IonBadge,
  IonIcon,
  IonLabel,
  IonTabBar,
  IonTabButton,
  IonTabs,
} from '@ionic/angular/standalone';

import { ProgressService } from '../../core/services/progress.service';

@Component({
  selector: 'app-tabs',
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, IonBadge],
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="home">
          <ion-icon name="home-outline" />
          <ion-label>Home</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="domains">
          <ion-icon name="grid-outline" />
          <ion-label>Areas</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="map">
          <ion-icon name="git-compare-outline" />
          <ion-label>Map</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="toolkit">
          <ion-icon name="construct-outline" />
          <ion-label>Toolkit</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="saved">
          <ion-icon name="bookmark-outline" />
          <ion-label>Saved</ion-label>
          @if (progress.bookmarkCount() > 0) {
            <ion-badge color="primary">{{ progress.bookmarkCount() }}</ion-badge>
          }
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  `,
  styles: `
    ion-tab-bar {
      --color-selected: var(--ion-color-primary);
      border-top: 1px solid var(--a2a-hairline);
    }

    ion-tab-button {
      transition: color var(--a2a-transition);
    }

    ion-tab-button ion-icon {
      transition: transform var(--a2a-transition);
    }

    ion-tab-button.tab-selected ion-icon {
      transform: translateY(-1px) scale(1.08);
    }
  `,
})
export class TabsPage {
  protected readonly progress = inject(ProgressService);
}
