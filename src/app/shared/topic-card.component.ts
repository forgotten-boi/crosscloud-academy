import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonIcon } from '@ionic/angular/standalone';

import { TopicSummary } from '../core/models/content.models';
import { ProgressService } from '../core/services/progress.service';

@Component({
  selector: 'app-topic-card',
  imports: [RouterLink, IonIcon],
  template: `
    @let t = topic();

    <a class="card" [routerLink]="['/topic', t.id]">
      <div class="head">
        <h3>{{ t.title }}</h3>
        @if (progress.isTopicRead(t.id)) {
          <ion-icon name="checkmark-circle" class="read" aria-label="Read" />
        }
      </div>
      <p class="subtitle">{{ t.subtitle }}</p>
      <div class="meta">
        <span class="a2a-tag" [class]="'level-' + t.difficulty">{{ t.difficulty }}</span>
        <span class="minutes">
          <ion-icon name="time-outline" />
          {{ t.readingMinutes }} min
        </span>
      </div>
    </a>
  `,
  styles: `
    :host {
      display: block;
    }

    .card {
      display: block;
      padding: 0.85rem 1rem 0.75rem;
      border-radius: var(--a2a-radius);
      background: var(--ion-card-background, var(--ion-color-step-50, #fff));
      border: 1px solid var(--ion-color-step-150, rgba(127, 127, 127, 0.18));
      text-decoration: none;
      color: var(--ion-text-color);
    }

    .head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 0.5rem;
    }

    h3 {
      margin: 0 0 0.25rem;
      font-size: 0.98rem;
      font-weight: 650;
      line-height: 1.35;
      letter-spacing: -0.01em;
    }

    .read {
      flex: 0 0 auto;
      font-size: 1.1rem;
      color: var(--ion-color-success);
      margin-top: 0.1rem;
    }

    .subtitle {
      margin: 0 0 0.6rem;
      font-size: 0.85rem;
      line-height: 1.5;
      color: var(--ion-color-step-650, #4b5563);
    }

    .meta {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .minutes {
      display: inline-flex;
      align-items: center;
      gap: 0.2rem;
      font-size: 0.75rem;
      color: var(--ion-color-step-550, #6b7280);
    }

    .level-beginner {
      background: rgba(var(--ion-color-success-rgb), 0.14);
      color: var(--ion-color-success);
    }

    .level-intermediate {
      background: rgba(var(--ion-color-primary-rgb), 0.13);
      color: var(--ion-color-primary);
    }

    .level-advanced {
      background: rgba(var(--ion-color-danger-rgb), 0.13);
      color: var(--ion-color-danger);
    }
  `,
})
export class TopicCardComponent {
  readonly topic = input.required<TopicSummary>();

  protected readonly progress = inject(ProgressService);
}
