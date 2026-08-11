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
import { ProgressService } from '../../core/services/progress.service';
import { ThemePickerComponent } from '../../shared/theme-toggle.component';

/** Practical references: playbooks to work through, and the two lookup tables. */
@Component({
  selector: 'app-toolkit',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonIcon,
    RouterLink,
    ThemePickerComponent,
  ],
  template: `
    <ion-header [translucent]="true">
      <ion-toolbar>
        <ion-title>Toolkit</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content [fullscreen]="true" class="ion-padding">
      <h2 class="a2a-section-heading">Appearance</h2>
      <app-theme-picker />

      <h2 class="a2a-section-heading section">Playbooks</h2>
      <p class="a2a-muted intro">
        Checklists that keep their state. Tick items off as you go — progress is stored
        on this device.
      </p>

      <div class="list">
        @for (playbook of playbooks(); track playbook.id) {
          <a class="card a2a-surface" [routerLink]="['/playbook', playbook.id]">
            <div class="card-head">
              <h3>{{ playbook.title }}</h3>
              @if (checkedIn(playbook.id) > 0) {
                <span class="progress">
                  {{ checkedIn(playbook.id) }}/{{ taskCount(playbook) }}
                </span>
              }
            </div>
            <p>{{ playbook.summary }}</p>
            <span class="audience">
              <ion-icon name="compass-outline" />
              {{ playbook.audience }}
            </span>
          </a>
        } @empty {
          <p class="a2a-muted">Loading…</p>
        }
      </div>

      <h2 class="a2a-section-heading section">Reference</h2>
      <div class="list">
        <a class="quick a2a-surface" routerLink="/cli">
          <ion-icon name="terminal-outline" />
          <span>
            <strong>CLI cheat sheet</strong>
            Every az command paired with its aws equivalent
          </span>
          <ion-icon name="chevron-forward-outline" class="chevron" />
        </a>
        <a class="quick a2a-surface" routerLink="/glossary">
          <ion-icon name="book-outline" />
          <span>
            <strong>Glossary</strong>
            AWS vocabulary, with the Azure term it replaces
          </span>
          <ion-icon name="chevron-forward-outline" class="chevron" />
        </a>
        <a class="quick a2a-surface" routerLink="/search">
          <ion-icon name="search-outline" />
          <span>
            <strong>Search everything</strong>
            Topics, mappings, commands and terms at once
          </span>
          <ion-icon name="chevron-forward-outline" class="chevron" />
        </a>
      </div>
    </ion-content>
  `,
  styles: `
    .intro {
      margin: 0 0 0.9rem;
      line-height: 1.55;
    }

    .section {
      margin-top: 1.8rem;
    }

    .list {
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
    }

    .card {
      padding: 0.85rem 1rem;
      text-decoration: none;
      color: var(--ion-text-color);
    }

    .card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
    }

    .card h3 {
      margin: 0 0 0.3rem;
      font-size: 0.99rem;
      font-weight: 650;
      letter-spacing: -0.01em;
    }

    .progress {
      flex: 0 0 auto;
      font-size: 0.72rem;
      font-weight: 700;
      padding: 0.12rem 0.45rem;
      border-radius: 999px;
      background: rgba(var(--ion-color-success-rgb), 0.15);
      color: var(--ion-color-success);
    }

    .card p {
      margin: 0 0 0.5rem;
      font-size: 0.85rem;
      line-height: 1.5;
      color: var(--ion-color-step-650, #4b5563);
    }

    .audience {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      font-size: 0.76rem;
      color: var(--ion-color-step-550, #6b7280);
    }

    .quick {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.8rem 1rem;
      text-decoration: none;
      color: var(--ion-text-color);
    }

    .quick > ion-icon:first-child {
      font-size: 1.4rem;
      color: var(--ion-color-primary);
      flex: 0 0 auto;
    }

    .quick span {
      flex: 1 1 auto;
      display: flex;
      flex-direction: column;
      font-size: 0.8rem;
      color: var(--ion-color-step-600, #6b7280);
    }

    .quick strong {
      font-size: 0.94rem;
      font-weight: 650;
      color: var(--ion-text-color);
    }

    .chevron {
      opacity: 0.35;
    }
  `,
})
export class ToolkitPage {
  private readonly content = inject(ContentRepository);
  private readonly progress = inject(ProgressService);

  protected readonly playbooks = toSignal(this.content.getPlaybooks(), { initialValue: [] });

  protected checkedIn(playbookId: string): number {
    return this.progress.countChecked(playbookId);
  }

  protected taskCount(playbook: { phases: { tasks: unknown[] }[] }): number {
    return playbook.phases.reduce((total, phase) => total + phase.tasks.length, 0);
  }
}
