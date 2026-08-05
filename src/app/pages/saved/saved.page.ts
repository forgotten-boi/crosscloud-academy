import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { ContentRepository } from '../../core/data/content.repository';
import { routeForResult } from '../../core/data/search-routing';
import { BookmarkRef, ProgressService } from '../../core/services/progress.service';

/** Bookmarks and reading progress, all held on the device. */
@Component({
  selector: 'app-saved',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonButton,
    IonIcon,
  ],
  template: `
    <ion-header [translucent]="true">
      <ion-toolbar>
        <ion-title>Saved</ion-title>
        <ion-buttons slot="end">
          @if (bookmarks().length || readCount()) {
            <ion-button (click)="reset()" aria-label="Clear saved items">
              <ion-icon slot="icon-only" name="trash-outline" />
            </ion-button>
          }
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content [fullscreen]="true" class="ion-padding">
      <div class="progress">
        <div class="stat">
          <strong>{{ readCount() }}</strong>
          <span>of {{ totalTopics() }} topics read</span>
        </div>
        <div class="stat">
          <strong>{{ checkedCount() }}</strong>
          <span>checklist items ticked</span>
        </div>
      </div>

      <h2 class="a2a-section-heading section">Bookmarks</h2>

      @for (bookmark of bookmarks(); track bookmark.type + bookmark.id) {
        <div class="row">
          <button type="button" class="open" (click)="open(bookmark)">
            <span class="kind">{{ bookmark.type }}</span>
            <span class="title">{{ bookmark.title }}</span>
            <span class="subtitle">{{ bookmark.subtitle }}</span>
          </button>
          <button
            type="button"
            class="remove"
            (click)="remove(bookmark)"
            aria-label="Remove bookmark"
          >
            <ion-icon name="close-outline" />
          </button>
        </div>
      } @empty {
        <div class="empty">
          <ion-icon name="bookmark-outline" />
          <p>
            Nothing saved yet. Tap the bookmark icon on any topic, mapping or playbook to
            keep it here.
          </p>
        </div>
      }
    </ion-content>
  `,
  styles: `
    .progress {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.5rem;
    }

    .stat {
      display: flex;
      flex-direction: column;
      padding: 0.8rem 0.9rem;
      border-radius: var(--a2a-radius);
      background: var(--ion-color-step-50, rgba(127, 127, 127, 0.07));
    }

    .stat strong {
      font-size: 1.5rem;
      font-weight: 700;
      line-height: 1;
      color: var(--ion-color-primary);
    }

    .stat span {
      margin-top: 0.2rem;
      font-size: 0.76rem;
      color: var(--ion-color-step-600, #6b7280);
    }

    .section {
      margin-top: 1.7rem;
    }

    .row {
      display: flex;
      align-items: stretch;
      gap: 0.4rem;
      border-bottom: 1px solid var(--ion-color-step-150, rgba(127, 127, 127, 0.16));
    }

    .open {
      flex: 1 1 auto;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
      text-align: left;
      font: inherit;
      background: transparent;
      border: none;
      padding: 0.7rem 0;
      cursor: pointer;
      color: var(--ion-text-color);
    }

    .kind {
      font-size: 0.63rem;
      font-weight: 800;
      letter-spacing: 0.07em;
      text-transform: uppercase;
      color: var(--ion-color-step-500, #9ca3af);
    }

    .title {
      font-size: 0.94rem;
      font-weight: 650;
      line-height: 1.35;
    }

    .subtitle {
      font-size: 0.8rem;
      line-height: 1.45;
      color: var(--ion-color-step-600, #6b7280);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .remove {
      flex: 0 0 auto;
      background: transparent;
      border: none;
      padding: 0 0.3rem;
      cursor: pointer;
      color: var(--ion-color-step-450, #9ca3af);
      font-size: 1.15rem;
    }

    .empty {
      padding: 2.5rem 1rem;
      text-align: center;
      color: var(--ion-color-step-550, #6b7280);
    }

    .empty ion-icon {
      font-size: 2.2rem;
      opacity: 0.35;
    }

    .empty p {
      margin: 0.7rem 0 0;
      font-size: 0.87rem;
      line-height: 1.55;
    }
  `,
})
export class SavedPage {
  private readonly content = inject(ContentRepository);
  private readonly router = inject(Router);
  private readonly progress = inject(ProgressService);

  private readonly topics = toSignal(this.content.getTopics(), { initialValue: [] });

  protected readonly bookmarks = this.progress.bookmarks;
  protected readonly readCount = this.progress.readCount;
  protected readonly checkedCount = this.progress.checkedCount;
  protected readonly totalTopics = computed(() => this.topics().length);

  protected open(bookmark: BookmarkRef): void {
    const { route, queryParams } = routeForResult(bookmark.type, bookmark.id);
    void this.router.navigate(route, { queryParams });
  }

  protected remove(bookmark: BookmarkRef): void {
    this.progress.toggleBookmark(bookmark);
  }

  protected reset(): void {
    this.progress.resetAll();
  }
}
