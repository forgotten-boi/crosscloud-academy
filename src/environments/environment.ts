// This file can be replaced during build by using the `fileReplacements` array.
// `ng build` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

export const environment = {
  production: false,

  /**
   * Where the guide's content comes from.
   *   'local' — JSON bundled into the app under `src/assets/content` (offline, the default)
   *   'api'   — an HTTP service speaking the same models, see `ApiContentRepository`
   * This is the only line that has to change to move the guide server-side.
   */
  contentSource: 'local' as 'local' | 'api',

  /** Used only when `contentSource` is 'api'. */
  apiBaseUrl: 'https://example.invalid/api/v1',
};
