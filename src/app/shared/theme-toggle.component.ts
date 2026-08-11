import { Component, inject } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';

import { ThemeMode, ThemeService } from '../core/services/theme.service';

const ICON: Record<ThemeMode, string> = {
  system: 'contrast-outline',
  light: 'sunny-outline',
  dark: 'moon-outline',
};

const LABEL: Record<ThemeMode, string> = {
  system: 'Match device',
  light: 'Light',
  dark: 'Dark',
};

const ORDER: ThemeMode[] = ['system', 'light', 'dark'];

/**
 * Compact icon button for a toolbar: shows the active mode's icon, tapping
 * cycles system → light → dark → system. Pairs with the full three-way
 * control below for pages that have room to spell the options out.
 */
@Component({
  selector: 'app-theme-toggle',
  imports: [IonIcon],
  template: `
    <button
      type="button"
      class="icon-toggle"
      [attr.aria-label]="'Theme: ' + label() + '. Tap to change.'"
      (click)="cycle()"
    >
      <ion-icon [name]="icon()" />
    </button>
  `,
  styles: `
    .icon-toggle {
      display: grid;
      place-items: center;
      width: 2.2rem;
      height: 2.2rem;
      border: none;
      border-radius: 999px;
      background: transparent;
      color: var(--ion-color-step-650, currentColor);
      cursor: pointer;
      font-size: 1.3rem;
    }

    .icon-toggle:active {
      background: var(--ion-color-step-100, rgba(127, 127, 127, 0.12));
    }
  `,
})
export class ThemeToggleComponent {
  private readonly theme = inject(ThemeService);

  protected icon(): string {
    return ICON[this.theme.mode()];
  }

  protected label(): string {
    return LABEL[this.theme.mode()];
  }

  protected cycle(): void {
    const next = ORDER[(ORDER.indexOf(this.theme.mode()) + 1) % ORDER.length];
    this.theme.set(next);
  }
}

/**
 * Three-way segmented control (System / Light / Dark), for a settings-style
 * context with room to show all options and the current one at a glance.
 */
@Component({
  selector: 'app-theme-picker',
  imports: [IonIcon],
  template: `
    <div class="picker" role="group" aria-label="Appearance">
      @for (mode of order; track mode) {
        <button
          type="button"
          class="option"
          [class.on]="theme.mode() === mode"
          [attr.aria-pressed]="theme.mode() === mode"
          (click)="theme.set(mode)"
        >
          <ion-icon [name]="iconFor(mode)" />
          {{ labelFor(mode) }}
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .picker {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 0.3rem;
      padding: 0.25rem;
      border-radius: 14px;
      background: var(--ion-color-step-100, rgba(127, 127, 127, 0.12));
    }

    .option {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.2rem;
      font: inherit;
      font-size: 0.74rem;
      font-weight: 600;
      padding: 0.55rem 0.3rem;
      border: none;
      border-radius: 10px;
      background: transparent;
      color: var(--ion-color-step-600, #6b7280);
      cursor: pointer;
    }

    .option ion-icon {
      font-size: 1.15rem;
    }

    .option.on {
      background: var(--ion-card-background, var(--ion-background-color, #fff));
      color: var(--ion-color-primary);
      box-shadow: var(--a2a-shadow-sm, 0 1px 2px rgba(0, 0, 0, 0.08));
    }
  `,
})
export class ThemePickerComponent {
  protected readonly theme = inject(ThemeService);
  protected readonly order = ORDER;

  protected iconFor(mode: ThemeMode): string {
    return ICON[mode];
  }

  protected labelFor(mode: ThemeMode): string {
    return LABEL[mode];
  }
}
