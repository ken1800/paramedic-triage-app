import { InMemoryTriageRepository } from '../inMemoryTriageRepository';
import { TriageRecord } from '../../../features/triage/types';

function makeRecord(overrides: Partial<TriageRecord> = {}): TriageRecord {
  return {
    id: overrides.id ?? 'record-1',
    patientName: 'Jane Mwangi',
    conditionDescription: 'Chest trauma',
    priority: 1,
    status: 'Pending',
    createdAt: new Date('2026-07-09T10:00:00.000Z').toISOString(),
    syncState: 'pending',
    syncAttempts: 0,
    lastSyncError: null,
    ...overrides,
  };
}

describe('InMemoryTriageRepository', () => {
  it('persists and returns inserted records', async () => {
    const repo = new InMemoryTriageRepository();
    const record = makeRecord();

    await repo.insert(record);
    const all = await repo.getAll();

    expect(all).toHaveLength(1);
    expect(all[0]).toEqual(record);
  });

  it('only returns pending and failed records from getPending', async () => {
    const repo = new InMemoryTriageRepository();
    await repo.insert(makeRecord({ id: 'a', syncState: 'pending' }));
    await repo.insert(makeRecord({ id: 'b', syncState: 'synced' }));
    await repo.insert(makeRecord({ id: 'c', syncState: 'failed' }));
    await repo.insert(makeRecord({ id: 'd', syncState: 'syncing' }));

    const pending = await repo.getPending();

    expect(pending.map((r) => r.id).sort()).toEqual(['a', 'c']);
  });

  it('transitions sync state correctly through the lifecycle', async () => {
    const repo = new InMemoryTriageRepository();
    await repo.insert(makeRecord({ id: 'a' }));

    await repo.markSyncing('a');
    let [record] = await repo.getAll();
    expect(record.syncState).toBe('syncing');

    await repo.markFailed('a', 'network error');
    [record] = await repo.getAll();
    expect(record.syncState).toBe('failed');
    expect(record.syncAttempts).toBe(1);
    expect(record.lastSyncError).toBe('network error');

    await repo.markSynced('a');
    [record] = await repo.getAll();
    expect(record.syncState).toBe('synced');
    expect(record.lastSyncError).toBeNull();
  });

  it('orders getAll by most recently created first', async () => {
    const repo = new InMemoryTriageRepository();
    await repo.insert(makeRecord({ id: 'older', createdAt: '2026-07-09T09:00:00.000Z' }));
    await repo.insert(makeRecord({ id: 'newer', createdAt: '2026-07-09T11:00:00.000Z' }));

    const all = await repo.getAll();

    expect(all.map((r) => r.id)).toEqual(['newer', 'older']);
  });
});
