import type { FarmOutcome, FarmScoreBreakdown } from '../engine/scoring.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  acquireRunLock,
  createRunDirectory,
  runDirectoryPath,
} from './run-directory.ts';
import { openRunStore, type RunStoreReader } from './run-store.ts';

export interface RunManagerOptions {
  readonly dataDir: string;
}

export interface CreateRunInput {
  readonly provider: string;
  readonly modelKey: string;
  readonly runId: string;
  readonly seed: string;
  readonly catalogHash: string;
  readonly state: FarmState;
}

export interface OpenedRun {
  readonly directory: string;
  readonly lock: { release(): Promise<void> };
  readonly store: ReturnType<typeof openRunStore>;
}

/** Creates a run directory, acquires its lock, and initializes the store. */
export async function createManagedRun(
  options: RunManagerOptions,
  input: CreateRunInput,
): Promise<OpenedRun> {
  const directory = await createRunDirectory(options.dataDir, {
    provider: input.provider,
    modelKey: input.modelKey,
    runId: input.runId,
  });
  const lock = await acquireRunLock(directory);
  const store = openRunStore(`${directory}/run.sqlite`);
  try {
    store.createRun(
      {
        runId: input.runId,
        seed: input.seed,
        catalogHash: input.catalogHash,
        createdAt: new Date().toISOString(),
        status: 'running',
      },
      input.state,
    );
  } catch (error) {
    store.close();
    await lock.release();
    throw error;
  }
  return { directory, lock, store };
}

/** Opens an existing run read-only (no lock). */
export function inspectRun(
  options: RunManagerOptions,
  identity: { provider: string; modelKey: string; runId: string },
): { directory: string; store: RunStoreReader } {
  const directory = runDirectoryPath(options.dataDir, identity);
  const store = openRunStore(`${directory}/run.sqlite`, { readonly: true });
  return { directory, store };
}

/** Marks a run failed. */
export function markRunFailed(
  store: ReturnType<typeof openRunStore>,
  runId: string,
  outcome: Exclude<FarmOutcome, 'completed' | 'bankrupt'> = 'agent_failure',
): FarmScoreBreakdown {
  const existing = store.readRunScore(runId);
  if (existing !== null) {
    if (existing.outcome !== outcome) {
      throw new Error(`run ${runId} already has outcome ${existing.outcome}`);
    }
    return existing;
  }
  return store.scoreRunAtStop(runId, outcome);
}

/** Marks a run completed. */
export function finishRun(
  store: ReturnType<typeof openRunStore>,
  runId: string,
): FarmScoreBreakdown {
  const existing = store.readRunScore(runId);
  if (existing !== null) {
    if (existing.outcome !== 'completed' && existing.outcome !== 'bankrupt') {
      throw new Error(`run ${runId} already has outcome ${existing.outcome}`);
    }
    return existing;
  }
  return store.scoreRunAtStop(runId);
}
