import { SqliteTriageRepository } from './db/sqliteTriageRepository';
import { MockTriageApiClient } from './api/mockTriageApi';
import { SyncEngine } from './sync/syncEngine';

// Composition root: the one place that wires a concrete persistence backend
// and API client together. Swapping SQLite for WatermelonDB/MMKV, or the
// mock API for a real HTTP client, only touches this file.
export const triageRepository = new SqliteTriageRepository();

export const triageApiClient = new MockTriageApiClient({ delayMs: 2000, failureRate: 0.3 });

export const syncEngine = new SyncEngine(triageRepository, triageApiClient);
