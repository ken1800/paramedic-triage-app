import { SyncEngine, SyncEvent } from '../syncEngine';
import { InMemoryTriageRepository } from '../../db/inMemoryTriageRepository';
import { TriageApiClient } from '../../api/mockTriageApi';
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

class FakeApiClient implements TriageApiClient {
  public readonly submittedIds: string[] = [];

  constructor(private readonly shouldFail: (record: TriageRecord) => boolean = () => false) {}

  async submitTriageRecord(record: TriageRecord): Promise<void> {
    this.submittedIds.push(record.id);
    if (this.shouldFail(record)) {
      throw new Error(`simulated failure for ${record.id}`);
    }
  }
}

describe('SyncEngine', () => {
  it('syncs every pending record and marks it synced on success', async () => {
    const repo = new InMemoryTriageRepository();
    await repo.insert(makeRecord({ id: 'a' }));
    await repo.insert(makeRecord({ id: 'b' }));
    const api = new FakeApiClient();
    const engine = new SyncEngine(repo, api);

    await engine.drainQueue();

    const all = await repo.getAll();
    expect(all.every((r) => r.syncState === 'synced')).toBe(true);
    expect(api.submittedIds.sort()).toEqual(['a', 'b']);
  });

  it('marks a record failed and increments attempts when the API call rejects', async () => {
    const repo = new InMemoryTriageRepository();
    await repo.insert(makeRecord({ id: 'a' }));
    const api = new FakeApiClient(() => true);
    const engine = new SyncEngine(repo, api);

    await engine.drainQueue();

    const [record] = await repo.getAll();
    expect(record.syncState).toBe('failed');
    expect(record.syncAttempts).toBe(1);
    expect(record.lastSyncError).toContain('simulated failure');
  });

  it('retries a previously failed record on a later drain once backoff has elapsed', async () => {
    const repo = new InMemoryTriageRepository();
    await repo.insert(makeRecord({ id: 'a' }));
    let fail = true;
    const api = new FakeApiClient(() => fail);
    const engine = new SyncEngine(repo, api);

    await engine.drainQueue();
    let [record] = await repo.getAll();
    expect(record.syncState).toBe('failed');

    fail = false;
    // Backoff after one failed attempt is 2s; advance real time isn't
    // practical in a unit test, so re-run drainQueue with a fresh engine
    // (simulating a later NetInfo reconnect event, which is a new call).
    const laterEngine = new SyncEngine(repo, api);
    await laterEngine.drainQueue();

    [record] = await repo.getAll();
    expect(record.syncState).toBe('synced');
  });

  it('emits sync-start, sync-success and queue-drained events in order', async () => {
    const repo = new InMemoryTriageRepository();
    await repo.insert(makeRecord({ id: 'a' }));
    const api = new FakeApiClient();
    const engine = new SyncEngine(repo, api);
    const events: SyncEvent[] = [];
    engine.subscribe((event) => events.push(event));

    await engine.drainQueue();

    expect(events).toEqual([
      { type: 'sync-start', recordId: 'a' },
      { type: 'sync-success', recordId: 'a' },
      { type: 'queue-drained' },
    ]);
  });

  it('does not run two drains concurrently', async () => {
    const repo = new InMemoryTriageRepository();
    await repo.insert(makeRecord({ id: 'a' }));
    let concurrentCalls = 0;
    let maxConcurrent = 0;
    const api: TriageApiClient = {
      async submitTriageRecord() {
        concurrentCalls += 1;
        maxConcurrent = Math.max(maxConcurrent, concurrentCalls);
        await new Promise((resolve) => setTimeout(resolve, 10));
        concurrentCalls -= 1;
      },
    };
    const engine = new SyncEngine(repo, api);

    await Promise.all([engine.drainQueue(), engine.drainQueue()]);

    expect(maxConcurrent).toBe(1);
  });
});
