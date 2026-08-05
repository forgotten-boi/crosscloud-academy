import { Observable, map, startWith } from 'rxjs';

/**
 * Distinguishes "not resolved yet" from "resolved to nothing".
 *
 * Without this, a detail page cannot tell a slow fetch from a bad id, and both
 * render as a permanent "Loading…" — which is exactly what a stale bookmark
 * pointing at a renamed topic would produce.
 */
export type Loadable<T> =
  | { state: 'loading' }
  | { state: 'loaded'; value: T }
  | { state: 'missing' };

export const LOADING = { state: 'loading' } as const;

export function loadable<T>(source: Observable<T | undefined>): Observable<Loadable<T>> {
  return source.pipe(
    map((value): Loadable<T> =>
      value === undefined ? { state: 'missing' } : { state: 'loaded', value },
    ),
    // Re-emitted per switchMap, so navigating between ids shows loading again
    // rather than the previous item.
    startWith<Loadable<T>>(LOADING),
  );
}
