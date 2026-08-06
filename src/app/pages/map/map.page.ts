import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  IonContent,
  IonHeader,
  IonSearchbar,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { ContentRepository } from '../../core/data/content.repository';
import { Equivalence } from '../../core/models/content.models';
import { DirectionService } from '../../core/services/direction.service';
import { DirectionToggleComponent } from '../../shared/direction-toggle.component';
import { EQUIVALENCE_LABEL, EQUIVALENCE_ORDER } from '../../shared/equivalence';
import { MappingCardComponent } from '../../shared/mapping-card.component';
import { sourceName } from '../../shared/orient';

/**
 * The full service catalogue with filtering. Filtering happens client-side
 * over the already-loaded list rather than through `search()`, because the
 * question here is "narrow this table", not "find something".
 */
@Component({
  selector: 'app-map',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonSearchbar,
    MappingCardComponent,
    DirectionToggleComponent,
  ],
  template: `
    <ion-header [translucent]="true">
      <ion-toolbar>
        <ion-title>Service map</ion-title>
      </ion-toolbar>
      <ion-toolbar>
        <ion-searchbar
          placeholder="Filter by service or keyword"
          [debounce]="120"
          (ionInput)="query.set($any($event.target).value ?? '')"
        />
      </ion-toolbar>
    </ion-header>

    <ion-content [fullscreen]="true" class="ion-padding">
      <app-direction-toggle />

      <div class="filters a2a-scroll-x">
        <button
          type="button"
          class="filter"
          [class.on]="!domainFilter()"
          (click)="domainFilter.set(null)"
        >
          All areas
        </button>
        @for (domain of domains(); track domain.id) {
          <button
            type="button"
            class="filter"
            [class.on]="domainFilter() === domain.id"
            (click)="domainFilter.set(domain.id)"
          >
            {{ domain.title }}
          </button>
        }
      </div>

      <div class="filters a2a-scroll-x">
        <button
          type="button"
          class="filter"
          [class.on]="!equivalenceFilter()"
          (click)="equivalenceFilter.set(null)"
        >
          Any match
        </button>
        @for (level of levels; track level) {
          <button
            type="button"
            class="filter"
            [class]="'eq-' + level"
            [class.on]="equivalenceFilter() === level"
            (click)="equivalenceFilter.set(level)"
          >
            {{ labelFor(level) }}
          </button>
        }
      </div>

      <p class="a2a-muted count">
        {{ filtered().length }} of {{ mappings().length }} mappings
      </p>

      <div class="list">
        @for (mapping of filtered(); track mapping.id) {
          <app-mapping-card [mapping]="mapping" />
        } @empty {
          <p class="a2a-muted empty">
            Nothing matches those filters. Try clearing the equivalence filter.
          </p>
        }
      </div>
    </ion-content>
  `,
  styles: `
    .filters {
      display: flex;
      gap: 0.35rem;
      padding-bottom: 0.5rem;
      white-space: nowrap;
    }

    .filter {
      flex: 0 0 auto;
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
      background: var(--ion-color-primary);
      border-color: var(--ion-color-primary);
      color: var(--ion-color-primary-contrast);
    }

    .filter.eq-direct.on { background: var(--a2a-direct); border-color: var(--a2a-direct); color: #fff; }
    .filter.eq-close.on { background: var(--a2a-close); border-color: var(--a2a-close); color: #fff; }
    .filter.eq-partial.on { background: var(--a2a-partial); border-color: var(--a2a-partial); color: #fff; }
    .filter.eq-none.on { background: var(--a2a-none); border-color: var(--a2a-none); color: #fff; }

    .count {
      margin: 0.4rem 0 0.7rem;
    }

    .list {
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
    }

    .empty {
      padding: 2rem 0;
      text-align: center;
    }
  `,
})
export class MapPage {
  private readonly content = inject(ContentRepository);
  private readonly direction = inject(DirectionService);

  protected readonly levels = EQUIVALENCE_ORDER;

  protected readonly domains = toSignal(this.content.getDomains(), { initialValue: [] });
  protected readonly mappings = toSignal(this.content.getServiceMappings(), { initialValue: [] });

  protected readonly query = signal('');
  protected readonly domainFilter = signal<string | null>(null);
  protected readonly equivalenceFilter = signal<Equivalence | null>(null);

  protected readonly filtered = computed(() => {
    const needle = this.query().trim().toLowerCase();
    const domain = this.domainFilter();
    const equivalence = this.equivalenceFilter();
    const direction = this.direction.direction();

    const matches = this.mappings().filter((mapping) => {
      if (domain && mapping.domainId !== domain) return false;
      if (equivalence && mapping.equivalence !== equivalence) return false;
      if (!needle) return true;

      return (
        mapping.azure.name.toLowerCase().includes(needle) ||
        mapping.aws.name.toLowerCase().includes(needle) ||
        mapping.summary.toLowerCase().includes(needle) ||
        // Also the reverse framing, or a word that only appears there would be
        // findable through global search and not through this filter.
        (mapping.reverse?.summary ?? '').toLowerCase().includes(needle) ||
        mapping.tags.some((tag) => tag.includes(needle))
      );
    });

    // Alphabetical by the name the reader already knows — the service they are
    // migrating away from — so scanning the list works the same both ways.
    return matches.sort((a, b) =>
      sourceName(a, direction).localeCompare(sourceName(b, direction)),
    );
  });

  protected labelFor(level: Equivalence): string {
    return EQUIVALENCE_LABEL[level];
  }
}
