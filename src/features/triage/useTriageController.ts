import { useCallback, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { v4 as uuidv4 } from 'uuid';
import { triageRepository, syncEngine } from '../../data/container';
import { useConnectivitySync } from '../../data/sync/useConnectivitySync';
import { recordsLoaded, recordUpserted, syncingChanged } from './triageSlice';
import { NewTriageInput, TriageRecord } from './types';
import { AppDispatch } from '../../store/store';

// The only place a UI component needs to reach into to read/write triage
// data. Everything below this hook (repository, sync engine, API client) is
// invisible to TriageForm / TriageList / TriageIntakeScreen.
export function useTriageController() {
  const dispatch = useDispatch<AppDispatch>();

  const reload = useCallback(async () => {
    const records = await triageRepository.getAll();
    dispatch(recordsLoaded(records));
  }, [dispatch]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await triageRepository.init();
      if (!cancelled) await reload();
    })();
    return () => {
      cancelled = true;
    };
  }, [reload]);

  useConnectivitySync(syncEngine, reload);

  useEffect(
    () =>
      syncEngine.subscribe((event) => {
        if (event.type === 'sync-start') dispatch(syncingChanged(true));
        if (event.type === 'queue-drained') dispatch(syncingChanged(false));
      }),
    [dispatch],
  );

  const submitTriage = useCallback(
    async (input: NewTriageInput): Promise<TriageRecord> => {
      const record: TriageRecord = {
        id: uuidv4(),
        ...input,
        createdAt: new Date().toISOString(),
        syncState: 'pending',
        syncAttempts: 0,
        lastSyncError: null,
      };

      // Local persistence happens unconditionally and immediately — this is
      // the offline interception. Submission never blocks on the network.
      await triageRepository.insert(record);
      dispatch(recordUpserted(record));

      // Best-effort immediate sync attempt. If the device is offline this
      // resolves the drained queue with nothing sent; the record simply
      // stays "pending" until connectivity is restored.
      syncEngine.drainQueue().then(reload);

      return record;
    },
    [dispatch, reload],
  );

  return { submitTriage, reload };
}
