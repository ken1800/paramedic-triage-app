import { PriorityLevel } from '../features/triage/types';

export const colors = {
  background: '#0B0F14',
  surface: '#161C24',
  surfaceAlt: '#1F2733',
  border: '#2A3441',
  textPrimary: '#F5F7FA',
  textSecondary: '#9AA7B5',
  accent: '#2F80ED',
  offline: '#D32F2F',
  online: '#2E7D32',
  syncing: '#F9A825',
};

interface PriorityColorConfig {
  background: string;
  text: string;
  label: string;
}

export const priorityColors: Record<PriorityLevel, PriorityColorConfig> = {
  1: { background: '#B71C1C', text: '#FFFFFF', label: 'P1 · Critical' },
  2: { background: '#E64A19', text: '#FFFFFF', label: 'P2 · Severe' },
  3: { background: '#F9A825', text: '#1A1A1A', label: 'P3 · Urgent' },
  4: { background: '#7CB342', text: '#1A1A1A', label: 'P4 · Moderate' },
  5: { background: '#2E7D32', text: '#FFFFFF', label: 'P5 · Minor' },
};
