import { Component, computed, input, signal } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';

import { CodeSample } from '../core/models/content.models';

/**
 * Shows one or more code samples as selectable tabs, colour-coded by cloud so
 * the Azure/AWS pairing is readable at a glance. Copy-to-clipboard is here
 * because these samples exist to be pasted into a terminal.
 */
@Component({
  selector: 'app-code-block',
  imports: [IonIcon],
  template: `
    @if (samples().length > 1) {
      <div class="tabs a2a-scroll-x" role="tablist">
        @for (sample of samples(); track sample.label; let i = $index) {
          <button
            type="button"
            role="tab"
            class="tab"
            [class.active]="i === selected()"
            [class.azure]="sample.cloud === 'azure'"
            [class.aws]="sample.cloud === 'aws'"
            [attr.aria-selected]="i === selected()"
            (click)="selected.set(i)"
          >
            {{ sample.label }}
          </button>
        }
      </div>
    }

    @if (current(); as sample) {
      <div class="frame" [class.azure]="sample.cloud === 'azure'" [class.aws]="sample.cloud === 'aws'">
        <div class="bar">
          <span class="lang">{{ sample.language }}</span>
          <button type="button" class="copy" (click)="copy(sample.code)">
            <ion-icon [name]="copied() ? 'checkmark-done-outline' : 'copy-outline'" />
            {{ copied() ? 'Copied' : 'Copy' }}
          </button>
        </div>
        <pre class="a2a-scroll-x"><code>{{ sample.code }}</code></pre>
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
      margin: 0.75rem 0;
    }

    .tabs {
      display: flex;
      gap: 0.35rem;
      padding-bottom: 0.4rem;
      white-space: nowrap;
    }

    .tab {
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

    .tab.active.azure {
      background: var(--a2a-azure-soft);
      border-color: var(--a2a-azure-border);
      color: var(--a2a-azure);
    }

    .tab.active.aws {
      background: var(--a2a-aws-soft);
      border-color: var(--a2a-aws-border);
      color: var(--a2a-aws);
    }

    .tab.active:not(.azure):not(.aws) {
      background: var(--ion-color-step-100, rgba(127, 127, 127, 0.14));
      color: var(--ion-text-color);
    }

    .frame {
      border-radius: var(--a2a-radius);
      overflow: hidden;
      background: var(--a2a-code-bg);
      border-left: 3px solid transparent;
    }

    .frame.azure {
      border-left-color: var(--a2a-azure);
    }

    .frame.aws {
      border-left-color: var(--a2a-aws);
    }

    .bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.4rem 0.7rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }

    .lang {
      font-size: 0.7rem;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: rgba(230, 237, 243, 0.55);
    }

    .copy {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      font: inherit;
      font-size: 0.75rem;
      font-weight: 600;
      padding: 0.2rem 0.5rem;
      border-radius: 7px;
      border: none;
      background: rgba(255, 255, 255, 0.08);
      color: var(--a2a-code-fg);
      cursor: pointer;
    }

    pre {
      margin: 0;
      padding: 0.85rem;
      font-family: 'SFMono-Regular', ui-monospace, Menlo, Consolas, monospace;
      font-size: 0.79rem;
      line-height: 1.55;
      color: var(--a2a-code-fg);
      tab-size: 2;
    }
  `,
})
export class CodeBlockComponent {
  readonly samples = input.required<CodeSample[]>();

  protected readonly selected = signal(0);
  protected readonly copied = signal(false);

  protected readonly current = computed(
    () => this.samples()[Math.min(this.selected(), this.samples().length - 1)],
  );

  protected async copy(code: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1600);
    } catch {
      // Clipboard blocked (insecure context, or permission denied). The code
      // is still selectable by hand, so there is nothing useful to report.
    }
  }
}
