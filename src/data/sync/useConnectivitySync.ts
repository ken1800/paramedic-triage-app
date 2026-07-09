import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { SyncEngine } from './syncEngine';

function isUsableConnection(state: NetInfoState): boolean {
  return Boolean(state.isConnected) && state.isInternetReachable !== false;
}

// Wires the platform's connectivity + lifecycle signals to the SyncEngine.
// - Fires drainQueue() the moment the device transitions from offline -> online.
// - Re-checks connectivity whenever the app returns to the foreground, so a
//   sync that would otherwise wait for the next NetInfo event isn't stalled
//   by the app having been backgrounded when connectivity actually returned.
// - Notifies onQueueChanged whenever the engine makes progress, so the caller
//   can refresh whatever list/state it renders from the repository.
export function useConnectivitySync(syncEngine: SyncEngine, onQueueChanged: () => void): void {
  const wasOfflineRef = useRef(true);
  const onQueueChangedRef = useRef(onQueueChanged);

  useEffect(() => {
    onQueueChangedRef.current = onQueueChanged;
  }, [onQueueChanged]);

  useEffect(() => {
    const unsubscribeSync = syncEngine.subscribe((event) => {
      if (
        event.type === 'sync-success' ||
        event.type === 'sync-failure' ||
        event.type === 'queue-drained'
      ) {
        onQueueChangedRef.current();
      }
    });

    const unsubscribeNet = NetInfo.addEventListener((state) => {
      const online = isUsableConnection(state);
      if (online && wasOfflineRef.current) {
        syncEngine.drainQueue();
      }
      wasOfflineRef.current = !online;
    });

    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (nextState !== 'active') return;
      NetInfo.fetch().then((state) => {
        if (isUsableConnection(state)) {
          syncEngine.drainQueue();
        }
      });
    };
    const appStateSub = AppState.addEventListener('change', handleAppStateChange);

    NetInfo.fetch().then((state) => {
      const online = isUsableConnection(state);
      wasOfflineRef.current = !online;
      if (online) {
        syncEngine.drainQueue();
      }
    });

    return () => {
      unsubscribeSync();
      unsubscribeNet();
      appStateSub.remove();
    };
  }, [syncEngine]);
}
