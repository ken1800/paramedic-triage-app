import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { priorityColors } from '../../theme/colors';
import { PriorityLevel } from './types';

interface Props {
  priority: PriorityLevel;
}

export function PriorityBadge({ priority }: Props) {
  const config = priorityColors[priority];
  return (
    <View style={[styles.badge, { backgroundColor: config.background }]}>
      <Text style={[styles.text, { color: config.text }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  text: {
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 0.3,
  },
});
