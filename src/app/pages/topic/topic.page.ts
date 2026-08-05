import { Component, computed, effect, inject, input } from '@angular/core';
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
import { Topic } from '../../core/models/content.models';
import { ProgressService } from '../../core/services/progress.service';
import { LOADING, Loadable, loadable } from '../../shared/loadable';
import { NotFoundComponent } from '../../shared/not-found.component';
import { TopicCardComponent } from '../../shared/topic-card.component';
import { TopicSectionComponent } from '../../shared/topic-section.component';

/**
 * The one page that renders long-form content. Its body is entirely driven by
 * the topic's section list, so adding a topic is a JSON file and an index entry
 * — no component, no route.
 */
@Component({
  selector: 'app-topic',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonBackButton,
    IonButton,
    IonIcon,
    TopicSectionComponent,
    TopicCardComponent,
    NotFoundComponent,
  ],
  template: `
    <ion-header [translucent]="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/domains" />
        </ion-buttons>
        <ion-title>{{ domainTitle() }}</ion-title>
        <ion-buttons slot="end">
          @if (topic(); as t) {
            <ion-button (click)="toggleBookmark(t)" aria-label="Save topic">
              <ion-icon
                slot="icon-only"
                [name]="progress.isBookmarked('topic', t.id) ? 'bookmark' : 'bookmark-outline'"
              />
            </ion-button>
          }
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content [fullscreen]="true" class="ion-padding">
      @if (topic(); as t) {
        <header class="head">
          <h1>{{ t.title }}</h1>
          <p class="subtitle">{{ t.subtitle }}</p>
          <div class="meta">
            <span class="a2a-tag" [class]="'level-' + t.difficulty">{{ t.difficulty }}</span>
            <span class="a2a-muted">
              <ion-icon name="time-outline" />
              {{ t.readingMinutes }} min read
            </span>
          </div>
        </header>

        @for (section of t.sections; track $index) {
          <app-topic-section [section]="section" [scope]="t.id" />
        }

        <div class="done">
          <ion-button
            expand="block"
            [fill]="progress.isTopicRead(t.id) ? 'outline' : 'solid'"
            (click)="progress.toggleTopicRead(t.id)"
          >
            <ion-icon
              slot="start"
              [name]="progress.isTopicRead(t.id) ? 'checkmark-circle' : 'checkmark-circle-outline'"
            />
            {{ progress.isTopicRead(t.id) ? 'Marked as read' : 'Mark as read' }}
          </ion-button>
        </div>

        @if (related().length) {
          <h2 class="a2a-section-heading section">Related</h2>
          <div class="list">
            @for (item of related(); track item.id) {
              <app-topic-card [topic]="item" />
            }
          </div>
        }

        <div class="tags">
          @for (tag of t.tags; track tag) {
            <span class="a2a-tag">{{ tag }}</span>
          }
        </div>
      } @else if (missing()) {
        <app-not-found what="topic" />
      } @else {
        <p class="a2a-muted">Loading…</p>
      }
    </ion-content>
  `,
  styles: `
    .head {
      margin-bottom: 1.4rem;
    }

    h1 {
      margin: 0 0 0.4rem;
      font-size: 1.5rem;
      font-weight: 700;
      line-height: 1.22;
      letter-spacing: -0.02em;
    }

    .subtitle {
      margin: 0 0 0.7rem;
      font-size: 0.95rem;
      line-height: 1.55;
      color: var(--ion-color-step-600, #6b7280);
    }

    .meta {
      display: flex;
      align-items: center;
      gap: 0.6rem;
    }

    .meta .a2a-muted {
      display: inline-flex;
      align-items: center;
      gap: 0.2rem;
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

    .done {
      margin: 1.5rem 0 0.5rem;
    }

    .section {
      margin-top: 1.6rem;
    }

    .list {
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
    }

    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
      margin: 1.6rem 0 0.5rem;
    }
  `,
})
export class TopicPage {
  readonly topicId = input.required<string>();

  private readonly content = inject(ContentRepository);
  protected readonly progress = inject(ProgressService);

  private readonly state = toSignal(
    toObservable(this.topicId).pipe(switchMap((id) => loadable(this.content.getTopic(id)))),
    { initialValue: LOADING as Loadable<Topic> },
  );

  protected readonly topic = computed(() => {
    const state = this.state();
    return state.state === 'loaded' ? state.value : undefined;
  });

  protected readonly missing = computed(() => this.state().state === 'missing');

  private readonly domains = toSignal(this.content.getDomains(), { initialValue: [] });
  private readonly allTopics = toSignal(this.content.getTopics(), { initialValue: [] });

  protected readonly domainTitle = computed(() => {
    const topic = this.topic();
    if (!topic) return 'Topic';
    return this.domains().find((domain) => domain.id === topic.domainId)?.title ?? 'Topic';
  });

  protected readonly related = computed(() => {
    const ids = this.topic()?.related ?? [];
    const byId = new Map(this.allTopics().map((topic) => [topic.id, topic]));
    return ids.map((id) => byId.get(id)).filter((topic) => topic !== undefined);
  });

  constructor() {
    // Opening a topic counts as reading it. The button below still lets the
    // reader correct that either way.
    effect(() => {
      const topic = this.topic();
      if (topic) {
        this.progress.markTopicRead(topic.id);
      }
    });
  }

  protected toggleBookmark(topic: Topic): void {
    this.progress.toggleBookmark({
      type: 'topic',
      id: topic.id,
      title: topic.title,
      subtitle: topic.subtitle,
    });
  }
}
