import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { PriorityBadge } from './PriorityBadge';
import { SyncStatusChip } from './SyncStatusChip';
import { TriageRecord } from './types';

interface Props {
  records: TriageRecord[];
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function TriageListItem({ record }: { record: TriageRecord }) {
  return (
    <View style={styles.item}>
      <View style={styles.itemHeader}>
        <PriorityBadge priority={record.priority} />
        <Text style={styles.time}>{formatTime(record.createdAt)}</Text>
      </View>
      <Text style={styles.patientName}>{record.patientName}</Text>
      <Text style={styles.condition} numberOfLines={2}>
        {record.conditionDescription}
      </Text>
      <View style={styles.itemFooter}>
        <Text style={styles.status}>{record.status}</Text>
        <SyncStatusChip state={record.syncState} />
      </View>
    </View>
  );
}

export function TriageList({ records }: Props) {
  if (records.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>No triage records yet. Submit one above.</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={records}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <TriageListItem record={item} />}
      scrollEnabled={false}
    />
  );
}

const styles = StyleSheet.create({
  item: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 10,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  time: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  patientName: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  condition: {
    color: colors.textSecondary,
    fontSize: 13,
    marginBottom: 10,
  },
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  status: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  empty: {
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 13,
  },
});
