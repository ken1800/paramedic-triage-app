import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSelector } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { ConnectivityBanner } from '../components/ConnectivityBanner';
import { TriageForm } from '../features/triage/TriageForm';
import { TriageList } from '../features/triage/TriageList';
import { useTriageController } from '../features/triage/useTriageController';
import { selectIsSyncing, selectPendingCount, selectRecords } from '../features/triage/triageSlice';

export function TriageIntakeScreen() {
  const { submitTriage } = useTriageController();
  const records = useSelector(selectRecords);
  const pendingCount = useSelector(selectPendingCount);
  const isSyncing = useSelector(selectIsSyncing);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Paramedic Triage Intake</Text>
        <ConnectivityBanner pendingCount={pendingCount} isSyncing={isSyncing} />
        <TriageForm onSubmit={submitTriage} />
        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>Records ({records.length})</Text>
        </View>
        <TriageList records={records} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 16,
  },
  listHeader: {
    marginBottom: 10,
  },
  listTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
});
