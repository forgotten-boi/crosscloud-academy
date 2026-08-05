import { SearchResultType } from '../models/content.models';

/**
 * Maps a content id to the route that displays it. Lives next to the
 * repositories rather than in the JSON so the content payloads stay free of
 * anything URL-shaped — a server implementation returns ids and types, and the
 * app decides where those live.
 */
export function routeForResult(
  type: SearchResultType,
  id: string,
  query?: string,
): { route: string[]; queryParams?: Record<string, string> } {
  switch (type) {
    case 'topic':
      return { route: ['/topic', id] };
    case 'mapping':
      return { route: ['/mapping', id] };
    case 'playbook':
      return { route: ['/playbook', id] };
    case 'cli':
      return { route: ['/cli'], queryParams: query ? { q: query } : undefined };
    case 'glossary':
      return { route: ['/glossary'], queryParams: query ? { q: query } : undefined };
  }
}
