import { Component, computed, inject, input } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';

import { CalloutTone, TopicSection } from '../core/models/content.models';
import { DirectionService } from '../core/services/direction.service';
import { ProgressService } from '../core/services/progress.service';
import { CodeBlockComponent } from './code-block.component';
import { orderSamples } from './orient';
import { RichTextPipe } from './rich-text.pipe';

const TONE_ICON: Record<CalloutTone, string> = {
  info: 'information-circle-outline',
  tip: 'bulb-outline',
  warning: 'warning-outline',
  danger: 'alert-circle-outline',
};

/**
 * Renders one block of a topic. Every page in the app that shows long-form
 * content goes through here, which is what keeps the guide to a handful of
 * components no matter how much content is added — a new block type is one
 * case in this switch, not a new page.
 */
@Component({
  selector: 'app-topic-section',
  imports: [IonIcon, CodeBlockComponent, RichTextPipe],
  template: `
    @let s = section();

    <section class="block">
      @switch (s.kind) {
        @case ('prose') {
          @if (s.heading) {
            <h2 class="a2a-section-heading">{{ s.heading }}</h2>
          }
          <div class="a2a-prose">
            @for (paragraph of s.body; track $index) {
              <p [innerHTML]="paragraph | richText"></p>
            }
          </div>
        }

        @case ('callout') {
          <aside class="callout" [class]="'tone-' + s.tone">
            <div class="callout-head">
              <ion-icon [name]="toneIcon(s.tone)" />
              <span>{{ s.heading ?? defaultToneLabel(s.tone) }}</span>
            </div>
            <div class="a2a-prose">
              @for (paragraph of s.body; track $index) {
                <p [innerHTML]="paragraph | richText"></p>
              }
            </div>
          </aside>
        }

        @case ('compare') {
          @if (s.heading) {
            <h2 class="a2a-section-heading">{{ s.heading }}</h2>
          }
          <div class="compare">
            @for (column of compareColumns(); track column.cloud) {
              <div class="column" [class]="column.cloud">
                <h3>{{ column.title }}</h3>
                <ul>
                  @for (item of column.items; track $index) {
                    <li [innerHTML]="item | richText"></li>
                  }
                </ul>
              </div>
            }
          </div>
        }

        @case ('code') {
          @if (s.heading) {
            <h2 class="a2a-section-heading">{{ s.heading }}</h2>
          }
          @if (s.note) {
            <p class="a2a-prose note" [innerHTML]="s.note | richText"></p>
          }
          <app-code-block [samples]="orderedSamples()" />
        }

        @case ('steps') {
          @if (s.heading) {
            <h2 class="a2a-section-heading">{{ s.heading }}</h2>
          }
          <ol class="steps">
            @for (step of s.steps; track step.title) {
              <li>
                <strong>{{ step.title }}</strong>
                <span class="a2a-prose" [innerHTML]="step.detail | richText"></span>
              </li>
            }
          </ol>
        }

        @case ('table') {
          @if (s.heading) {
            <h2 class="a2a-section-heading">{{ s.heading }}</h2>
          }
          <div class="a2a-scroll-x table-wrap">
            <table>
              <thead>
                <tr>
                  @for (column of s.columns; track column) {
                    <th>{{ column }}</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (row of s.rows; track $index) {
                  <tr>
                    @for (cell of row; track $index) {
                      <td [innerHTML]="cell | richText"></td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
          @if (s.note) {
            <p class="a2a-muted note" [innerHTML]="s.note | richText"></p>
          }
        }

        @case ('checklist') {
          @if (s.heading) {
            <h2 class="a2a-section-heading">{{ s.heading }}</h2>
          }
          <ul class="checklist">
            @for (item of s.items; track item.id) {
              <li>
                <button
                  type="button"
                  class="check"
                  [class.done]="progress.isChecked(scope(), item.id)"
                  [attr.aria-pressed]="progress.isChecked(scope(), item.id)"
                  (click)="progress.toggleChecked(scope(), item.id)"
                >
                  <ion-icon
                    [name]="
                      progress.isChecked(scope(), item.id)
                        ? 'checkmark-circle'
                        : 'ellipse-outline'
                    "
                  />
                  <span>
                    <span class="text" [innerHTML]="item.text | richText"></span>
                    @if (item.detail) {
                      <span class="detail" [innerHTML]="item.detail | richText"></span>
                    }
                  </span>
                </button>
              </li>
            }
          </ul>
        }

        @case ('links') {
          @if (s.heading) {
            <h2 class="a2a-section-heading">{{ s.heading }}</h2>
          }
          <ul class="links">
            @for (link of s.links; track link.url) {
              <li>
                <a [href]="link.url" target="_blank" rel="noopener noreferrer">
                  <span class="a2a-tag" [class.a2a-chip-azure]="link.cloud === 'azure'" [class.a2a-chip-aws]="link.cloud === 'aws'">
                    {{ link.cloud === 'azure' ? 'Azure' : link.cloud === 'aws' ? 'AWS' : 'Docs' }}
                  </span>
                  {{ link.label }}
                  <ion-icon name="open-outline" />
                </a>
              </li>
            }
          </ul>
        }
      }
    </section>
  `,
  styles: `
    .block {
      margin-bottom: 1.6rem;
    }

    .note {
      font-size: 0.86rem;
      color: var(--ion-color-step-600, #6b7280);
      margin: 0 0 0.5rem;
    }

    /* Callouts ---------------------------------------------------------- */
    .callout {
      border-radius: var(--a2a-radius);
      padding: 0.85rem 1rem;
      border-left: 4px solid;
    }

    .callout-head {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      font-weight: 650;
      font-size: 0.9rem;
      margin-bottom: 0.5rem;
    }

    .callout-head ion-icon {
      font-size: 1.15rem;
      flex: 0 0 auto;
    }

    .tone-info {
      background: rgba(var(--ion-color-primary-rgb), 0.09);
      border-color: var(--ion-color-primary);
    }
    .tone-info .callout-head { color: var(--ion-color-primary); }

    .tone-tip {
      background: rgba(var(--ion-color-success-rgb), 0.1);
      border-color: var(--ion-color-success);
    }
    .tone-tip .callout-head { color: var(--ion-color-success); }

    .tone-warning {
      background: rgba(var(--ion-color-warning-rgb), 0.11);
      border-color: var(--ion-color-warning);
    }
    .tone-warning .callout-head { color: var(--ion-color-warning); }

    .tone-danger {
      background: rgba(var(--ion-color-danger-rgb), 0.1);
      border-color: var(--ion-color-danger);
    }
    .tone-danger .callout-head { color: var(--ion-color-danger); }

    /* Comparison -------------------------------------------------------- */
    .compare {
      display: grid;
      grid-template-columns: 1fr;
      gap: 0.7rem;
    }

    @media (min-width: 640px) {
      .compare {
        grid-template-columns: 1fr 1fr;
      }
    }

    .column {
      border-radius: var(--a2a-radius);
      padding: 0.8rem 0.95rem;
      border: 1px solid;
    }

    .column.azure {
      background: var(--a2a-azure-soft);
      border-color: var(--a2a-azure-border);
    }

    .column.aws {
      background: var(--a2a-aws-soft);
      border-color: var(--a2a-aws-border);
    }

    .column h3 {
      margin: 0 0 0.5rem;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }

    .column.azure h3 { color: var(--a2a-azure); }
    .column.aws h3 { color: var(--a2a-aws); }

    .column ul {
      margin: 0;
      padding-left: 1.1rem;
      font-size: 0.9rem;
      line-height: 1.5;
    }

    .column li {
      margin-bottom: 0.35rem;
    }

    /* Steps ------------------------------------------------------------- */
    .steps {
      margin: 0;
      padding-left: 1.3rem;
      counter-reset: none;
    }

    .steps li {
      margin-bottom: 0.85rem;
      font-size: 0.93rem;
      line-height: 1.55;
    }

    .steps strong {
      display: block;
      font-weight: 650;
      margin-bottom: 0.15rem;
    }

    /* Tables ------------------------------------------------------------ */
    .table-wrap {
      border-radius: var(--a2a-radius);
      border: 1px solid var(--ion-color-step-150, rgba(127, 127, 127, 0.2));
    }

    table {
      border-collapse: collapse;
      width: 100%;
      min-width: 460px;
      font-size: 0.85rem;
    }

    th,
    td {
      text-align: left;
      padding: 0.55rem 0.7rem;
      vertical-align: top;
      border-bottom: 1px solid var(--ion-color-step-150, rgba(127, 127, 127, 0.18));
      line-height: 1.45;
    }

    th {
      font-weight: 650;
      font-size: 0.75rem;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: var(--ion-color-step-600, #6b7280);
      background: var(--ion-color-step-50, rgba(127, 127, 127, 0.06));
    }

    tbody tr:last-child td {
      border-bottom: none;
    }

    /* Checklists -------------------------------------------------------- */
    .checklist {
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
      font-size: 1.3rem;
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

    /* Links ------------------------------------------------------------- */
    .links {
      list-style: none;
      margin: 0;
      padding: 0;
    }

    .links a {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 0;
      font-size: 0.9rem;
      color: var(--ion-color-primary);
      text-decoration: none;
    }

    .links ion-icon {
      font-size: 0.95rem;
      opacity: 0.7;
    }
  `,
})
export class TopicSectionComponent {
  readonly section = input.required<TopicSection>();

  /** Namespaces checklist state, so the same item id in two topics is distinct. */
  readonly scope = input.required<string>();

  protected readonly progress = inject(ProgressService);
  private readonly direction = inject(DirectionService);

  /** The reader's own cloud goes on the left, whichever way they are heading. */
  protected readonly compareColumns = computed(() => {
    const section = this.section();
    if (section.kind !== 'compare') {
      return [];
    }

    const azure = {
      cloud: 'azure' as const,
      title: section.azureTitle ?? 'Azure',
      items: section.azure,
    };
    const aws = { cloud: 'aws' as const, title: section.awsTitle ?? 'AWS', items: section.aws };

    return this.direction.isReversed() ? [aws, azure] : [azure, aws];
  });

  /** Likewise the familiar SDK is the default tab. */
  protected readonly orderedSamples = computed(() => {
    const section = this.section();
    return section.kind === 'code'
      ? orderSamples(section.samples, this.direction.direction())
      : [];
  });

  protected toneIcon(tone: CalloutTone): string {
    return TONE_ICON[tone];
  }

  protected defaultToneLabel(tone: CalloutTone): string {
    return { info: 'Note', tip: 'Tip', warning: 'Watch out', danger: 'Important' }[tone];
  }
}
