import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of, shareReplay } from 'rxjs';

import { environment } from '../../../environments/environment';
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
import { ContentRepository } from './content.repository';

/**
 * Server-backed content, for when the guide is edited outside the app.
 *
 * Nothing in the UI changes to use this: flip `environment.contentSource` to
 * `'api'`, point `apiBaseUrl` at the service, and the same components render
 * the same models. Filtering and search move server-side, which is the whole
 * point of having put them behind the repository in the first place.
 *
 * Expected endpoints (all returning the models in `content.models.ts`):
 *   GET /manifest            GET /domains          GET /domains/:id
 *   GET /mappings?domainId=  GET /mappings/:id
 *   GET /topics?domainId=    GET /topics/:id
 *   GET /cli                 GET /glossary
 *   GET /playbooks           GET /playbooks/:id
 *   GET /search?q=&type=&domainId=&limit=
 */
@Injectable()
export class ApiContentRepository extends ContentRepository {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/$/, '');

  /** Reference data changes rarely, so the same replay cache applies here. */
  private readonly cache = new Map<string, Observable<unknown>>();

  getManifest(): Observable<ContentManifest> {
    return this.cached('manifest', () => this.http.get<ContentManifest>(`${this.baseUrl}/manifest`));
  }

  getDomains(): Observable<Domain[]> {
    return this.cached('domains', () => this.http.get<Domain[]>(`${this.baseUrl}/domains`));
  }

  getDomain(domainId: string): Observable<Domain | undefined> {
    return this.http
      .get<Domain>(`${this.baseUrl}/domains/${encodeURIComponent(domainId)}`)
      .pipe(catchError(() => of(undefined)));
  }

  getServiceMappings(domainId?: string): Observable<ServiceMapping[]> {
    const params = domainId ? new HttpParams().set('domainId', domainId) : undefined;
    return this.http.get<ServiceMapping[]>(`${this.baseUrl}/mappings`, { params });
  }

  getServiceMapping(id: string): Observable<ServiceMapping | undefined> {
    return this.http
      .get<ServiceMapping>(`${this.baseUrl}/mappings/${encodeURIComponent(id)}`)
      .pipe(catchError(() => of(undefined)));
  }

  getTopics(domainId?: string, direction?: Direction): Observable<TopicSummary[]> {
    let params = new HttpParams();
    if (domainId) {
      params = params.set('domainId', domainId);
    }
    if (direction) {
      params = params.set('direction', direction);
    }
    return this.http.get<TopicSummary[]>(`${this.baseUrl}/topics`, { params });
  }

  getTopic(id: string): Observable<Topic | undefined> {
    return this.http
      .get<Topic>(`${this.baseUrl}/topics/${encodeURIComponent(id)}`)
      .pipe(catchError(() => of(undefined)));
  }

  getCliCommands(): Observable<CliCommand[]> {
    return this.cached('cli', () => this.http.get<CliCommand[]>(`${this.baseUrl}/cli`));
  }

  getGlossary(): Observable<GlossaryTerm[]> {
    return this.cached('glossary', () => this.http.get<GlossaryTerm[]>(`${this.baseUrl}/glossary`));
  }

  getPlaybooks(): Observable<Playbook[]> {
    return this.cached('playbooks', () => this.http.get<Playbook[]>(`${this.baseUrl}/playbooks`));
  }

  getPlaybook(id: string): Observable<Playbook | undefined> {
    return this.http
      .get<Playbook>(`${this.baseUrl}/playbooks/${encodeURIComponent(id)}`)
      .pipe(catchError(() => of(undefined)));
  }

  search(query: string, filter?: SearchFilter): Observable<SearchResult[]> {
    if (!query.trim()) {
      return of([]);
    }

    let params = new HttpParams().set('q', query);
    if (filter?.domainId) {
      params = params.set('domainId', filter.domainId);
    }
    if (filter?.direction) {
      params = params.set('direction', filter.direction);
    }
    if (filter?.limit) {
      params = params.set('limit', String(filter.limit));
    }
    for (const type of filter?.types ?? []) {
      params = params.append('type', type);
    }

    return this.http
      .get<SearchResult[]>(`${this.baseUrl}/search`, { params })
      .pipe(catchError(() => of([])));
  }

  private cached<T>(key: string, request: () => Observable<T>): Observable<T> {
    const hit = this.cache.get(key);
    if (hit) {
      return hit as Observable<T>;
    }
    const stream = request().pipe(shareReplay({ bufferSize: 1, refCount: false }));
    this.cache.set(key, stream);
    return stream;
  }
}
