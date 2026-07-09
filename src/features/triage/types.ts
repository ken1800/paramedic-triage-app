export type PriorityLevel = 1 | 2 | 3 | 4 | 5;

export type TriageStatus = 'Pending' | 'In-Transit';

export type SyncState = 'pending' | 'syncing' | 'synced' | 'failed';

export interface TriageRecord {
  id: string;
  patientName: string;
  conditionDescription: string;
  priority: PriorityLevel;
  status: TriageStatus;
  createdAt: string;
  syncState: SyncState;
  syncAttempts: number;
  lastSyncError: string | null;
}

export type NewTriageInput = Pick<
  TriageRecord,
  'patientName' | 'conditionDescription' | 'priority' | 'status'
>;
