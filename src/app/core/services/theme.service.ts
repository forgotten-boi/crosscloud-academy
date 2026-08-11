import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';

import { StorageService } from './storage.service';

export type ThemeMode = 'system' | 'light' | 'dark';

const THEME_KEY = 'theme';

/**
 * Light/dark, with a system-following default and a persisted override.
 *
 * Ionic's own palette (background, text, the neutral step colours) only
 * switches via the `ion-palette-dark` class — `dark.class.css` is imported in
 * `global.scss` instead of the media-query variant so an explicit override can
 * win regardless of the OS setting. This service is the single place that
 * decides whether that class is present, and keeps a `data-theme` attribute in
 * sync for the app's own tokens in `variables.scss`.
 *
 * `src/index.html` applies the stored value synchronously before Angular
 * boots, so the first paint already matches; this service takes over from
 * there and reacts to OS changes while in 'system' mode.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly storage = inject(StorageService);
  private readonly document = inject(DOCUMENT);

  private readonly media = this.document.defaultView?.matchMedia?.(
    '(prefers-color-scheme: dark)',
  );

  private readonly systemPrefersDark = signal(this.media?.matches ?? false);

  readonly mode = signal<ThemeMode>(this.storage.read<ThemeMode>(THEME_KEY, 'system'));

  readonly isDark = computed(() =>
    this.mode() === 'system' ? this.systemPrefersDark() : this.mode() === 'dark',
  );

  constructor() {
    this.media?.addEventListener('change', (event) => this.systemPrefersDark.set(event.matches));

    effect(() => {
      const dark = this.isDark();
      const root = this.document.documentElement;
      root.classList.toggle('ion-palette-dark', dark);
      root.dataset['theme'] = dark ? 'dark' : 'light';
    });
  }

  set(mode: ThemeMode): void {
    if (mode === this.mode()) {
      return;
    }
    this.mode.set(mode);
    this.storage.write(THEME_KEY, mode);
  }
}
