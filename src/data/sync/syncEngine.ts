import { TriageRepository } from '../db/triageRepository';
import { TriageApiClient } from '../api/mockTriageApi';
import { TriageRecord } from '../../features/triage/types';

export type SyncEvent =
  | { type: 'sync-start'; recordId: string }
  | { type: 'sync-success'; recordId: string }
  | { type: 'sync-failure'; recordId: string; error: string }
  | { type: 'queue-drained' };

export type SyncListener = (event: SyncEvent) => void;

const MAX_BACKOFF_MS = 30000;

// Pure data-layer service: knows nothing about React, Redux or the screen.
// Drains whatever the repository reports as pending/failed, one record at a
// time, and reports progress via a plain pub/sub so any UI layer can react.
export class SyncEngine {
  private readonly repository: TriageRepository;

  private readonly apiClient: TriageApiClient;

  private readonly listeners = new Set<SyncListener>();

  private readonly lastAttemptAt = new Map<string, number>();

  private isDraining = false;

  constructor(repository: TriageRepository, apiClient: TriageApiClient) {
    this.repository = repository;
    this.apiClient = apiClient;
  }

  subscribe(listener: SyncListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(event: SyncEvent): void {
    this.listeners.forEach((listener) => listener(event));
  }

  private shouldSkip(record: TriageRecord, now: number): boolean {
    const lastAttempt = this.lastAttemptAt.get(record.id);
    if (lastAttempt == null) return false;
    const backoffMs = Math.min(MAX_BACKOFF_MS, 1000 * 2 ** record.syncAttempts);
    return now - lastAttempt < backoffMs;
  }

  async drainQueue(): Promise<void> {
    if (this.isDraining) return;
    this.isDraining = true;

    try {
      const pending = await this.repository.getPending();
      const now = Date.now();

      for (const record of pending) {
        if (this.shouldSkip(record, now)) {
          continue;
        }
        this.lastAttemptAt.set(record.id, now);

        await this.repository.markSyncing(record.id);
        this.emit({ type: 'sync-start', recordId: record.id });

        try {
          await this.apiClient.submitTriageRecord(record);
          await this.repository.markSynced(record.id);
          this.lastAttemptAt.delete(record.id);
          this.emit({ type: 'sync-success', recordId: record.id });
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unknown sync error';
          await this.repository.markFailed(record.id, message);
          this.emit({ type: 'sync-failure', recordId: record.id, error: message });
        }
      }

      this.emit({ type: 'queue-drained' });
    } finally {
      this.isDraining = false;
    }
  }
}
