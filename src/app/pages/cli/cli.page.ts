import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonSearchbar,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { ContentRepository } from '../../core/data/content.repository';
import { CliCommand } from '../../core/models/content.models';
import { DirectionService } from '../../core/services/direction.service';
import { DirectionToggleComponent } from '../../shared/direction-toggle.component';

/** Side-by-side command translation, grouped by task category. */
@Component({
  selector: 'app-cli',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonBackButton,
    IonSearchbar,
    IonIcon,
    DirectionToggleComponent,
  ],
  template: `
    <ion-header [translucent]="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/toolkit" />
        </ion-buttons>
        <ion-title>CLI cheat sheet</ion-title>
      </ion-toolbar>
      <ion-toolbar>
        <ion-searchbar
          placeholder="Search commands and tasks"
          [debounce]="120"
          [attr.value]="q()"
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
          [class.on]="!category()"
          (click)="category.set(null)"
        >
          All
        </button>
        @for (name of categories(); track name) {
          <button
            type="button"
            class="filter"
            [class.on]="category() === name"
            (click)="category.set(name)"
          >
            {{ name }}
          </button>
        }
      </div>

      @for (group of grouped(); track group.name) {
        <h2 class="a2a-section-heading group">{{ group.name }}</h2>

        @for (command of group.commands; track command.id) {
          <div class="row">
            <p class="task">{{ command.task }}</p>

            @for (line of lines(command); track line.cloud) {
              <div class="cmd" [class]="line.cloud">
                <span class="tag">{{ line.tool }}</span>
                <code>{{ line.command }}</code>
                <button
                  type="button"
                  class="copy"
                  (click)="copy(line.command)"
                  aria-label="Copy"
                >
                  <ion-icon name="copy-outline" />
                </button>
              </div>
            }

            @if (command.notes) {
              <p class="notes">{{ command.notes }}</p>
            }
          </div>
        }
      } @empty {
        <p class="a2a-muted empty">No commands match that search.</p>
      }
    </ion-content>
  `,
  styles: `
    .filters {
      display: flex;
      gap: 0.35rem;
      padding-bottom: 0.6rem;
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

    .group {
      margin: 1.4rem 0 0.6rem;
    }

    .row {
      padding: 0.7rem 0 0.85rem;
      border-bottom: 1px solid var(--ion-color-step-150, rgba(127, 127, 127, 0.16));
    }

    .task {
      margin: 0 0 0.45rem;
      font-size: 0.9rem;
      font-weight: 600;
    }

    .cmd {
      display: flex;
      align-items: flex-start;
      gap: 0.45rem;
      padding: 0.45rem 0.55rem;
      margin-bottom: 0.35rem;
      border-radius: 9px;
      border-left: 3px solid;
      overflow: hidden;
    }

    .cmd.azure {
      background: var(--a2a-azure-soft);
      border-color: var(--a2a-azure);
    }

    .cmd.aws {
      background: var(--a2a-aws-soft);
      border-color: var(--a2a-aws);
    }

    .tag {
      flex: 0 0 auto;
      font-size: 0.62rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      padding-top: 0.18rem;
      width: 2rem;
    }

    .cmd.azure .tag { color: var(--a2a-azure); }
    .cmd.aws .tag { color: var(--a2a-aws); }

    code {
      flex: 1 1 auto;
      min-width: 0;
      font-family: 'SFMono-Regular', ui-monospace, Menlo, Consolas, monospace;
      font-size: 0.76rem;
      line-height: 1.5;
      word-break: break-word;
      white-space: pre-wrap;
    }

    .copy {
      flex: 0 0 auto;
      background: transparent;
      border: none;
      padding: 0 0.1rem;
      cursor: pointer;
      color: var(--ion-color-step-500, #9ca3af);
      font-size: 0.9rem;
    }

    .notes {
      margin: 0.3rem 0 0;
      font-size: 0.79rem;
      line-height: 1.45;
      color: var(--ion-color-step-600, #6b7280);
    }

    .empty {
      padding: 2rem 0;
      text-align: center;
    }
  `,
})
export class CliPage {
  private readonly content = inject(ContentRepository);
  private readonly direction = inject(DirectionService);

  private readonly commands = toSignal(this.content.getCliCommands(), { initialValue: [] });

  /**
   * Bound from the `?q=` query parameter so a search result lands pre-filtered.
   *
   * The template binds this as `[attr.value]`, not `[value]`. A property
   * binding is applied before the `ion-searchbar` custom element hydrates, and
   * Stencil only paints the inner input when the property *changes* — so the
   * write was recorded and never rendered, leaving a visibly empty box above a
   * filtered list. The attribute is read during hydration and survives it.
   */
  readonly q = input('');

  // withComponentInputBinding() sets this input to `undefined` — not the
  // input's default — when the route has no `q` param at all, which is the
  // normal case for every link into this page except a search result. Without
  // the fallback here, `query()` is `undefined` and `.trim()` below throws,
  // which crashes route activation and the router silently falls back to the
  // wildcard route. This is the fix for that.
  protected readonly query = linkedSignal(() => this.q() ?? '');

  /** Source cloud's command first — the one the reader already knows. */
  protected lines(command: CliCommand) {
    const azure = { cloud: 'azure' as const, tool: 'az', command: command.az };
    const aws = { cloud: 'aws' as const, tool: 'aws', command: command.aws };
    return this.direction.isReversed() ? [aws, azure] : [azure, aws];
  }
  protected readonly category = signal<string | null>(null);

  protected readonly categories = computed(() => [
    ...new Set(this.commands().map((command) => command.category)),
  ]);

  private readonly filtered = computed(() => {
    const needle = this.query().trim().toLowerCase();
    const category = this.category();

    return this.commands().filter((command) => {
      if (category && command.category !== category) return false;
      if (!needle) return true;

      return (
        command.task.toLowerCase().includes(needle) ||
        command.az.toLowerCase().includes(needle) ||
        command.aws.toLowerCase().includes(needle) ||
        (command.notes ?? '').toLowerCase().includes(needle)
      );
    });
  });

  /** Preserves the authored order of categories rather than sorting them. */
  protected readonly grouped = computed(() => {
    const groups = new Map<string, CliCommand[]>();
    for (const command of this.filtered()) {
      const existing = groups.get(command.category);
      if (existing) {
        existing.push(command);
      } else {
        groups.set(command.category, [command]);
      }
    }
    return [...groups.entries()].map(([name, commands]) => ({ name, commands }));
  });

  protected async copy(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard unavailable — the text is still selectable.
    }
  }
}
