import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { TriageRecord } from './types';

export interface TriageState {
  records: TriageRecord[];
  isSyncing: boolean;
}

const initialState: TriageState = {
  records: [],
  isSyncing: false,
};

// This slice is a pure UI-state mirror of what's in the repository. It never
// talks to SQLite or the API itself — the useTriageController hook keeps it
// in sync — which is what keeps views decoupled from persistence/sync logic.
const triageSlice = createSlice({
  name: 'triage',
  initialState,
  reducers: {
    recordsLoaded(state, action: PayloadAction<TriageRecord[]>) {
      state.records = action.payload;
    },
    recordUpserted(state, action: PayloadAction<TriageRecord>) {
      const index = state.records.findIndex((r) => r.id === action.payload.id);
      if (index >= 0) {
        state.records[index] = action.payload;
      } else {
        state.records.unshift(action.payload);
      }
    },
    syncingChanged(state, action: PayloadAction<boolean>) {
      state.isSyncing = action.payload;
    },
  },
});

export const { recordsLoaded, recordUpserted, syncingChanged } = triageSlice.actions;
export default triageSlice.reducer;

interface RootStateSlice {
  triage: TriageState;
}

export const selectRecords = (state: RootStateSlice): TriageRecord[] => state.triage.records;

export const selectIsSyncing = (state: RootStateSlice): boolean => state.triage.isSyncing;

export const selectPendingCount = (state: RootStateSlice): number =>
  state.triage.records.filter(
    (r) => r.syncState === 'pending' || r.syncState === 'syncing' || r.syncState === 'failed',
  ).length;
