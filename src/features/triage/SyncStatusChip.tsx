import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { SyncState } from './types';

interface ChipConfig {
  label: string;
  color: string;
}

const CONFIG: Record<SyncState, ChipConfig> = {
  pending: { label: 'Queued offline', color: colors.textSecondary },
  syncing: { label: 'Syncing…', color: colors.syncing },
  synced: { label: 'Synced', color: colors.online },
  failed: { label: 'Retry pending', color: colors.offline },
};

interface Props {
  state: SyncState;
}

export function SyncStatusChip({ state }: Props) {
  const config = CONFIG[state];
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: config.color }]} />
      <Text style={[styles.label, { color: config.color }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
});
