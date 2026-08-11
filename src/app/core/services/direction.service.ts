import { Injectable, computed, inject, signal } from '@angular/core';

import { Cloud, Direction } from '../models/content.models';
import { StorageService } from './storage.service';

const DIRECTION_KEY = 'direction';

/**
 * Which way the reader is travelling.
 *
 * Service pairings are symmetric — Blob Storage and S3 are the same two things
 * whichever side you start on — so one catalogue serves both journeys. What
 * flips is presentation order and framing, and every surface that shows an
 * Azure/AWS pair reads `source` and `target` from here rather than hardcoding
 * which cloud comes first.
 */
@Injectable({ providedIn: 'root' })
export class DirectionService {
  private readonly storage = inject(StorageService);

  private readonly value = signal<Direction>(
    this.storage.read<Direction>(DIRECTION_KEY, 'azure-to-aws'),
  );

  readonly direction = this.value.asReadonly();

  /** The cloud the reader is coming from. */
  readonly source = computed<Cloud>(() =>
    this.value() === 'azure-to-aws' ? 'azure' : 'aws',
  );

  /** The cloud the reader is moving to — the one they need explaining. */
  readonly target = computed<Cloud>(() =>
    this.value() === 'azure-to-aws' ? 'aws' : 'azure',
  );

  readonly sourceLabel = computed(() => (this.source() === 'azure' ? 'Azure' : 'AWS'));
  readonly targetLabel = computed(() => (this.target() === 'azure' ? 'Azure' : 'AWS'));

  readonly title = computed(() => `${this.sourceLabel()} → ${this.targetLabel()}`);

  readonly isReversed = computed(() => this.value() === 'aws-to-azure');

  set(direction: Direction): void {
    if (direction === this.value()) {
      return;
    }
    this.value.set(direction);
    this.storage.write(DIRECTION_KEY, direction);
  }

  toggle(): void {
    this.set(this.value() === 'azure-to-aws' ? 'aws-to-azure' : 'azure-to-aws');
  }
}
