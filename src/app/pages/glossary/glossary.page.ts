import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonSearchbar,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { ContentRepository } from '../../core/data/content.repository';
import { Cloud } from '../../core/models/content.models';
import { DirectionService } from '../../core/services/direction.service';
import { DirectionToggleComponent } from '../../shared/direction-toggle.component';

@Component({
  selector: 'app-glossary',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonBackButton,
    IonSearchbar,
    DirectionToggleComponent,
  ],
  template: `
    <ion-header [translucent]="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/toolkit" />
        </ion-buttons>
        <ion-title>Glossary</ion-title>
      </ion-toolbar>
      <ion-toolbar>
        <ion-searchbar
          placeholder="Search terms"
          [debounce]="120"
          [attr.value]="q()"
          (ionInput)="query.set($any($event.target).value ?? '')"
        />
      </ion-toolbar>
    </ion-header>

    <ion-content [fullscreen]="true" class="ion-padding">
      <app-direction-toggle />

      <div class="filters">
        <button type="button" class="filter" [class.on]="!cloud()" (click)="cloud.set(null)">
          Both
        </button>
        <button
          type="button"
          class="filter aws"
          [class.on]="cloud() === 'aws'"
          (click)="cloud.set('aws')"
        >
          AWS terms
        </button>
        <button
          type="button"
          class="filter azure"
          [class.on]="cloud() === 'azure'"
          (click)="cloud.set('azure')"
        >
          Azure terms
        </button>
      </div>

      @for (entry of filtered(); track entry.id) {
        <article class="term" [class.azure]="entry.cloud === 'azure'">
          <div class="head">
            <h2>{{ entry.term }}</h2>
            @if (entry.equivalent) {
              <span class="equivalent">≈ {{ entry.equivalent }}</span>
            }
          </div>
          <p>{{ entry.definition }}</p>
        </article>
      } @empty {
        <p class="a2a-muted empty">No terms match that search.</p>
      }
    </ion-content>
  `,
  styles: `
    .filters {
      display: flex;
      gap: 0.35rem;
      margin-bottom: 0.9rem;
    }

    .filter {
      font: inherit;
      font-size: 0.78rem;
      font-weight: 600;
      padding: 0.35rem 0.7rem;
      border-radius: 999px;
      border: 1px solid var(--ion-color-step-200, rgba(127, 127, 127, 0.25));
      background: transparent;
      color: var(--ion-color-step-600, #6b7280);
      cursor: pointer;
    }

    .filter.on {
      background: var(--ion-color-step-800, #333);
      border-color: var(--ion-color-step-800, #333);
      color: var(--ion-color-step-50, #fff);
    }

    .filter.aws.on {
      background: var(--a2a-aws);
      border-color: var(--a2a-aws);
      color: #fff;
    }

    .filter.azure.on {
      background: var(--a2a-azure);
      border-color: var(--a2a-azure);
      color: #fff;
    }

    .term {
      padding: 0.7rem 0 0.75rem 0.8rem;
      border-left: 3px solid var(--a2a-aws);
      margin-bottom: 0.6rem;
    }

    .term.azure {
      border-left-color: var(--a2a-azure);
    }

    .head {
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: 0.25rem;
    }

    h2 {
      margin: 0;
      font-size: 0.97rem;
      font-weight: 700;
      letter-spacing: -0.01em;
    }

    .equivalent {
      font-size: 0.78rem;
      color: var(--ion-color-step-550, #6b7280);
    }

    .term p {
      margin: 0;
      font-size: 0.87rem;
      line-height: 1.55;
      color: var(--ion-color-step-650, #4b5563);
    }

    .empty {
      padding: 2rem 0;
      text-align: center;
    }
  `,
})
export class GlossaryPage {
  private readonly content = inject(ContentRepository);
  private readonly direction = inject(DirectionService);

  private readonly terms = toSignal(this.content.getGlossary(), { initialValue: [] });

  /** Bound from `?q=`; see the CLI page for why the template uses `[attr.value]`. */
  readonly q = input('');

  // See the CLI page: withComponentInputBinding() sets this to `undefined`
  // when there is no `q` param at all — the normal case for this page, which
  // is reached from Toolkit/Home with no query param. Without the fallback,
  // `query()` is `undefined`, `.trim()` throws in `filtered`, and the crash
  // during route activation makes the router fall back to the wildcard route.
  protected readonly query = linkedSignal(() => this.q() ?? '');

  /**
   * Defaults to the vocabulary of the cloud being moved *to* — that is the one
   * the reader needs explained — and follows the direction switch while still
   * allowing a manual override.
   */
  protected readonly cloud = linkedSignal<Cloud | null>(() => this.direction.target());


  protected readonly filtered = computed(() => {
    const needle = this.query().trim().toLowerCase();
    const cloud = this.cloud();

    return this.terms().filter((entry) => {
      if (cloud && entry.cloud !== cloud) return false;
      if (!needle) return true;

      return (
        entry.term.toLowerCase().includes(needle) ||
        entry.definition.toLowerCase().includes(needle) ||
        (entry.equivalent ?? '').toLowerCase().includes(needle)
      );
    });
  });
}
