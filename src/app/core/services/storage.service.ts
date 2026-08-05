import { Injectable } from '@angular/core';

/**
 * Thin, synchronous key/value wrapper over `localStorage`.
 *
 * Kept behind a service so it can be swapped for Capacitor Preferences (or a
 * synced backend) without touching callers. It swallows storage failures
 * rather than throwing: private-browsing modes and full quotas should degrade
 * to "bookmarks don't persist", never to a broken page.
 */
@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly prefix = 'a2a:';

  read<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(this.prefix + key);
      return raw === null ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
  }

  write(key: string, value: unknown): void {
    try {
      localStorage.setItem(this.prefix + key, JSON.stringify(value));
    } catch {
      // Storage unavailable — the in-memory signals stay correct for this session.
    }
  }

  remove(key: string): void {
    try {
      localStorage.removeItem(this.prefix + key);
    } catch {
      // See above.
    }
  }
}
