import { Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { combineLatest, switchMap } from 'rxjs';
import { toObservable } from '@angular/core/rxjs-interop';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { ContentRepository } from '../../core/data/content.repository';
import { Domain } from '../../core/models/content.models';
import { DirectionService } from '../../core/services/direction.service';
import { LOADING, Loadable, loadable } from '../../shared/loadable';
import { MappingCardComponent } from '../../shared/mapping-card.component';
import { NotFoundComponent } from '../../shared/not-found.component';
import { TopicCardComponent } from '../../shared/topic-card.component';

/** One area of the platform: its deep dives and its service mappings. */
@Component({
  selector: 'app-domain',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonBackButton,
    IonIcon,
    TopicCardComponent,
    MappingCardComponent,
    NotFoundComponent,
  ],
  template: `
    <ion-header [translucent]="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/domains" />
        </ion-buttons>
        <ion-title>{{ domain()?.title ?? 'Area' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content [fullscreen]="true" class="ion-padding">
      @if (domain(); as d) {
        <div class="head">
          <div class="icon" [style.color]="'var(--ion-color-' + d.color + ')'">
            <ion-icon [name]="d.icon" />
          </div>
          <div>
            <h1>{{ d.title }}</h1>
            <p class="tagline">{{ d.tagline }}</p>
          </div>
        </div>

        <p class="a2a-prose summary">{{ d.summary }}</p>

        <h2 class="a2a-section-heading section">
          Deep dives
          <span class="count">{{ directionService.title() }}</span>
        </h2>
        @if (topics().length) {
          <div class="list">
            @for (topic of topics(); track topic.id) {
              <app-topic-card [topic]="topic" />
            }
          </div>
        } @else {
          <p class="a2a-muted">
            No deep dive for this area in the {{ directionService.title() }} direction yet.
            The service mappings below describe the pairing either way.
          </p>
        }

        @if (mappings().length) {
          <h2 class="a2a-section-heading section">
            Service mappings
            <span class="count">{{ mappings().length }}</span>
          </h2>
          <div class="list">
            @for (mapping of mappings(); track mapping.id) {
              <app-mapping-card [mapping]="mapping" />
            }
          </div>
        }
      } @else if (missing()) {
        <app-not-found what="area" />
      } @else {
        <p class="a2a-muted">Loading…</p>
      }
    </ion-content>
  `,
  styles: `
    .head {
      display: flex;
      align-items: center;
      gap: 0.85rem;
      margin-bottom: 0.85rem;
    }

    .icon {
      flex: 0 0 auto;
      display: grid;
      place-items: center;
      width: 3rem;
      height: 3rem;
      border-radius: 14px;
      background: var(--ion-color-step-50, rgba(127, 127, 127, 0.08));
    }

    .icon ion-icon {
      font-size: 1.6rem;
    }

    h1 {
      margin: 0 0 0.15rem;
      font-size: 1.35rem;
      font-weight: 700;
      letter-spacing: -0.02em;
    }

    .tagline {
      margin: 0;
      font-size: 0.85rem;
      color: var(--ion-color-step-600, #6b7280);
    }

    .summary {
      margin-bottom: 0.5rem;
    }

    .section {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-top: 1.6rem;
    }

    .count {
      font-size: 0.72rem;
      font-weight: 700;
      padding: 0.1rem 0.4rem;
      border-radius: 999px;
      background: var(--ion-color-step-100, rgba(127, 127, 127, 0.14));
      color: var(--ion-color-step-600, #6b7280);
    }

    .list {
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
    }
  `,
})
export class DomainPage {
  /** Bound from the route by `withComponentInputBinding()`. */
  readonly domainId = input.required<string>();

  private readonly content = inject(ContentRepository);
  private readonly domainId$ = toObservable(this.domainId);

  private readonly state = toSignal(
    this.domainId$.pipe(switchMap((id) => loadable(this.content.getDomain(id)))),
    { initialValue: LOADING as Loadable<Domain> },
  );

  protected readonly domain = computed(() => {
    const state = this.state();
    return state.state === 'loaded' ? state.value : undefined;
  });

  protected readonly missing = computed(() => this.state().state === 'missing');

  protected readonly directionService = inject(DirectionService);

  protected readonly topics = toSignal(
    combineLatest([this.domainId$, toObservable(this.directionService.direction)]).pipe(
      switchMap(([id, direction]) => this.content.getTopics(id, direction)),
    ),
    { initialValue: [] },
  );

  protected readonly mappings = toSignal(
    this.domainId$.pipe(switchMap((id) => this.content.getServiceMappings(id))),
    { initialValue: [] },
  );

  protected readonly hasContent = computed(
    () => this.topics().length > 0 || this.mappings().length > 0,
  );
}
