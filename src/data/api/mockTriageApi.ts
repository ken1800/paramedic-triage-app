import { TriageRecord } from '../../features/triage/types';

export interface TriageApiClient {
  submitTriageRecord(record: TriageRecord): Promise<void>;
}

interface MockTriageApiOptions {
  /** Simulated network latency for POST /api/v1/triage. */
  delayMs?: number;
  /** Probability (0..1) that a given submission fails, to exercise the retry path. */
  failureRate?: number;
}

// Stands in for a real backend. Simulates POST /api/v1/triage with an
// artificial delay and a random failure rate so the sync queue's retry
// behaviour can be proven without a live server.
export class MockTriageApiClient implements TriageApiClient {
  private readonly delayMs: number;

  private readonly failureRate: number;

  constructor(options: MockTriageApiOptions = {}) {
    this.delayMs = options.delayMs ?? 2000;
    this.failureRate = options.failureRate ?? 0.3;
  }

  async submitTriageRecord(record: TriageRecord): Promise<void> {
    await new Promise((resolve) => {
      setTimeout(resolve, this.delayMs);
    });

    if (Math.random() < this.failureRate) {
      throw new Error(`Simulated network failure while syncing record ${record.id}`);
    }
  }
}
