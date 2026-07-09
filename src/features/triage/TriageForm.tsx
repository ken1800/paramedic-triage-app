import React from 'react';
import { Formik, FormikHelpers } from 'formik';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, priorityColors } from '../../theme/colors';
import { triageFormSchema } from './validation';
import { NewTriageInput, PriorityLevel, TriageStatus } from './types';

interface Props {
  onSubmit: (values: NewTriageInput) => Promise<unknown>;
}

const PRIORITIES: PriorityLevel[] = [1, 2, 3, 4, 5];
const STATUSES: TriageStatus[] = ['Pending', 'In-Transit'];

const EMPTY_VALUES: NewTriageInput = {
  patientName: '',
  conditionDescription: '',
  priority: undefined as unknown as PriorityLevel,
  status: 'Pending',
};

export function TriageForm({ onSubmit }: Props) {
  async function handleFormSubmit(values: NewTriageInput, helpers: FormikHelpers<NewTriageInput>) {
    await onSubmit(values);
    helpers.resetForm({ values: EMPTY_VALUES });
  }

  return (
    <Formik<NewTriageInput>
      initialValues={EMPTY_VALUES}
      validationSchema={triageFormSchema}
      onSubmit={handleFormSubmit}
    >
      {({ values, errors, touched, handleChange, handleBlur, setFieldValue, handleSubmit, isSubmitting }) => (
        <View style={styles.form}>
          <Text style={styles.sectionTitle}>New Triage Record</Text>

          <Text style={styles.label}>Patient Name</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Jane Mwangi"
            placeholderTextColor={colors.textSecondary}
            value={values.patientName}
            onChangeText={handleChange('patientName')}
            onBlur={handleBlur('patientName')}
            returnKeyType="next"
            autoCapitalize="words"
          />
          {touched.patientName && errors.patientName ? (
            <Text style={styles.error}>{errors.patientName}</Text>
          ) : null}

          <Text style={styles.label}>Condition Description</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="e.g. Chest trauma, difficulty breathing"
            placeholderTextColor={colors.textSecondary}
            value={values.conditionDescription}
            onChangeText={handleChange('conditionDescription')}
            onBlur={handleBlur('conditionDescription')}
            multiline
            numberOfLines={3}
          />
          {touched.conditionDescription && errors.conditionDescription ? (
            <Text style={styles.error}>{errors.conditionDescription}</Text>
          ) : null}

          <Text style={styles.label}>Priority Level</Text>
          <View style={styles.priorityRow}>
            {PRIORITIES.map((level) => {
              const selected = values.priority === level;
              const config = priorityColors[level];
              return (
                <Pressable
                  key={level}
                  onPress={() => setFieldValue('priority', level)}
                  style={[
                    styles.priorityButton,
                    { borderColor: config.background },
                    selected && { backgroundColor: config.background },
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`Priority ${level}`}
                >
                  <Text
                    style={[
                      styles.priorityButtonText,
                      { color: selected ? config.text : config.background },
                    ]}
                  >
                    {level}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {touched.priority && errors.priority ? <Text style={styles.error}>{errors.priority}</Text> : null}

          <Text style={styles.label}>Status</Text>
          <View style={styles.statusRow}>
            {STATUSES.map((status) => {
              const selected = values.status === status;
              return (
                <Pressable
                  key={status}
                  onPress={() => setFieldValue('status', status)}
                  style={[styles.statusButton, selected && styles.statusButtonSelected]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Text style={[styles.statusButtonText, selected && styles.statusButtonTextSelected]}>
                    {status}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
            onPress={() => handleSubmit()}
            disabled={isSubmitting}
            accessibilityRole="button"
          >
            <Text style={styles.submitButtonText}>
              {isSubmitting ? 'Saving…' : 'Submit Triage Record'}
            </Text>
          </Pressable>
        </View>
      )}
    </Formik>
  );
}

const styles = StyleSheet.create({
  form: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.textPrimary,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  multiline: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  error: {
    color: colors.offline,
    fontSize: 12,
    marginTop: 4,
    fontWeight: '600',
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityButton: {
    flex: 1,
    borderWidth: 2,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  priorityButtonText: {
    fontWeight: '800',
    fontSize: 16,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statusButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
  },
  statusButtonSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accent,
  },
  statusButtonText: {
    color: colors.textPrimary,
    fontWeight: '600',
    fontSize: 14,
  },
  statusButtonTextSelected: {
    color: '#FFFFFF',
  },
  submitButton: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 18,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
