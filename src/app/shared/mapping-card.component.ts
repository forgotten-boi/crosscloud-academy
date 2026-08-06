import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonIcon } from '@ionic/angular/standalone';

import { ServiceMapping } from '../core/models/content.models';
import { DirectionService } from '../core/services/direction.service';
import { EQUIVALENCE_LABEL } from './equivalence';
import { orient } from './orient';

/** The pairing as it appears in every list, oriented to the chosen journey. */
@Component({
  selector: 'app-mapping-card',
  imports: [RouterLink, IonIcon],
  template: `
    @let m = view();

    <a class="card" [routerLink]="['/mapping', m.id]">
      <div class="pair">
        <span class="side" [class]="m.fromCloud">{{ m.from.name }}</span>
        <ion-icon name="arrow-forward-outline" class="arrow" />
        <span class="side" [class]="m.toCloud">{{ m.to.name }}</span>
      </div>
      <p class="summary">{{ m.summary }}</p>
      <span class="badge" [class]="'eq-' + m.equivalence">{{ label() }}</span>
    </a>
  `,
  styles: `
    :host {
      display: block;
    }

    .card {
      display: block;
      position: relative;
      padding: 0.85rem 1rem 0.9rem;
      border-radius: var(--a2a-radius);
      background: var(--ion-card-background, var(--ion-color-step-50, #fff));
      border: 1px solid var(--ion-color-step-150, rgba(127, 127, 127, 0.18));
      text-decoration: none;
      color: var(--ion-text-color);
    }

    .pair {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.4rem;
      margin-bottom: 0.4rem;
      padding-right: 4.5rem;
    }

    .side {
      font-weight: 650;
      font-size: 0.95rem;
      line-height: 1.3;
    }

    .side.azure { color: var(--a2a-azure); }
    .side.aws { color: var(--a2a-aws); }

    .arrow {
      font-size: 0.9rem;
      opacity: 0.45;
      flex: 0 0 auto;
    }

    .summary {
      margin: 0;
      font-size: 0.85rem;
      line-height: 1.5;
      color: var(--ion-color-step-650, #4b5563);
    }

    .badge {
      position: absolute;
      top: 0.8rem;
      right: 0.9rem;
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      padding: 0.15rem 0.45rem;
      border-radius: 5px;
      color: #fff;
      white-space: nowrap;
    }

    .eq-direct { background: var(--a2a-direct); }
    .eq-close { background: var(--a2a-close); }
    .eq-partial { background: var(--a2a-partial); }
    .eq-none { background: var(--a2a-none); }
  `,
})
export class MappingCardComponent {
  readonly mapping = input.required<ServiceMapping>();

  private readonly direction = inject(DirectionService);

  protected readonly view = computed(() => orient(this.mapping(), this.direction.direction()));

  protected readonly label = computed(() => EQUIVALENCE_LABEL[this.mapping().equivalence]);
}
