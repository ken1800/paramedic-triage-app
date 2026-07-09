import { TriageRecord } from '../../features/triage/types';

export interface TriageRepository {
  init(): Promise<void>;
  insert(record: TriageRecord): Promise<void>;
  getAll(): Promise<TriageRecord[]>;
  getPending(): Promise<TriageRecord[]>;
  markSyncing(id: string): Promise<void>;
  markSynced(id: string): Promise<void>;
  markFailed(id: string, error: string): Promise<void>;
}
