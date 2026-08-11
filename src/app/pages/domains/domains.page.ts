import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonIcon,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { ContentRepository } from '../../core/data/content.repository';

/** The twelve areas of the platform, as the main way into the guide. */
@Component({
  selector: 'app-domains',
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonIcon, RouterLink],
  template: `
    <ion-header [translucent]="true">
      <ion-toolbar>
        <ion-title>Areas</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content [fullscreen]="true" class="ion-padding">
      <p class="a2a-muted intro">
        Twelve slices of the platform, roughly in the order they matter when you are
        moving a workload across.
      </p>

      <div class="grid">
        @for (domain of domains(); track domain.id) {
          <a class="card a2a-surface" [routerLink]="['/domain', domain.id]">
            <div class="icon" [style.color]="'var(--ion-color-' + domain.color + ')'">
              <ion-icon [name]="domain.icon" />
            </div>
            <div class="body">
              <h2>{{ domain.title }}</h2>
              <p>{{ domain.tagline }}</p>
            </div>
            <ion-icon name="chevron-forward-outline" class="chevron" />
          </a>
        } @empty {
          <p class="a2a-muted">Loading…</p>
        }
      </div>
    </ion-content>
  `,
  styles: `
    .intro {
      margin: 0 0 1rem;
      line-height: 1.55;
    }

    .grid {
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
    }

    @media (min-width: 720px) {
      .grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
      }
    }

    .card {
      display: flex;
      align-items: center;
      gap: 0.8rem;
      padding: 0.85rem 0.9rem;
      text-decoration: none;
      color: var(--ion-text-color);
    }

    .icon {
      flex: 0 0 auto;
      display: grid;
      place-items: center;
      width: 2.6rem;
      height: 2.6rem;
      border-radius: 12px;
      background: var(--ion-color-step-100, rgba(127, 127, 127, 0.1));
      transition: transform var(--a2a-transition);
    }

    @media (hover: hover) {
      a.a2a-surface:hover .icon {
        transform: scale(1.06);
      }
    }

    .icon ion-icon {
      font-size: 1.4rem;
    }

    .body {
      flex: 1 1 auto;
      min-width: 0;
    }

    h2 {
      margin: 0 0 0.15rem;
      font-size: 0.98rem;
      font-weight: 650;
      letter-spacing: -0.01em;
    }

    .body p {
      margin: 0;
      font-size: 0.82rem;
      line-height: 1.45;
      color: var(--ion-color-step-600, #6b7280);
    }

    .chevron {
      flex: 0 0 auto;
      font-size: 1rem;
      opacity: 0.35;
      transition: transform var(--a2a-transition);
    }

    @media (hover: hover) {
      a.a2a-surface:hover .chevron {
        transform: translateX(2px);
      }
    }
  `,
})
export class DomainsPage {
  private readonly content = inject(ContentRepository);

  protected readonly domains = toSignal(this.content.getDomains(), { initialValue: [] });
}
