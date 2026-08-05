import { Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { ContentRepository } from '../../core/data/content.repository';
import { ServiceMapping } from '../../core/models/content.models';
import { ProgressService } from '../../core/services/progress.service';
import { EQUIVALENCE_HINT, EQUIVALENCE_LABEL } from '../../shared/equivalence';
import { LOADING, Loadable, loadable } from '../../shared/loadable';
import { NotFoundComponent } from '../../shared/not-found.component';
import { RichTextPipe } from '../../shared/rich-text.pipe';

/** One Azure → AWS pairing in full: what changes, and what catches people out. */
@Component({
  selector: 'app-mapping',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonBackButton,
    IonButton,
    IonIcon,
    RouterLink,
    RichTextPipe,
    NotFoundComponent,
  ],
  template: `
    <ion-header [translucent]="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/map" />
        </ion-buttons>
        <ion-title>Service mapping</ion-title>
        <ion-buttons slot="end">
          @if (mapping(); as m) {
            <ion-button (click)="toggleBookmark(m)" [attr.aria-label]="'Save mapping'">
              <ion-icon
                slot="icon-only"
                [name]="progress.isBookmarked('mapping', m.id) ? 'bookmark' : 'bookmark-outline'"
              />
            </ion-button>
          }
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content [fullscreen]="true" class="ion-padding">
      @if (mapping(); as m) {
        <div class="pair">
          <div class="side azure">
            <span class="cloud">Azure</span>
            <h2>{{ m.azure.name }}</h2>
            <p>{{ m.azure.blurb }}</p>
          </div>
          <div class="side aws">
            <span class="cloud">AWS</span>
            <h2>{{ m.aws.name }}</h2>
            <p>{{ m.aws.blurb }}</p>
          </div>
        </div>

        <div class="equivalence" [class]="'eq-' + m.equivalence">
          <strong>{{ label(m) }}</strong>
          <span>{{ hint(m) }}</span>
        </div>

        <p class="a2a-prose lede">{{ m.summary }}</p>

        @if (m.keyDifferences.length) {
          <h2 class="a2a-section-heading section">What changes</h2>
          <ul class="points">
            @for (point of m.keyDifferences; track $index) {
              <li [innerHTML]="point | richText"></li>
            }
          </ul>
        }

        @if (m.gotchas.length) {
          <h2 class="a2a-section-heading section">Gotchas</h2>
          <ul class="points gotchas">
            @for (point of m.gotchas; track $index) {
              <li [innerHTML]="point | richText"></li>
            }
          </ul>
        }

        @if (m.topicId) {
          <a class="deep-dive" [routerLink]="['/topic', m.topicId]">
            <ion-icon name="document-text-outline" />
            <span>
              <strong>Read the deep dive</strong>
              The full treatment, with code
            </span>
            <ion-icon name="chevron-forward-outline" class="chevron" />
          </a>
        }

        @if (m.docs?.length) {
          <h2 class="a2a-section-heading section">Documentation</h2>
          <ul class="links">
            @for (doc of m.docs; track doc.url) {
              <li>
                <a [href]="doc.url" target="_blank" rel="noopener noreferrer">
                  {{ doc.label }}
                  <ion-icon name="open-outline" />
                </a>
              </li>
            }
          </ul>
        }

        <div class="tags">
          @for (tag of m.tags; track tag) {
            <span class="a2a-tag">{{ tag }}</span>
          }
        </div>
      } @else if (missing()) {
        <app-not-found what="mapping" />
      } @else {
        <p class="a2a-muted">Loading…</p>
      }
    </ion-content>
  `,
  styles: `
    .pair {
      display: grid;
      grid-template-columns: 1fr;
      gap: 0.6rem;
    }

    @media (min-width: 620px) {
      .pair {
        grid-template-columns: 1fr 1fr;
      }
    }

    .side {
      border-radius: var(--a2a-radius);
      padding: 0.85rem 1rem;
      border: 1px solid;
    }

    .side.azure {
      background: var(--a2a-azure-soft);
      border-color: var(--a2a-azure-border);
    }

    .side.aws {
      background: var(--a2a-aws-soft);
      border-color: var(--a2a-aws-border);
    }

    .cloud {
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.09em;
      text-transform: uppercase;
    }

    .side.azure .cloud { color: var(--a2a-azure); }
    .side.aws .cloud { color: var(--a2a-aws); }

    .side h2 {
      margin: 0.2rem 0 0.3rem;
      font-size: 1.05rem;
      font-weight: 700;
      letter-spacing: -0.01em;
    }

    .side p {
      margin: 0;
      font-size: 0.85rem;
      line-height: 1.5;
      color: var(--ion-color-step-650, #4b5563);
    }

    .equivalence {
      display: flex;
      flex-direction: column;
      gap: 0.1rem;
      margin: 0.8rem 0;
      padding: 0.6rem 0.85rem;
      border-radius: 10px;
      border-left: 4px solid;
    }

    .equivalence strong {
      font-size: 0.85rem;
      font-weight: 700;
      letter-spacing: 0.02em;
      text-transform: uppercase;
    }

    .equivalence span {
      font-size: 0.85rem;
      color: var(--ion-color-step-650, #4b5563);
    }

    .eq-direct { border-color: var(--a2a-direct); background: rgba(18, 128, 92, 0.08); }
    .eq-direct strong { color: var(--a2a-direct); }
    .eq-close { border-color: var(--a2a-close); background: rgba(11, 107, 203, 0.08); }
    .eq-close strong { color: var(--a2a-close); }
    .eq-partial { border-color: var(--a2a-partial); background: rgba(176, 96, 0, 0.09); }
    .eq-partial strong { color: var(--a2a-partial); }
    .eq-none { border-color: var(--a2a-none); background: rgba(192, 38, 38, 0.08); }
    .eq-none strong { color: var(--a2a-none); }

    .lede {
      font-size: 1rem;
    }

    .section {
      margin-top: 1.4rem;
    }

    .points {
      margin: 0;
      padding-left: 1.15rem;
      font-size: 0.92rem;
      line-height: 1.6;
    }

    .points li {
      margin-bottom: 0.5rem;
    }

    .gotchas li::marker {
      color: var(--ion-color-warning);
    }

    .deep-dive {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin-top: 1.4rem;
      padding: 0.8rem 1rem;
      border-radius: var(--a2a-radius);
      border: 1px solid var(--ion-color-primary);
      background: rgba(var(--ion-color-primary-rgb), 0.06);
      text-decoration: none;
      color: var(--ion-text-color);
    }

    .deep-dive > ion-icon:first-child {
      font-size: 1.35rem;
      color: var(--ion-color-primary);
    }

    .deep-dive span {
      flex: 1 1 auto;
      display: flex;
      flex-direction: column;
      font-size: 0.8rem;
      color: var(--ion-color-step-600, #6b7280);
    }

    .deep-dive strong {
      font-size: 0.93rem;
      font-weight: 650;
      color: var(--ion-text-color);
    }

    .chevron {
      opacity: 0.4;
    }

    .links {
      list-style: none;
      margin: 0;
      padding: 0;
    }

    .links a {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.4rem 0;
      font-size: 0.9rem;
      color: var(--ion-color-primary);
      text-decoration: none;
    }

    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
      margin-top: 1.6rem;
    }
  `,
})
export class MappingPage {
  readonly mappingId = input.required<string>();

  private readonly content = inject(ContentRepository);
  protected readonly progress = inject(ProgressService);

  private readonly state = toSignal(
    toObservable(this.mappingId).pipe(
      switchMap((id) => loadable(this.content.getServiceMapping(id))),
    ),
    { initialValue: LOADING as Loadable<ServiceMapping> },
  );

  protected readonly mapping = computed(() => {
    const state = this.state();
    return state.state === 'loaded' ? state.value : undefined;
  });

  protected readonly missing = computed(() => this.state().state === 'missing');

  protected label(mapping: ServiceMapping): string {
    return EQUIVALENCE_LABEL[mapping.equivalence];
  }

  protected hint(mapping: ServiceMapping): string {
    return EQUIVALENCE_HINT[mapping.equivalence];
  }

  protected toggleBookmark(mapping: ServiceMapping): void {
    this.progress.toggleBookmark({
      type: 'mapping',
      id: mapping.id,
      title: `${mapping.azure.name} → ${mapping.aws.name}`,
      subtitle: mapping.summary,
    });
  }
}
