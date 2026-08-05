import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonIcon } from '@ionic/angular/standalone';

/** Shown when a detail page resolves to nothing — usually a stale bookmark. */
@Component({
  selector: 'app-not-found',
  imports: [RouterLink, IonButton, IonIcon],
  template: `
    <div class="wrap">
      <ion-icon name="search-outline" />
      <h2>Not found</h2>
      <p>
        This {{ what() }} no longer exists. It may have been renamed since the link was
        saved.
      </p>
      <ion-button fill="outline" routerLink="/tabs/home">Back to the guide</ion-button>
    </div>
  `,
  styles: `
    .wrap {
      padding: 3rem 1rem;
      text-align: center;
      color: var(--ion-color-step-550, #6b7280);
    }

    ion-icon {
      font-size: 2.4rem;
      opacity: 0.3;
    }

    h2 {
      margin: 0.8rem 0 0.4rem;
      font-size: 1.1rem;
      font-weight: 650;
      color: var(--ion-text-color);
    }

    p {
      margin: 0 0 1.2rem;
      font-size: 0.88rem;
      line-height: 1.55;
    }
  `,
})
export class NotFoundComponent {
  /** Noun for the message, e.g. 'topic' or 'mapping'. */
  readonly what = input('page');
}
