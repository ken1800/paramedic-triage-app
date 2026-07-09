import { TriageRepository } from './triageRepository';
import { TriageRecord } from '../../features/triage/types';

// Swappable in-memory implementation of TriageRepository. Used in unit tests
// (no native SQLite binding available under Jest) and doubles as a reference
// for how easily the persistence backend can be swapped (e.g. WatermelonDB, MMKV).
export class InMemoryTriageRepository implements TriageRepository {
  private records = new Map<string, TriageRecord>();

  async init(): Promise<void> {
    // no-op
  }

  async insert(record: TriageRecord): Promise<void> {
    this.records.set(record.id, { ...record });
  }

  async getAll(): Promise<TriageRecord[]> {
    return Array.from(this.records.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
  }

  async getPending(): Promise<TriageRecord[]> {
    return Array.from(this.records.values())
      .filter((r) => r.syncState === 'pending' || r.syncState === 'failed')
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async markSyncing(id: string): Promise<void> {
    const record = this.records.get(id);
    if (record) record.syncState = 'syncing';
  }

  async markSynced(id: string): Promise<void> {
    const record = this.records.get(id);
    if (record) {
      record.syncState = 'synced';
      record.lastSyncError = null;
    }
  }

  async markFailed(id: string, error: string): Promise<void> {
    const record = this.records.get(id);
    if (record) {
      record.syncState = 'failed';
      record.syncAttempts += 1;
      record.lastSyncError = error;
    }
  }
}
