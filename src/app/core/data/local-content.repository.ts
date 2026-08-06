import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, shareReplay } from 'rxjs';

import {
  CliCommand,
  ContentManifest,
  Direction,
  Domain,
  GlossaryTerm,
  Playbook,
  SearchFilter,
  SearchIndexEntry,
  SearchResult,
  ServiceMapping,
  Topic,
  TopicSummary,
} from '../models/content.models';
import { ContentRepository } from './content.repository';
import { scoreEntry, toSearchResult, tokenize } from './search-scoring';

const BASE = 'assets/content';

/**
 * Reads the guide from JSON that ships inside the app.
 *
 * It goes through `HttpClient` on purpose rather than `import`ing the JSON:
 * the request/response plumbing, caching and error paths are then identical to
 * the API-backed implementation, so switching between them is a provider
 * change and nothing more. It also keeps the content out of the initial
 * bundle — pages fetch what they need.
 */
@Injectable()
export class LocalContentRepository extends ContentRepository {
  private readonly http = inject(HttpClient);

  /**
   * The corpus is static for the lifetime of the process, so every file is
   * fetched at most once and replayed to later subscribers.
   */
  private readonly cache = new Map<string, Observable<unknown>>();

  getManifest(): Observable<ContentManifest> {
    return this.file<ContentManifest>('manifest.json');
  }

  getDomains(): Observable<Domain[]> {
    return this.file<Domain[]>('domains.json').pipe(
      map((domains) => [...domains].sort((a, b) => a.order - b.order)),
    );
  }

  getDomain(domainId: string): Observable<Domain | undefined> {
    return this.getDomains().pipe(map((domains) => domains.find((d) => d.id === domainId)));
  }

  getServiceMappings(domainId?: string): Observable<ServiceMapping[]> {
    return this.file<ServiceMapping[]>('mappings.json').pipe(
      map((mappings) => (domainId ? mappings.filter((m) => m.domainId === domainId) : mappings)),
    );
  }

  getServiceMapping(id: string): Observable<ServiceMapping | undefined> {
    return this.getServiceMappings().pipe(map((mappings) => mappings.find((m) => m.id === id)));
  }

  getTopics(domainId?: string, direction?: Direction): Observable<TopicSummary[]> {
    return this.file<TopicSummary[]>('topics-index.json').pipe(
      map((topics) =>
        topics.filter(
          (topic) =>
            (!domainId || topic.domainId === domainId) &&
            (!direction || topic.direction === direction),
        ),
      ),
      map((topics) => [...topics].sort((a, b) => a.order - b.order)),
    );
  }

  getTopic(id: string): Observable<Topic | undefined> {
    // One file per topic keeps detail payloads small and mirrors the
    // collection/resource split a REST API would expose.
    return this.file<Topic>(`topics/${id}.json`).pipe(catchError(() => of(undefined)));
  }

  getCliCommands(): Observable<CliCommand[]> {
    return this.file<CliCommand[]>('cli.json');
  }

  getGlossary(): Observable<GlossaryTerm[]> {
    return this.file<GlossaryTerm[]>('glossary.json').pipe(
      map((terms) => [...terms].sort((a, b) => a.term.localeCompare(b.term))),
    );
  }

  getPlaybooks(): Observable<Playbook[]> {
    return this.file<Playbook[]>('playbooks.json');
  }

  getPlaybook(id: string): Observable<Playbook | undefined> {
    return this.getPlaybooks().pipe(map((playbooks) => playbooks.find((p) => p.id === id)));
  }

  search(query: string, filter?: SearchFilter): Observable<SearchResult[]> {
    const tokens = tokenize(query);
    if (tokens.length === 0) {
      return of([]);
    }

    return this.file<SearchIndexEntry[]>('search-index.json').pipe(
      map((entries) => {
        const candidates = entries.filter(
          (entry) =>
            (!filter?.types || filter.types.includes(entry.type)) &&
            (!filter?.domainId || entry.domainId === filter.domainId) &&
            // Direction-neutral entries (mappings, commands, terms) always match.
            (!filter?.direction || !entry.direction || entry.direction === filter.direction),
        );

        const results: SearchResult[] = [];
        for (const entry of candidates) {
          const score = scoreEntry(entry, tokens);
          if (score > 0) {
            results.push(toSearchResult(entry, tokens, score, query));
          }
        }

        results.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
        return filter?.limit ? results.slice(0, filter.limit) : results;
      }),
    );
  }

  private file<T>(path: string): Observable<T> {
    const cached = this.cache.get(path);
    if (cached) {
      return cached as Observable<T>;
    }

    const request = this.http
      .get<T>(`${BASE}/${path}`)
      .pipe(shareReplay({ bufferSize: 1, refCount: false }));
    this.cache.set(path, request);
    return request;
  }
}
