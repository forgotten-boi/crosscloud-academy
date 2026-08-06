import { Observable } from 'rxjs';

import {
  CliCommand,
  ContentManifest,
  Direction,
  Domain,
  GlossaryTerm,
  Playbook,
  SearchFilter,
  SearchResult,
  ServiceMapping,
  Topic,
  TopicSummary,
} from '../models/content.models';

/**
 * The single seam between the UI and wherever content lives.
 *
 * Used as the DI token as well as the contract: components inject
 * `ContentRepository` and never learn whether the bytes came from the bundle
 * or from a server. Every method is asynchronous even though the current
 * implementation reads files that ship with the app — if these returned plain
 * arrays, swapping in a network-backed implementation would mean rewriting
 * every call site, which is exactly what this abstraction exists to prevent.
 *
 * See `LocalContentRepository` (bundled JSON, the default) and
 * `ApiContentRepository` (remote, selected via `environment.contentSource`).
 */
export abstract class ContentRepository {
  abstract getManifest(): Observable<ContentManifest>;

  abstract getDomains(): Observable<Domain[]>;
  abstract getDomain(domainId: string): Observable<Domain | undefined>;

  abstract getServiceMappings(domainId?: string): Observable<ServiceMapping[]>;
  abstract getServiceMapping(id: string): Observable<ServiceMapping | undefined>;

  /**
   * `direction` narrows to topics written for that journey. Omit it to get
   * every topic regardless of direction.
   */
  abstract getTopics(domainId?: string, direction?: Direction): Observable<TopicSummary[]>;
  abstract getTopic(id: string): Observable<Topic | undefined>;

  abstract getCliCommands(): Observable<CliCommand[]>;
  abstract getGlossary(): Observable<GlossaryTerm[]>;

  abstract getPlaybooks(): Observable<Playbook[]>;
  abstract getPlaybook(id: string): Observable<Playbook | undefined>;

  /**
   * Free-text search across every content type. Kept on the repository rather
   * than in a UI-side service because a server-backed implementation will want
   * to answer this with one request instead of shipping the whole corpus.
   */
  abstract search(query: string, filter?: SearchFilter): Observable<SearchResult[]>;
}
