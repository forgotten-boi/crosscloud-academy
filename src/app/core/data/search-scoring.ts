import { SearchIndexEntry, SearchResult } from '../models/content.models';
import { routeForResult } from './search-routing';

const SNIPPET_RADIUS = 90;

export function tokenize(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9+.#-]+/i)
    .map((token) => token.trim())
    .filter((token) => token.length > 1);
}

/**
 * Deliberately simple: field-weighted substring matching over a prebuilt
 * index. Good enough for a corpus this size, no extra dependency, and the
 * whole thing is replaced by a server query the day the API lands.
 */
export function scoreEntry(entry: SearchIndexEntry, tokens: string[]): number {
  const title = entry.title.toLowerCase();
  const subtitle = entry.subtitle.toLowerCase();
  const text = entry.text.toLowerCase();

  let score = 0;
  for (const token of tokens) {
    let matched = false;

    if (title.includes(token)) {
      score += title.startsWith(token) ? 14 : 10;
      matched = true;
    }
    if (subtitle.includes(token)) {
      score += 5;
      matched = true;
    }

    const occurrences = countOccurrences(text, token);
    if (occurrences > 0) {
      score += Math.min(occurrences, 6);
      matched = true;
    }

    // Every token has to appear somewhere: an AND search keeps multi-word
    // queries like "managed identity lambda" from drowning in noise.
    if (!matched) {
      return 0;
    }
  }

  return score;
}

export function buildSnippet(entry: SearchIndexEntry, tokens: string[]): string {
  const text = entry.text;
  const haystack = text.toLowerCase();

  let index = -1;
  for (const token of tokens) {
    const found = haystack.indexOf(token);
    if (found >= 0 && (index < 0 || found < index)) {
      index = found;
    }
  }
  if (index < 0) {
    return text.slice(0, SNIPPET_RADIUS * 2).trim();
  }

  const start = Math.max(0, index - SNIPPET_RADIUS);
  const end = Math.min(text.length, index + SNIPPET_RADIUS);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < text.length ? '…' : '';
  return `${prefix}${text.slice(start, end).trim()}${suffix}`;
}

export function toSearchResult(
  entry: SearchIndexEntry,
  tokens: string[],
  score: number,
  query: string,
): SearchResult {
  const { route, queryParams } = routeForResult(entry.type, entry.id, query);
  return {
    id: entry.id,
    type: entry.type,
    title: entry.title,
    subtitle: entry.subtitle,
    snippet: buildSnippet(entry, tokens),
    route,
    queryParams,
    domainId: entry.domainId,
    score,
  };
}

function countOccurrences(haystack: string, needle: string): number {
  let count = 0;
  let position = haystack.indexOf(needle);
  while (position >= 0) {
    count += 1;
    position = haystack.indexOf(needle, position + needle.length);
  }
  return count;
}
