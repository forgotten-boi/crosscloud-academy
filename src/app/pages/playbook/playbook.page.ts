import { Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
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
import { Playbook } from '../../core/models/content.models';
import { ProgressService } from '../../core/services/progress.service';
import { LOADING, Loadable, loadable } from '../../shared/loadable';
import { NotFoundComponent } from '../../shared/not-found.component';

/** A phased checklist whose ticks persist on the device. */
@Component({
  selector: 'app-playbook',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonBackButton,
    IonButton,
    IonIcon,
    NotFoundComponent,
  ],
  template: `
    <ion-header [translucent]="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/toolkit" />
        </ion-buttons>
        <ion-title>Playbook</ion-title>
        <ion-buttons slot="end">
          @if (playbook(); as p) {
            <ion-button (click)="toggleBookmark(p)" aria-label="Save playbook">
              <ion-icon
                slot="icon-only"
                [name]="progress.isBookmarked('playbook', p.id) ? 'bookmark' : 'bookmark-outline'"
              />
            </ion-button>
          }
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content [fullscreen]="true" class="ion-padding">
      @if (playbook(); as p) {
        <h1>{{ p.title }}</h1>
        <p class="summary">{{ p.summary }}</p>
        <p class="audience">
          <ion-icon name="compass-outline" />
          {{ p.audience }}
        </p>

        <div class="bar">
          <div class="fill" [style.width.%]="percent()"></div>
        </div>
        <p class="a2a-muted done-count">
          {{ doneCount() }} of {{ totalCount() }} complete
        </p>

        @for (phase of p.phases; track phase.title) {
          <section class="phase">
            <h2 class="a2a-section-heading">{{ phase.title }}</h2>
            @if (phase.summary) {
              <p class="a2a-muted phase-summary">{{ phase.summary }}</p>
            }

            <ul class="tasks">
              @for (task of phase.tasks; track task.id) {
                <li>
                  <button
                    type="button"
                    class="check"
                    [class.done]="progress.isChecked(p.id, task.id)"
                    [attr.aria-pressed]="progress.isChecked(p.id, task.id)"
                    (click)="progress.toggleChecked(p.id, task.id)"
                  >
                    <ion-icon
                      [name]="
                        progress.isChecked(p.id, task.id)
                          ? 'checkmark-circle'
                          : 'ellipse-outline'
                      "
                    />
                    <span>
                      <span class="text">{{ task.text }}</span>
                      @if (task.detail) {
                        <span class="detail">{{ task.detail }}</span>
                      }
                    </span>
                  </button>
                </li>
              }
            </ul>
          </section>
        }
      } @else if (missing()) {
        <app-not-found what="playbook" />
      } @else {
        <p class="a2a-muted">Loading…</p>
      }
    </ion-content>
  `,
  styles: `
    h1 {
      margin: 0 0 0.4rem;
      font-size: 1.4rem;
      font-weight: 700;
      line-height: 1.25;
      letter-spacing: -0.02em;
    }

    .summary {
      margin: 0 0 0.5rem;
      font-size: 0.93rem;
      line-height: 1.55;
      color: var(--ion-color-step-650, #4b5563);
    }

    .audience {
      display: flex;
      align-items: center;
      gap: 0.35rem;
      margin: 0 0 1rem;
      font-size: 0.8rem;
      color: var(--ion-color-step-550, #6b7280);
    }

    .bar {
      height: 6px;
      border-radius: 999px;
      background: var(--ion-color-step-150, rgba(127, 127, 127, 0.2));
      overflow: hidden;
    }

    .fill {
      height: 100%;
      background: var(--ion-color-success);
      transition: width 180ms ease;
    }

    .done-count {
      margin: 0.35rem 0 0;
    }

    .phase {
      margin-top: 1.6rem;
    }

    .phase-summary {
      margin: -0.4rem 0 0.5rem;
      line-height: 1.5;
    }

    .tasks {
      list-style: none;
      margin: 0;
      padding: 0;
    }

    .check {
      display: flex;
      align-items: flex-start;
      gap: 0.55rem;
      width: 100%;
      text-align: left;
      font: inherit;
      background: transparent;
      border: none;
      padding: 0.45rem 0;
      cursor: pointer;
      color: var(--ion-text-color);
    }

    .check ion-icon {
      font-size: 1.35rem;
      flex: 0 0 auto;
      margin-top: 0.05rem;
      color: var(--ion-color-step-400, #9ca3af);
    }

    .check.done ion-icon {
      color: var(--ion-color-success);
    }

    .check.done .text {
      text-decoration: line-through;
      opacity: 0.6;
    }

    .check .text {
      display: block;
      font-size: 0.92rem;
      line-height: 1.45;
    }

    .check .detail {
      display: block;
      font-size: 0.82rem;
      line-height: 1.45;
      color: var(--ion-color-step-600, #6b7280);
      margin-top: 0.15rem;
    }
  `,
})
export class PlaybookPage {
  readonly playbookId = input.required<string>();

  private readonly content = inject(ContentRepository);
  protected readonly progress = inject(ProgressService);

  private readonly state = toSignal(
    toObservable(this.playbookId).pipe(switchMap((id) => loadable(this.content.getPlaybook(id)))),
    { initialValue: LOADING as Loadable<Playbook> },
  );

  protected readonly playbook = computed(() => {
    const state = this.state();
    return state.state === 'loaded' ? state.value : undefined;
  });

  protected readonly missing = computed(() => this.state().state === 'missing');

  protected readonly totalCount = computed(
    () =>
      this.playbook()?.phases.reduce((total, phase) => total + phase.tasks.length, 0) ?? 0,
  );

  protected readonly doneCount = computed(() => {
    const playbook = this.playbook();
    return playbook ? this.progress.countChecked(playbook.id) : 0;
  });

  protected readonly percent = computed(() => {
    const total = this.totalCount();
    return total === 0 ? 0 : Math.round((this.doneCount() / total) * 100);
  });

  protected toggleBookmark(playbook: Playbook): void {
    this.progress.toggleBookmark({
      type: 'playbook',
      id: playbook.id,
      title: playbook.title,
      subtitle: playbook.summary,
    });
  }
}
