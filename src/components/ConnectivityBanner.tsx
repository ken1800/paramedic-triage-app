import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNetInfo } from '@react-native-community/netinfo';
import { colors } from '../theme/colors';

interface Props {
  pendingCount: number;
  isSyncing: boolean;
}

export function ConnectivityBanner({ pendingCount, isSyncing }: Props) {
  const netInfo = useNetInfo();
  const isOnline = Boolean(netInfo.isConnected) && netInfo.isInternetReachable !== false;

  let message = 'Online';
  let color = colors.online;

  if (!isOnline) {
    color = colors.offline;
    message =
      pendingCount > 0
        ? `Offline — ${pendingCount} record${pendingCount === 1 ? '' : 's'} saved locally, will sync automatically`
        : 'Offline — new records will be saved locally';
  } else if (isSyncing) {
    color = colors.syncing;
    message = `Online — syncing ${pendingCount} pending record${pendingCount === 1 ? '' : 's'}…`;
  } else if (pendingCount > 0) {
    color = colors.syncing;
    message = `Online — ${pendingCount} record${pendingCount === 1 ? '' : 's'} waiting to sync`;
  }

  return (
    <View style={[styles.banner, { borderColor: color }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 12,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  text: {
    color: colors.textPrimary,
    fontWeight: '600',
    fontSize: 13,
    flex: 1,
  },
});
