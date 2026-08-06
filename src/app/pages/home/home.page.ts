import { Component, computed, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import {
  IonContent,
  IonHeader,
  IonIcon,
  IonSearchbar,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { ContentRepository } from '../../core/data/content.repository';
import { DirectionService } from '../../core/services/direction.service';
import { ProgressService } from '../../core/services/progress.service';
import { DirectionToggleComponent } from '../../shared/direction-toggle.component';
import { TopicCardComponent } from '../../shared/topic-card.component';

/** Landing page: orientation, search, and a sensible reading order. */
@Component({
  selector: 'app-home',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonSearchbar,
    IonIcon,
    RouterLink,
    TopicCardComponent,
    DirectionToggleComponent,
  ],
  template: `
    <ion-header [translucent]="true">
      <ion-toolbar>
        <ion-title>{{ direction.title() }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content [fullscreen]="true" class="ion-padding">
      <section class="hero">
        <p class="eyebrow">A transition guide for developers</p>
        <h1>What everything is called, and what actually changes</h1>
        <p class="lede">
          Service mappings with the differences that matter, deep dives on the migrations
          that are harder than they look, and the checklists to run before you ship.
        </p>
      </section>

      <app-direction-toggle [hint]="true" />

      <ion-searchbar
        placeholder="Search services, concepts, commands"
        [debounce]="0"
        (ionFocus)="openSearch()"
        (click)="openSearch()"
      />

      @if (manifest(); as m) {
        <div class="stats">
          <a class="stat" routerLink="/tabs/map">
            <strong>{{ m.counts.mappings }}</strong>
            <span>service mappings</span>
          </a>
          <a class="stat" routerLink="/tabs/domains">
            <strong>{{ totalTopics() }}</strong>
            <span>deep dives {{ direction.title() }}</span>
          </a>
          <a class="stat" routerLink="/cli">
            <strong>{{ m.counts.cliCommands }}</strong>
            <span>CLI translations</span>
          </a>
          <a class="stat" routerLink="/glossary">
            <strong>{{ m.counts.glossaryTerms }}</strong>
            <span>glossary terms</span>
          </a>
        </div>
      }

      @if (readCount() > 0) {
        <div class="progress-note">
          <ion-icon name="checkmark-done-outline" />
          {{ readCount() }} of {{ allTopicsCount() }} topics read
        </div>
      }

      <h2 class="a2a-section-heading section">Start here</h2>
      <div class="list">
        @for (topic of startHere(); track topic.id) {
          <app-topic-card [topic]="topic" />
        }
      </div>

      <h2 class="a2a-section-heading section">The ones that surprise people</h2>
      <p class="a2a-muted intro">
        The most commonly underestimated pieces of a {{ direction.title() }} move.
      </p>
      <div class="list">
        @for (topic of gotchas(); track topic.id) {
          <app-topic-card [topic]="topic" />
        }
      </div>

      <div class="quick">
        <a class="quick-link" routerLink="/cli">
          <ion-icon name="terminal-outline" />
          <span><strong>CLI cheat sheet</strong>az … to aws …</span>
        </a>
        <a class="quick-link" routerLink="/glossary">
          <ion-icon name="book-outline" />
          <span><strong>Glossary</strong>What does that acronym mean?</span>
        </a>
        <a class="quick-link" routerLink="/tabs/toolkit">
          <ion-icon name="checkmark-done-outline" />
          <span><strong>Playbooks</strong>Runnable checklists</span>
        </a>
      </div>

      <p class="footer-note">
        Everything here works offline — the guide ships with the app. No pricing figures
        are quoted; check current rates with each provider.
      </p>
    </ion-content>
  `,
  styles: `
    .hero {
      margin-bottom: 1rem;
    }

    .eyebrow {
      margin: 0 0 0.3rem;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      color: var(--a2a-aws);
    }

    h1 {
      margin: 0 0 0.5rem;
      font-size: 1.55rem;
      font-weight: 700;
      line-height: 1.22;
      letter-spacing: -0.02em;
    }

    .lede {
      margin: 0;
      font-size: 0.93rem;
      line-height: 1.6;
      color: var(--ion-color-step-650, #4b5563);
    }

    ion-searchbar {
      --border-radius: var(--a2a-radius);
      padding: 0.9rem 0 0.2rem;
    }

    .stats {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 0.5rem;
      margin: 0.6rem 0 0.4rem;
    }

    @media (min-width: 560px) {
      .stats {
        grid-template-columns: repeat(4, 1fr);
      }
    }

    .stat {
      display: flex;
      flex-direction: column;
      gap: 0.1rem;
      padding: 0.7rem 0.8rem;
      border-radius: var(--a2a-radius);
      background: var(--ion-color-step-50, rgba(127, 127, 127, 0.07));
      text-decoration: none;
      color: var(--ion-text-color);
    }

    .stat strong {
      font-size: 1.3rem;
      font-weight: 700;
      line-height: 1;
      color: var(--ion-color-primary);
    }

    .stat span {
      font-size: 0.75rem;
      color: var(--ion-color-step-600, #6b7280);
    }

    .progress-note {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      margin-top: 0.7rem;
      font-size: 0.82rem;
      color: var(--ion-color-success);
    }

    .section {
      margin-top: 1.7rem;
    }

    .intro {
      margin: -0.4rem 0 0.7rem;
    }

    .list {
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
    }

    .quick {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin-top: 1.7rem;
    }

    .quick-link {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.8rem 1rem;
      border-radius: var(--a2a-radius);
      border: 1px solid var(--ion-color-step-150, rgba(127, 127, 127, 0.18));
      text-decoration: none;
      color: var(--ion-text-color);
    }

    .quick-link ion-icon {
      font-size: 1.4rem;
      color: var(--ion-color-primary);
      flex: 0 0 auto;
    }

    .quick-link span {
      display: flex;
      flex-direction: column;
      font-size: 0.8rem;
      color: var(--ion-color-step-600, #6b7280);
    }

    .quick-link strong {
      font-size: 0.94rem;
      font-weight: 650;
      color: var(--ion-text-color);
    }

    .footer-note {
      margin: 1.8rem 0 0.5rem;
      font-size: 0.78rem;
      line-height: 1.6;
      color: var(--ion-color-step-550, #6b7280);
    }
  `,
})
export class HomePage {
  private readonly content = inject(ContentRepository);
  private readonly router = inject(Router);
  private readonly progress = inject(ProgressService);
  protected readonly direction = inject(DirectionService);

  protected readonly manifest = toSignal(this.content.getManifest());

  /** All topics for the active direction — the counts and picks follow it. */
  private readonly topics = toSignal(
    toObservable(this.direction.direction).pipe(
      switchMap((direction) => this.content.getTopics(undefined, direction)),
    ),
    { initialValue: [] },
  );

  /**
   * A deliberate reading order per direction. Falls back to whatever the
   * direction has if a curated id is missing, so this never renders empty.
   */
  protected readonly startHere = computed(() =>
    this.pick(
      this.direction.isReversed()
        ? [
            'r-foundations-first-week',
            'r-foundations-resource-model',
            'r-identity-model-shift',
            'r-appdev-credentials-in-code',
          ]
        : [
            'foundations-first-week',
            'foundations-account-model',
            'identity-model-shift',
            'appdev-credentials-in-code',
          ],
    ),
  );

  /** The migrations that get underestimated in planning. */
  protected readonly gotchas = computed(() =>
    this.pick(
      this.direction.isReversed()
        ? [
            'r-data-dynamodb-to-cosmos',
            'r-compute-landing',
            'r-networking-vpc-to-vnet',
            'r-operations-cost-model',
          ]
        : [
            'data-cosmos-to-dynamodb',
            'compute-app-service-landing',
            'observability-metrics-logs-traces',
            'networking-vnet-to-vpc',
          ],
    ),
  );

  protected readonly readCount = this.progress.readCount;

  /** Deep dives available in the active direction — what the stat tile shows. */
  protected readonly totalTopics = computed(() => this.topics().length);

  /**
   * Read state is tracked across both directions, so the "n of m read" line has
   * to divide by the unfiltered total. Using the direction-filtered count here
   * produces "20 of 13" after a flip.
   */
  protected readonly allTopicsCount = computed(() => this.manifest()?.counts.topics ?? 0);

  protected openSearch(): void {
    void this.router.navigate(['/search']);
  }

  private pick(ids: string[]) {
    const byId = new Map(this.topics().map((topic) => [topic.id, topic]));
    const picked = ids.map((id) => byId.get(id)).filter((topic) => topic !== undefined);
    // If a curated id has been renamed, show something rather than nothing.
    return picked.length ? picked : this.topics().slice(0, 4);
  }
}
