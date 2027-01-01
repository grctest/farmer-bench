/** Coordinates managed run creation, enumeration, inspection, and archive lifecycle. */
import { access } from 'node:fs/promises';
import { join } from 'node:path';
import { canonicalStringify } from '../core/canonical.ts';
import type { FarmOutcome, FarmScoreBreakdown } from '../engine/scoring.ts';
import { scoreFarmRun } from '../engine/scoring.ts';
import { openingGridSnapshots } from '../engine/spatial/grid-tick.ts';
import type { FarmState } from '../engine/state/types.ts';
import type { ConductProfile } from '../runner/conduct.ts';
import {
  asRunResultRecordView,
  createRunResultRecord,
  createSealedRunResultRecord,
  type ResultProvenance,
  type RunResultIdentity,
  type RunResultRecord,
  type RunUsage,
  writeRunResultRecord,
} from '../runner/results.ts';
import type { StewardshipReport } from '../runner/stewardship.ts';
import { verifyRunArchiveManifest } from './archive.ts';
import { PersistedDataError } from './persisted-json.ts';
import {
  acquireRunLock,
  createRunDirectory,
  formatLockReclaimEvidence,
  legacyLockReclaimDecision,
  type RunLockRecord,
  resultsDirectoryPath,
  runDirectoryPath,
  runResultFilePath,
} from './run-directory.ts';
import { verifyRunManifest } from './run-manifest.ts';
import {
  openRunStore,
  type RunStoreReader,
  type SnapshotMode,
} from './run-store.ts';

/** Structured run manager options exchanged between run manager callers. */
export interface RunManagerOptions {
  readonly dataDir: string;
}

/** Structured create run input exchanged between run manager callers. */
export interface CreateRunInput {
  readonly provider: string;
  readonly modelKey: string;
  readonly runId: string;
  readonly seed: string;
  readonly catalogHash: string;
  readonly state: FarmState;
  /** Loaded catalog bundle used to guard the opening snapshot against embedded references. */
  readonly catalog?: unknown;
  /** Snapshot cadence for this managed run (defaults to per-phase). */
  readonly snapshotMode?: SnapshotMode;
  /** Snapshot retention for this managed run (0 disables pruning). */
  readonly snapshotRetention?: number;
}

/** Structured opened run exchanged between run manager callers. */
export interface OpenedRun {
  readonly directory: string;
  readonly identity: {
    readonly provider: string;
    readonly modelKey: string;
    readonly runId: string;
  };
  readonly lock: { release(): Promise<void> };
  readonly store: ReturnType<typeof openRunStore>;
  /** Idempotently closes the store and releases the lock. */
  close(): Promise<void>;
}

// @lat: [[persistence#Persistence#Manifests and archives]]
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
  let store: ReturnType<typeof openRunStore>;
  try {
    store = openRunStore(`${directory}/run.sqlite`, {
      ...(input.snapshotMode === undefined
        ? {}
        : { snapshotMode: input.snapshotMode }),
      ...(input.snapshotRetention === undefined
        ? {}
        : { snapshotRetention: input.snapshotRetention }),
    });
  } catch (error) {
    await lock.release();
    throw error;
  }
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
      input.catalog,
      openingGridSnapshots(input.state, input.seed),
    );
  } catch (error) {
    let cleanupError: unknown;
    try {
      store.close();
    } catch (cleanupCause) {
      cleanupError = cleanupCause;
    }
    try {
      await lock.release();
    } catch (cleanupCause) {
      if (cleanupError === undefined) cleanupError = cleanupCause;
    }
    if (cleanupError !== undefined) {
      throw new AggregateError(
        [error, cleanupError],
        'Could not initialize or clean up managed run',
      );
    }
    throw error;
  }
  let closed = false;
  let storeClosed = false;
  let lockReleased = false;
  const closeState: { attempt?: Promise<void> } = {};
  const close = async (): Promise<void> => {
    if (closed) return;
    const pending = closeState.attempt;
    if (pending !== undefined) return pending;
    const attempt = (async (): Promise<void> => {
      // The lock guards the run directory while the store is open. Release it
      // only after `store.close()` succeeds; if the store cannot be closed we
      // keep the lock held and reject, so no other process can open a store
      // that is still dirty. A later close() retry re-attempts both steps.
      if (!storeClosed) {
        await store.close();
        storeClosed = true;
      }
      if (!lockReleased) {
        await lock.release();
        lockReleased = true;
      }
      closed = true;
    })();
    // Publish the in-flight attempt so concurrent callers share it. The plain
    // assignment form is rejected by both the floating-promise and
    // assign-in-expression gates, so it is recorded on a holder object.
    Object.assign(closeState, { attempt });
    try {
      await attempt;
    } finally {
      // A failed close keeps the lock held; clearing the slot lets a later
      // call retry both steps.
      if (!closed) delete closeState.attempt;
    }
  };
  return {
    directory,
    identity: {
      provider: input.provider,
      modelKey: input.modelKey,
      runId: input.runId,
    },
    lock,
    store,
    close,
  };
}

