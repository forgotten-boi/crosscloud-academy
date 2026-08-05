import { Injectable, computed, inject, signal } from '@angular/core';

import { SearchResultType } from '../models/content.models';
import { StorageService } from './storage.service';

export interface BookmarkRef {
  type: SearchResultType;
  id: string;
  title: string;
  subtitle: string;
  savedAt: number;
}

const BOOKMARKS_KEY = 'bookmarks';
const READ_TOPICS_KEY = 'read-topics';
const CHECKED_ITEMS_KEY = 'checked-items';

/**
 * All of the user's own state: what they saved, what they've read, and which
 * checklist boxes they've ticked. Signal-backed so pages re-render on change,
 * and written straight through to storage on every mutation.
 */
@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly storage = inject(StorageService);

  private readonly bookmarksSignal = signal<BookmarkRef[]>(
    this.storage.read<BookmarkRef[]>(BOOKMARKS_KEY, []),
  );
  private readonly readTopicsSignal = signal<string[]>(
    this.storage.read<string[]>(READ_TOPICS_KEY, []),
  );
  private readonly checkedSignal = signal<string[]>(
    this.storage.read<string[]>(CHECKED_ITEMS_KEY, []),
  );

  readonly bookmarks = computed(() =>
    [...this.bookmarksSignal()].sort((a, b) => b.savedAt - a.savedAt),
  );
  readonly bookmarkCount = computed(() => this.bookmarksSignal().length);
  readonly readTopics = this.readTopicsSignal.asReadonly();
  readonly readCount = computed(() => this.readTopicsSignal().length);
  readonly checkedCount = computed(() => this.checkedSignal().length);

  isBookmarked(type: SearchResultType, id: string): boolean {
    return this.bookmarksSignal().some((b) => b.type === type && b.id === id);
  }

  /** Returns the state after toggling, so callers can show the right toast. */
  toggleBookmark(ref: Omit<BookmarkRef, 'savedAt'>): boolean {
    const existing = this.bookmarksSignal();
    const match = existing.find((b) => b.type === ref.type && b.id === ref.id);

    const next = match
      ? existing.filter((b) => !(b.type === ref.type && b.id === ref.id))
      : [...existing, { ...ref, savedAt: Date.now() }];

    this.bookmarksSignal.set(next);
    this.storage.write(BOOKMARKS_KEY, next);
    return !match;
  }

  clearBookmarks(): void {
    this.bookmarksSignal.set([]);
    this.storage.write(BOOKMARKS_KEY, []);
  }

  isTopicRead(topicId: string): boolean {
    return this.readTopicsSignal().includes(topicId);
  }

  markTopicRead(topicId: string): void {
    if (this.isTopicRead(topicId)) {
      return;
    }
    const next = [...this.readTopicsSignal(), topicId];
    this.readTopicsSignal.set(next);
    this.storage.write(READ_TOPICS_KEY, next);
  }

  toggleTopicRead(topicId: string): boolean {
    const isRead = this.isTopicRead(topicId);
    const next = isRead
      ? this.readTopicsSignal().filter((id) => id !== topicId)
      : [...this.readTopicsSignal(), topicId];

    this.readTopicsSignal.set(next);
    this.storage.write(READ_TOPICS_KEY, next);
    return !isRead;
  }

  /**
   * Checklist items are namespaced by the thing they belong to, because the
   * same item id can legitimately appear in more than one playbook.
   */
  isChecked(scope: string, itemId: string): boolean {
    return this.checkedSignal().includes(`${scope}/${itemId}`);
  }

  toggleChecked(scope: string, itemId: string): void {
    const key = `${scope}/${itemId}`;
    const current = this.checkedSignal();
    const next = current.includes(key)
      ? current.filter((k) => k !== key)
      : [...current, key];

    this.checkedSignal.set(next);
    this.storage.write(CHECKED_ITEMS_KEY, next);
  }

  countChecked(scope: string): number {
    return this.checkedSignal().filter((key) => key.startsWith(`${scope}/`)).length;
  }

  resetAll(): void {
    this.bookmarksSignal.set([]);
    this.readTopicsSignal.set([]);
    this.checkedSignal.set([]);
    this.storage.remove(BOOKMARKS_KEY);
    this.storage.remove(READ_TOPICS_KEY);
    this.storage.remove(CHECKED_ITEMS_KEY);
  }
}
