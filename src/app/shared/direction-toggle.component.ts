import { Component, inject, input } from '@angular/core';

import { DirectionService } from '../core/services/direction.service';

/**
 * Switches the whole guide between the two journeys. Deliberately shows both
 * options at once rather than a single flip button, so it is obvious the
 * other direction exists.
 */
@Component({
  selector: 'app-direction-toggle',
  template: `
    <div class="toggle" role="group" aria-label="Migration direction">
      <button
        type="button"
        class="option azure-first"
        [class.on]="direction.direction() === 'azure-to-aws'"
        [attr.aria-pressed]="direction.direction() === 'azure-to-aws'"
        (click)="direction.set('azure-to-aws')"
      >
        Azure <span class="arrow">→</span> AWS
      </button>
      <button
        type="button"
        class="option aws-first"
        [class.on]="direction.direction() === 'aws-to-azure'"
        [attr.aria-pressed]="direction.direction() === 'aws-to-azure'"
        (click)="direction.set('aws-to-azure')"
      >
        AWS <span class="arrow">→</span> Azure
      </button>
    </div>
    @if (hint()) {
      <p class="hint">Everything below is written for the direction you pick.</p>
    }
  `,
  styles: `
    :host {
      display: block;
    }

    .toggle {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.3rem;
      padding: 0.25rem;
      border-radius: 999px;
      background: var(--ion-color-step-100, rgba(127, 127, 127, 0.12));
    }

    .option {
      font: inherit;
      font-size: 0.82rem;
      font-weight: 650;
      padding: 0.45rem 0.5rem;
      border: none;
      border-radius: 999px;
      background: transparent;
      color: var(--ion-color-step-600, #6b7280);
      cursor: pointer;
      white-space: nowrap;
    }

    .arrow {
      opacity: 0.6;
      margin: 0 0.1rem;
    }

    .option.azure-first.on {
      background: var(--a2a-azure);
      color: #fff;
    }

    .option.aws-first.on {
      background: var(--a2a-aws);
      color: #fff;
    }

    .hint {
      margin: 0.45rem 0 0;
      font-size: 0.76rem;
      color: var(--ion-color-step-550, #6b7280);
    }
  `,
})
export class DirectionToggleComponent {
  readonly hint = input(false);

  protected readonly direction = inject(DirectionService);
}
