import * as SQLite from 'expo-sqlite';

const DB_NAME = 'triage.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME).then(async (db) => {
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS triage_records (
          id TEXT PRIMARY KEY NOT NULL,
          patient_name TEXT NOT NULL,
          condition_description TEXT NOT NULL,
          priority INTEGER NOT NULL,
          status TEXT NOT NULL,
          created_at TEXT NOT NULL,
          sync_state TEXT NOT NULL,
          sync_attempts INTEGER NOT NULL DEFAULT 0,
          last_sync_error TEXT
        );
      `);
      return db;
    });
  }
  return dbPromise;
}

// Test-only escape hatch so each test file starts from a clean connection.
export function resetDatabaseHandleForTests(): void {
  dbPromise = null;
}
