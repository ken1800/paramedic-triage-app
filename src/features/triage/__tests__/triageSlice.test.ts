import reducer, {
  recordUpserted,
  recordsLoaded,
  syncingChanged,
  selectPendingCount,
  TriageState,
} from '../triageSlice';
import { TriageRecord } from '../types';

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

describe('triageSlice', () => {
  const initialState: TriageState = { records: [], isSyncing: false };

  it('replaces records on recordsLoaded', () => {
    const records = [makeRecord({ id: 'a' }), makeRecord({ id: 'b' })];
    const state = reducer(initialState, recordsLoaded(records));
    expect(state.records).toEqual(records);
  });

  it('prepends a new record on recordUpserted when the id is unknown', () => {
    const state = reducer(initialState, recordUpserted(makeRecord({ id: 'a' })));
    expect(state.records).toHaveLength(1);
    expect(state.records[0].id).toBe('a');
  });

  it('replaces the existing record in place on recordUpserted when the id matches', () => {
    const stateWithOne = reducer(initialState, recordUpserted(makeRecord({ id: 'a' })));
    const updated = makeRecord({ id: 'a', syncState: 'synced' });

    const state = reducer(stateWithOne, recordUpserted(updated));

    expect(state.records).toHaveLength(1);
    expect(state.records[0].syncState).toBe('synced');
  });

  it('tracks isSyncing', () => {
    const state = reducer(initialState, syncingChanged(true));
    expect(state.isSyncing).toBe(true);
  });

  it('selectPendingCount counts pending, syncing and failed but not synced', () => {
    const state: TriageState = {
      isSyncing: false,
      records: [
        makeRecord({ id: 'a', syncState: 'pending' }),
        makeRecord({ id: 'b', syncState: 'syncing' }),
        makeRecord({ id: 'c', syncState: 'failed' }),
        makeRecord({ id: 'd', syncState: 'synced' }),
      ],
    };

    expect(selectPendingCount({ triage: state })).toBe(3);
  });
});