export function describeLegacyLockRecovery(lock: RunLockRecord): string {
  const decision = legacyLockReclaimDecision(lock, Date.now());
  return formatLockReclaimEvidence(lock, decision);
}

/** Opens an existing run read-only (no lock). */
export function inspectRun(
  options: RunManagerOptions,
  identity: { provider: string; modelKey: string; runId: string },
  lock?: RunLockRecord,
): {
  directory: string;
  store: RunStoreReader;
  recovery?: string;
} {
  const directory = runDirectoryPath(options.dataDir, identity);
  const store = openRunStore(`${directory}/run.sqlite`, { readonly: true });
  return {
    directory,
    store,
    ...(lock === undefined
      ? {}
      : { recovery: describeLegacyLockRecovery(lock) }),
  };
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

/** Optional non-scoring evidence carried onto a managed run's result card. */
export interface ManagedRunEvidence {
  readonly usage?: RunUsage;
  readonly conduct?: ConductProfile;
  readonly stewardship?: StewardshipReport;
}

/** Completes a managed run and persists its validated score card for the season. */
export async function finishManagedRun(
  options: RunManagerOptions,
  run: OpenedRun,
  seasonId: string,
  provenance?: ResultProvenance,
  evidence?: ManagedRunEvidence,
): Promise<RunResultRecord> {
  validateManagedResultTarget(options, run, seasonId);
  const score = finishRun(run.store, run.identity.runId);
  return persistManagedRunResult(options, run, seasonId, score, {
    ...(provenance === undefined ? {} : { provenance }),
    ...(evidence === undefined ? {} : { evidence }),
  });
}

/** Scores a failed managed run at its committed stop point and persists its score card. */
export async function failManagedRun(
  options: RunManagerOptions,
  run: OpenedRun,
  seasonId: string,
  outcome: Exclude<FarmOutcome, 'completed' | 'bankrupt'> = 'agent_failure',
  provenance?: ResultProvenance,
  evidence?: ManagedRunEvidence,
): Promise<RunResultRecord> {
  validateManagedResultTarget(options, run, seasonId);
  const score = markRunFailed(run.store, run.identity.runId, outcome);
  return persistManagedRunResult(options, run, seasonId, score, {
    exclude: true,
    failureClass: outcome,
    ...(provenance === undefined ? {} : { provenance }),
    ...(evidence === undefined ? {} : { evidence }),
  });
}

/** Rebuilds a missing score card from the persisted score without engine replay. */
export async function reconcileManagedRunResult(
  options: RunManagerOptions,
  identity: RunResultIdentity,
): Promise<RunResultRecord> {
  if (identity.seasonId.length === 0) {
    throw new RangeError('season ID must not be empty');
  }
  resultsDirectoryPath(options.dataDir);
  const directory = runDirectoryPath(options.dataDir, identity);
  const store = openRunStore(`${directory}/run.sqlite`, { readonly: true });
  try {
    const run = store.readRun(identity.runId);
    if (run === null) {
      throw new PersistedDataError(
        'INVALID_PERSISTED_DATA',
        `Run ${identity.runId} has no persisted state to reconcile`,
      );
    }
    const openingState = store.readOpeningState(identity.runId);
    if (openingState === null) {
      throw new PersistedDataError(
        'INVALID_PERSISTED_DATA',
        `Run ${identity.runId} has no immutable opening state to replay`,
      );
    }
    const score = store.readRunScore(identity.runId);
    if (score === null) {
      throw new Error(
        `Run ${identity.runId} has no persisted score to reconcile`,
      );
    }
    // Replay the opening and terminal states instead of republishing a card
    // that is merely arithmetically self-consistent. `parsePersistedScore`
    // cannot tell a doctored but balanced card from a real one.
    const replayed = scoreFarmRun(openingState, run.state, score.outcome);
    if (canonicalStringify(replayed) !== canonicalStringify(score)) {
      throw new PersistedDataError(
        'INVALID_PERSISTED_DATA',
        `Run ${identity.runId} persisted score does not match a replay of its opening and terminal states`,
      );
    }
    // When local evidence exists it must verify too: a rewritten manifest or
    // archive must never be republished as a fresh score card.
    if (await pathExists(join(directory, 'manifest.json'))) {
      const manifestOk = await verifyRunManifest(
        directory,
        identity.runId,
        run.state,
        run.meta.catalogHash,
      );
      if (!manifestOk) {
        throw new PersistedDataError(
          'INVALID_PERSISTED_DATA',
          `Run ${identity.runId} manifest does not verify against its terminal state`,
        );
      }
    }
    if (await pathExists(join(directory, 'archive.json'))) {
      const archiveOk = await verifyRunArchiveManifest(
        directory,
        identity.runId,
      );
      if (!archiveOk) {
        throw new PersistedDataError(
          'INVALID_PERSISTED_DATA',
          `Run ${identity.runId} archive does not verify against its recorded entries`,
        );
      }
    }
    const record = createRunResultRecord(identity, score);
    await writeRunResultRecord(options.dataDir, record);
    return record;
  } finally {
    store.close();
  }
}

/** True when a path exists; used to verify optional local evidence. */
async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

/** Writes managed run result to durable storage as part of run completion. */
async function persistManagedRunResult(
  options: RunManagerOptions,
  run: OpenedRun,
  seasonId: string,
  score: FarmScoreBreakdown,
  flags: {
    readonly exclude?: boolean;
    readonly failureClass?:
      | 'agent_failure'
      | 'provider_failure'
      | 'interrupted';
    readonly provenance?: ResultProvenance;
    readonly evidence?: ManagedRunEvidence;
  } = {},
): Promise<RunResultRecord> {
  const record = createRunResultRecord(
    {
      ...run.identity,
      seasonId,
    },
    score,
    flags.evidence?.conduct,
    flags.evidence?.stewardship,
    flags.evidence?.usage,
    flags.exclude === true ? true : undefined,
    flags.failureClass,
    flags.provenance,
  );
  const published: RunResultRecord =
    flags.provenance === undefined
      ? record
      : asRunResultRecordView(
          createSealedRunResultRecord(record, flags.provenance),
        );
  await writeRunResultRecord(options.dataDir, published);
  return published;
}

/** Rejects invalid managed result target values before downstream processing. */
function validateManagedResultTarget(
  options: RunManagerOptions,
  run: OpenedRun,
  seasonId: string,
): void {
  if (seasonId.length === 0) {
    throw new RangeError('season ID must not be empty');
  }
  resultsDirectoryPath(options.dataDir);
  runResultFilePath(options.dataDir, run.identity);
}
