import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { combineLatest, debounceTime, switchMap } from 'rxjs';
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
import { SearchResult, SearchResultType } from '../../core/models/content.models';
import { DirectionService } from '../../core/services/direction.service';

const TYPE_LABEL: Record<SearchResultType, string> = {
  topic: 'Deep dive',
  mapping: 'Mapping',
  cli: 'Command',
  glossary: 'Term',
  playbook: 'Playbook',
};

/**
 * Search goes through `ContentRepository.search()`, not through a UI-side
 * filter, so moving the corpus to a server means this page keeps working with
 * no change at all.
 */
@Component({
  selector: 'app-search',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonBackButton,
    IonSearchbar,
  ],
  template: `
    <ion-header [translucent]="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/home" />
        </ion-buttons>
        <ion-title>Search</ion-title>
      </ion-toolbar>
      <ion-toolbar>
        <ion-searchbar
          placeholder="Services, concepts, commands, terms"
          [debounce]="0"
          [value]="query()"
          (ionInput)="query.set($any($event.target).value ?? '')"
        />
      </ion-toolbar>
    </ion-header>

    <ion-content [fullscreen]="true" class="ion-padding">
      @if (query().trim().length < 2) {
        <p class="a2a-muted hint">
          Search across every deep dive, service mapping, CLI translation, glossary term
          and playbook at once.
        </p>
        <div class="suggestions">
          @for (suggestion of suggestions; track suggestion) {
            <button type="button" class="chip" (click)="query.set(suggestion)">
              {{ suggestion }}
            </button>
          }
        </div>
      } @else {
        <div class="filters a2a-scroll-x">
          <button type="button" class="filter" [class.on]="!type()" (click)="type.set(null)">
            Everything
          </button>
          @for (t of types; track t) {
            <button
              type="button"
              class="filter"
              [class.on]="type() === t"
              (click)="type.set(t)"
            >
              {{ labelFor(t) }}
            </button>
          }
        </div>

        <p class="a2a-muted count">{{ visible().length }} results</p>

        @for (result of visible(); track result.type + result.id) {
          <button type="button" class="result" (click)="open(result)">
            <div class="head">
              <span class="kind" [class]="'kind-' + result.type">{{ labelFor(result.type) }}</span>
              <h2>{{ result.title }}</h2>
            </div>
            @if (result.subtitle) {
              <p class="subtitle">{{ result.subtitle }}</p>
            }
            <p class="snippet">{{ result.snippet }}</p>
          </button>
        } @empty {
          <p class="a2a-muted empty">
            Nothing found for “{{ query() }}”. Try a service name, an acronym, or a
            command fragment.
          </p>
        }
      }
    </ion-content>
  `,
  styles: `
    .hint {
      line-height: 1.55;
      margin: 0.5rem 0 1rem;
    }

    .suggestions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
    }

    .chip,
    .filter {
      font: inherit;
      font-size: 0.79rem;
      font-weight: 600;
      padding: 0.4rem 0.75rem;
      border-radius: 999px;
      border: 1px solid var(--ion-color-step-200, rgba(127, 127, 127, 0.25));
      background: transparent;
      color: var(--ion-color-step-650, #4b5563);
      cursor: pointer;
    }

    .filters {
      display: flex;
      gap: 0.35rem;
      padding-bottom: 0.5rem;
      white-space: nowrap;
    }

    .filter {
      flex: 0 0 auto;
    }

    .filter.on {
      background: var(--ion-color-primary);
      border-color: var(--ion-color-primary);
      color: var(--ion-color-primary-contrast);
    }

    .count {
      margin: 0.3rem 0 0.7rem;
    }

    .result {
      display: block;
      width: 100%;
      text-align: left;
      font: inherit;
      background: transparent;
      border: none;
      border-bottom: 1px solid var(--ion-color-step-150, rgba(127, 127, 127, 0.16));
      padding: 0.75rem 0;
      cursor: pointer;
      color: var(--ion-text-color);
    }

    .head {
      display: flex;
      align-items: baseline;
      gap: 0.5rem;
      margin-bottom: 0.2rem;
    }

    .kind {
      flex: 0 0 auto;
      font-size: 0.64rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      padding: 0.12rem 0.4rem;
      border-radius: 4px;
      background: var(--ion-color-step-100, rgba(127, 127, 127, 0.14));
      color: var(--ion-color-step-600, #6b7280);
    }

    .kind-topic { background: rgba(var(--ion-color-primary-rgb), 0.14); color: var(--ion-color-primary); }
    .kind-mapping { background: rgba(var(--ion-color-warning-rgb), 0.16); color: var(--ion-color-warning); }
    .kind-playbook { background: rgba(var(--ion-color-success-rgb), 0.16); color: var(--ion-color-success); }

    h2 {
      margin: 0;
      font-size: 0.95rem;
      font-weight: 650;
      line-height: 1.35;
    }

    .subtitle {
      margin: 0 0 0.25rem;
      font-size: 0.82rem;
      line-height: 1.45;
      color: var(--ion-color-step-600, #6b7280);
    }

    .snippet {
      margin: 0;
      font-size: 0.81rem;
      line-height: 1.5;
      color: var(--ion-color-step-550, #6b7280);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .empty {
      padding: 2rem 0;
      text-align: center;
      line-height: 1.6;
    }
  `,
})
export class SearchPage {
  private readonly content = inject(ContentRepository);
  private readonly router = inject(Router);
  private readonly direction = inject(DirectionService);

  protected readonly types: SearchResultType[] = [
    'topic',
    'mapping',
    'cli',
    'glossary',
    'playbook',
  ];

  protected readonly suggestions = [
    'managed identity',
    'cosmos',
    'key vault',
    'app service',
    'nat gateway',
    'service bus',
    'bicep',
    'application insights',
  ];

  protected readonly query = signal('');
  protected readonly type = signal<SearchResultType | null>(null);

  private readonly results = toSignal(
    combineLatest([toObservable(this.query), toObservable(this.direction.direction)]).pipe(
      debounceTime(140),
      // Topics written for the other journey are excluded; mappings, commands
      // and glossary terms are direction-neutral and always match.
      switchMap(([query, direction]) => this.content.search(query, { direction, limit: 60 })),
    ),
    { initialValue: [] as SearchResult[] },
  );

  /** Type filtering happens here so switching a tab does not re-run the query. */
  protected readonly visible = computed(() => {
    const type = this.type();
    return type ? this.results().filter((result) => result.type === type) : this.results();
  });

  protected labelFor(type: SearchResultType): string {
    return TYPE_LABEL[type];
  }

  protected open(result: SearchResult): void {
    void this.router.navigate(result.route, { queryParams: result.queryParams });
  }
}
