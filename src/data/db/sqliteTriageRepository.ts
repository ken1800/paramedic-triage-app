import { getDatabase } from './database';
import { TriageRepository } from './triageRepository';
import { TriageRecord, TriageStatus, PriorityLevel, SyncState } from '../../features/triage/types';

interface TriageRow {
  id: string;
  patient_name: string;
  condition_description: string;
  priority: number;
  status: string;
  created_at: string;
  sync_state: string;
  sync_attempts: number;
  last_sync_error: string | null;
}

function rowToRecord(row: TriageRow): TriageRecord {
  return {
    id: row.id,
    patientName: row.patient_name,
    conditionDescription: row.condition_description,
    priority: row.priority as PriorityLevel,
    status: row.status as TriageStatus,
    createdAt: row.created_at,
    syncState: row.sync_state as SyncState,
    syncAttempts: row.sync_attempts,
    lastSyncError: row.last_sync_error,
  };
}

export class SqliteTriageRepository implements TriageRepository {
  async init(): Promise<void> {
    await getDatabase();
  }

  async insert(record: TriageRecord): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO triage_records
        (id, patient_name, condition_description, priority, status, created_at, sync_state, sync_attempts, last_sync_error)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      record.id,
      record.patientName,
      record.conditionDescription,
      record.priority,
      record.status,
      record.createdAt,
      record.syncState,
      record.syncAttempts,
      record.lastSyncError,
    );
  }

  async getAll(): Promise<TriageRecord[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<TriageRow>(
      `SELECT * FROM triage_records ORDER BY created_at DESC`,
    );
    return rows.map(rowToRecord);
  }

  async getPending(): Promise<TriageRecord[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<TriageRow>(
      `SELECT * FROM triage_records WHERE sync_state IN ('pending', 'failed') ORDER BY created_at ASC`,
    );
    return rows.map(rowToRecord);
  }

  async markSyncing(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(`UPDATE triage_records SET sync_state = 'syncing' WHERE id = ?`, id);
  }

  async markSynced(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE triage_records SET sync_state = 'synced', last_sync_error = NULL WHERE id = ?`,
      id,
    );
  }

  async markFailed(id: string, error: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE triage_records
       SET sync_state = 'failed', sync_attempts = sync_attempts + 1, last_sync_error = ?
       WHERE id = ?`,
      error,
      id,
    );
  }
}
