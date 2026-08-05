# Azure → AWS: a transition guide for developers

An offline-first Ionic + Angular mobile app that answers two questions for a developer
moving from Azure to AWS: *what is this called over there*, and *what actually changes*.

Everything ships inside the app — no network calls, no accounts, no backend. The content
layer is deliberately built so that a future API can replace the bundled JSON without
touching a single component.

## What's in it

| | |
|---|---|
| **99 service mappings** | Azure ↔ AWS pairings across 12 areas, each rated `direct` / `close` / `partial` / `none` with the key differences and the gotchas |
| **29 deep dives** | Long-form topics with side-by-side code (Azure SDK vs AWS SDK v3), comparison tables, step sequences and checklists |
| **72 CLI translations** | `az …` paired with its `aws …` equivalent, grouped by task |
| **88 glossary terms** | AWS vocabulary with the Azure term it replaces |
| **4 playbooks** | Landing zone, app migration, developer onboarding, production readiness — with checkbox state that persists |
| **Full-text search** | One query across every content type |

Bookmarks, reading progress and checklist ticks are stored on the device.

## Running it

```bash
npm install
npm start            # builds the search index, then ng serve on :4200
npm run build        # production build into ./www
npm run content:index  # regenerate search-index.json + manifest.json
```

> **Use the npm scripts, not `ionic serve` / `ionic build`.** Those invoke the Angular
> CLI directly and skip npm lifecycle scripts, so `search-index.json` would go stale
> silently after a content edit. If you prefer the Ionic CLI, run `npm run content:index`
> first.

Built and verified against the toolchain installed on this machine:

- Node **22.12.0**, npm **10.9.0**
- Ionic CLI **7.2.1**, `@ionic/angular` **8.x**
- Angular **20.3.25** (the version the Ionic `angular-standalone` starter pins — the
  globally installed Angular CLI is 21.1.4, but the project's local CLI is used)
- Capacitor **8.x**

## Mobile

Capacitor is configured (`capacitor.config.ts`, `webDir: www`) but no native project has
been generated. To add one:

```bash
npm run build
npx cap add android      # requires Android Studio + JDK
npx cap sync
npx cap open android
```

iOS needs macOS and Xcode.

## Architecture

### The content seam

Everything the UI renders comes through one abstract class:

```
src/app/core/data/content.repository.ts   <- the contract (also the DI token)
                 local-content.repository.ts   <- bundled JSON, the default
                 api-content.repository.ts     <- HTTP, ready to use
                 content.providers.ts          <- binds one of them
```

Components inject `ContentRepository` and never learn where the bytes came from. Every
method returns an `Observable` even though the local implementation reads files that ship
with the app — if they returned plain arrays, swapping in a network implementation would
mean rewriting every call site, which is exactly what this abstraction exists to prevent.

**To move the content server-side**, change one line in `src/environments/environment.ts`:

```ts
contentSource: 'api',
apiBaseUrl: 'https://your-service/api/v1',
```

`ApiContentRepository` expects these endpoints, all returning the models in
`core/models/content.models.ts`:

```
GET /manifest            GET /domains          GET /domains/:id
GET /mappings?domainId=  GET /mappings/:id
GET /topics?domainId=    GET /topics/:id
GET /cli                 GET /glossary
GET /playbooks           GET /playbooks/:id
GET /search?q=&type=&domainId=&limit=
```

The bundled JSON already mirrors that shape — `assets/content/topics-index.json` is the
list endpoint and `assets/content/topics/<id>.json` is the resource endpoint — so a
server can be backed by the same files.

Search sits on the repository rather than in a UI service on purpose: a server-backed
implementation answers it with one request instead of shipping the whole corpus.

### Data-driven rendering

A topic is a list of typed blocks (`prose`, `compare`, `code`, `steps`, `callout`,
`table`, `checklist`, `links`) — a discriminated union in
`core/models/content.models.ts`. `shared/topic-section.component.ts` renders all of them.

That means **adding content is a JSON file, not a component**. All 29 deep dives share one
page and one route. A new block type is one case in that switch and nothing else.

### Content authoring

```
src/assets/content/
  domains.json          12 areas
  mappings.json         99 service pairings
  topics-index.json     topic list (summaries only)
  topics/<id>.json      one file per deep dive
  cli.json  glossary.json  playbooks.json
  search-index.json     generated — do not edit
  manifest.json         generated — do not edit
```

`tools/build-content-index.mjs` flattens the corpus into a search index **and validates
it**, failing the build on a dangling reference:

- a topic in the index with no file, or a file not in the index
- a mapping pointing at a topic that does not exist
- a `related` link to an unknown topic
- anything referencing an unknown domain

It runs automatically via `prebuild`, so a broken cross-reference cannot reach a
production build.

### Layout

```
src/app/
  core/
    models/content.models.ts     all content types
    data/                        repository, implementations, search scoring
    services/                    storage + progress (bookmarks, read state, checklists)
    icons.ts                     ionicons registration (standalone needs this explicitly)
  shared/
    topic-section.component.ts   renders every block type
    code-block.component.ts      cloud-tabbed samples with copy
    mapping-card.component.ts  topic-card.component.ts  rich-text.pipe.ts
  pages/
    tabs/ home/ domains/ domain/ map/ mapping/ topic/
    toolkit/ cli/ glossary/ playbook/ saved/ search/
```

Tabs hold the browsing surfaces; detail pages sit outside them so a topic opens
full-screen with a back button regardless of which tab linked to it. Route params arrive
as component inputs via `withComponentInputBinding()`.

## Content conventions

- **No pricing figures, quota numbers or region counts.** Those go stale fastest and are
  the most likely thing to be flatly wrong. Where cost matters the guide names the *line
  item* and what causes it, and tells you to check current rates.
- Code samples target the **AWS SDK for JavaScript v3** and current `@azure/*` idioms.
- Equivalence ratings are deliberate signal: `partial` and `none` mark the places where
  the usual one-line comparison table misleads (Cosmos DB → DynamoDB, App Service →
  "pick one of four", Application Insights → assemble it yourself).

## Known limitations

- Content is authored, not generated — it reflects the state of both platforms as
  written and will need review as services change.
- No native project is checked in; `npx cap add android` is a prerequisite for a device
  build.
- The scaffold's Karma/Jasmine test setup is present but unused — there are no unit tests.
