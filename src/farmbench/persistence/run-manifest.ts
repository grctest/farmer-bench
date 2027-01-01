/** Reads, validates, and writes versioned metadata manifests for persisted runs. */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { UnknownRecord } from 'type-fest';
import {
  absoluteRunDay,
  calendarDateFromRunDay,
  DAYS_PER_CROP_YEAR,
} from '../core/calendar.ts';
import { canonicalHash } from '../core/canonical.ts';
import { PHASE_WINDOWS } from '../engine/clock.ts';
import {
  assertStateInvariants,
  crossCollectionIdCollisions,
  stateUniquenessChecks,
} from '../engine/state/invariants.ts';
import type {
  DifficultyTier,
  FarmState,
  LivestockDetail,
  PerturbationProfileId,
  SpatialCellM,
} from '../engine/state/types.ts';
import type { ObservabilityLevel } from '../runner/observability.ts';
import type { RunProvenance } from '../runner/run-provenance.ts';
import { runProvenanceFromState } from '../runner/run-provenance.ts';
import type { Stance } from '../runner/stance.ts';
import { writeFileAtomic } from './atomic-write.ts';
import { decodeJsonArtifact, PersistedDataError } from './persisted-json.ts';

/** Structured run manifest exchanged between run manifest callers. */
export interface RunManifest {
  readonly runId: string;
  readonly stateHash: string;
  readonly catalogHash: string;
  /** Register digest the run's tagged constants came from, when known. */
  readonly catalogProvenanceHash?: string;
  /** ISO timestamp derived from the run clock; legacy manifests hold a wall-clock value. */
  readonly createdAt: string;
  /** Explicit run-mode provenance; legacy manifests may omit these fields. */
  readonly rulesetId?: string;
  readonly difficulty?: DifficultyTier;
  readonly observabilityLevel?: ObservabilityLevel;
  readonly perturbationProfile?: PerturbationProfileId;
  readonly spatialCellM?: SpatialCellM;
  readonly spatialZonesEnabled?: boolean;
  readonly spatialGridEnabled?: boolean;
  readonly livestockDetail?: LivestockDetail;
  readonly stance?: Stance;
  readonly inspectionProbability?: number;
  /** Total run horizon in crop days, when the driver knows it (multi-year scripted runs). */
  readonly horizonDays?: number;
  /** Persisted id-uniqueness audit so settlement evidence carries the check. */
  readonly idUniqueness?: {
    readonly collections: number;
    readonly unique: boolean;
    readonly duplicateCollections: readonly string[];
    readonly crossCollectionCollisions: readonly string[];
  };
}

/** Shape-checks a decoded run manifest before provenance comparison. */
function isRunManifest(value: unknown): value is RunManifest {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const record = value as UnknownRecord;
  return (
    typeof record['runId'] === 'string' &&
    typeof record['stateHash'] === 'string' &&
    typeof record['catalogHash'] === 'string' &&
    (record['catalogProvenanceHash'] === undefined ||
      typeof record['catalogProvenanceHash'] === 'string') &&
    typeof record['createdAt'] === 'string' &&
    (record['rulesetId'] === undefined ||
      typeof record['rulesetId'] === 'string') &&
    (record['difficulty'] === undefined ||
      typeof record['difficulty'] === 'string') &&
    (record['observabilityLevel'] === undefined ||
      typeof record['observabilityLevel'] === 'string') &&
    (record['perturbationProfile'] === undefined ||
      typeof record['perturbationProfile'] === 'string') &&
    (record['spatialCellM'] === undefined ||
      record['spatialCellM'] === 1 ||
      record['spatialCellM'] === 5 ||
      record['spatialCellM'] === 10) &&
    (record['spatialZonesEnabled'] === undefined ||
      typeof record['spatialZonesEnabled'] === 'boolean') &&
    (record['spatialGridEnabled'] === undefined ||
      typeof record['spatialGridEnabled'] === 'boolean') &&
    (record['livestockDetail'] === undefined ||
      typeof record['livestockDetail'] === 'string') &&
    (record['stance'] === undefined || typeof record['stance'] === 'string') &&
    (record['inspectionProbability'] === undefined ||
      typeof record['inspectionProbability'] === 'number') &&
    (record['horizonDays'] === undefined ||
      (typeof record['horizonDays'] === 'number' &&
        Number.isSafeInteger(record['horizonDays']) &&
        record['horizonDays'] > 0))
  );
}

/** Calendar year the run clock's year index zero maps to (see observation dates). */
const MANIFEST_REFERENCE_YEAR = 2026;

// @lat: [[persistence#Persistence#Manifests and archives]]
/**
 * Clock-derived ISO timestamp for a manifest: `YYYY-MM-DDTHH:00:00.000Z`. The
 * date comes from the persisted run clock through the same fixed calendar and
 * reference year as the observation surface, with the crop year's January and
 * February falling in the following calendar year, and the hour from the
 * opening phase window, so identical states write identical bytes.
 */
export function manifestTimestampFromClock(state: FarmState): string {
  const { clock } = state;
  const absoluteDay = absoluteRunDay(clock.yearIndex, clock.day);
  const date = calendarDateFromRunDay((absoluteDay % DAYS_PER_CROP_YEAR) + 1);
  const hour = PHASE_WINDOWS[clock.phase].startHour;
  const calendarYear =
    MANIFEST_REFERENCE_YEAR +
    Math.floor(absoluteDay / DAYS_PER_CROP_YEAR) +
    (date.month < 3 ? 1 : 0);
  return `${calendarYear}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}T${String(hour).padStart(2, '0')}:00:00.000Z`;
}

/** Writes a manifest with the current state hash and clock-derived timestamp. */
export async function writeRunManifest(
  runDirectory: string,
  runId: string,
  state: FarmState,
  catalogHash: string,
  options: {
    readonly provenance?: RunProvenance;
    readonly catalogProvenanceHash?: string;
    readonly stance?: Stance;
    readonly inspectionProbability?: number;
    readonly horizonDays?: number;
  } = {},
): Promise<void> {
  const provenance = options.provenance ?? runProvenanceFromState(state);
  const spatialCellM = state.runConfig?.spatial?.cellM;
  const spatialZonesEnabled = state.runConfig?.spatial?.zonesEnabled;
  const spatialGridEnabled = state.runConfig?.spatial?.gridEnabled;
  const livestockDetail = state.runConfig?.livestock?.detail;
  const uniquenessChecks = stateUniquenessChecks(state);
  const duplicateCollections = uniquenessChecks
    .filter((row) => !row.unique)
    .map((row) => row.collection);
  const crossCollectionCollisions = crossCollectionIdCollisions(state);
  const manifest = {
    runId,
    stateHash: canonicalHash(state),
    catalogHash,
    ...(options.catalogProvenanceHash === undefined
      ? {}
      : { catalogProvenanceHash: options.catalogProvenanceHash }),
    createdAt: manifestTimestampFromClock(state),
    rulesetId: 'realism_v1',
    difficulty: provenance.difficulty,
    observabilityLevel: provenance.observabilityLevel,
    perturbationProfile: provenance.perturbationProfile,
    idUniqueness: {
      collections: uniquenessChecks.length,
      unique:
        duplicateCollections.length === 0 &&
        crossCollectionCollisions.length === 0,
      duplicateCollections,
      crossCollectionCollisions,
    },
    ...(spatialCellM === undefined ? {} : { spatialCellM }),
    ...(spatialZonesEnabled === undefined ? {} : { spatialZonesEnabled }),
    ...(spatialGridEnabled === undefined ? {} : { spatialGridEnabled }),
    ...(livestockDetail === undefined ? {} : { livestockDetail }),
    ...(options.stance === undefined ? {} : { stance: options.stance }),
    ...(options.inspectionProbability === undefined
      ? {}
      : { inspectionProbability: options.inspectionProbability }),
    ...(options.horizonDays === undefined
      ? {}
      : { horizonDays: options.horizonDays }),
  } satisfies RunManifest;
  await writeFileAtomic(
    join(runDirectory, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
  );
}

/** Typed reason a run manifest failed verification. */
export type ManifestVerificationCode =
  | 'MANIFEST_MISSING'
  | 'MANIFEST_INVALID'
  | 'MANIFEST_MISMATCH'
  | 'STATE_INVARIANT_FAILED';

/** Detailed manifest verification verdict for callers that surface failure codes. */
export type ManifestVerificationResult =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly code: ManifestVerificationCode;
      readonly message: string;
    };

/**
 * Verifies the manifest matches the current state, reporting a typed code on
 * failure so CLI operators can tell a missing manifest from a tampered one.
 */
export async function verifyRunManifestDetailed(
  runDirectory: string,
  expectedRunId: string,
  state: FarmState,
  catalogHash: string,
  expected: {
    readonly stance?: Stance;
    readonly inspectionProbability?: number;
    /** Accept a legacy wall-clock `createdAt` written before the clock seal. */
    readonly allowLegacyCreatedAt?: boolean;
  } = {},
): Promise<ManifestVerificationResult> {
  try {
    assertStateInvariants(state);
  } catch (error) {
    // Invariant failures are validation verdicts, never operational errors:
    // every error class from the validator (TypeError, RangeError, typed
    // PersistedDataError, ...) means the state is not trustworthy, so it is
    // reported as a failed verification instead of escaping to the caller.
    return {
      ok: false,
      code: 'STATE_INVARIANT_FAILED',
      message:
        error instanceof Error ? error.message : 'State invariants failed.',
    };
  }
  try {
    const raw = await readFile(join(runDirectory, 'manifest.json'), 'utf8');
    const decoded = decodeJsonArtifact(
      raw,
      `run manifest ${runDirectory}/manifest.json`,
    );
    if (!isRunManifest(decoded)) {
      return {
        ok: false,
        code: 'MANIFEST_INVALID',
        message: 'Run manifest is malformed.',
      };
    }
    const manifest = decoded;
    const provenance = runProvenanceFromState(state);
    // The manifest label is the durable record of the fidelity a run was
    // executed at. `runProvenanceFromState` falls back to the state's
    // `runConfig`, so an absent out-of-band seam is never a licence to accept
    // a tampered label.
    const provenanceMatches =
      (manifest.rulesetId === undefined ||
        manifest.rulesetId === 'realism_v1') &&
      (manifest.difficulty === undefined ||
        manifest.difficulty === provenance.difficulty) &&
      (manifest.observabilityLevel === undefined ||
        manifest.observabilityLevel === provenance.observabilityLevel) &&
      (manifest.perturbationProfile === undefined ||
        manifest.perturbationProfile === provenance.perturbationProfile) &&
      (manifest.spatialCellM === undefined ||
        manifest.spatialCellM === state.runConfig?.spatial?.cellM) &&
      (manifest.spatialZonesEnabled === undefined ||
        manifest.spatialZonesEnabled ===
          state.runConfig?.spatial?.zonesEnabled) &&
      (manifest.spatialGridEnabled === undefined ||
        manifest.spatialGridEnabled ===
          state.runConfig?.spatial?.gridEnabled) &&
      (manifest.livestockDetail === undefined ||
        manifest.livestockDetail === state.runConfig?.livestock?.detail) &&
      (expected.stance === undefined ||
        manifest.stance === undefined ||
        manifest.stance === expected.stance) &&
      (expected.inspectionProbability === undefined ||
        manifest.inspectionProbability === undefined ||
        manifest.inspectionProbability === expected.inspectionProbability);
    // `createdAt` is part of the seal: it is derived from the run clock, so a
    // tampered value cannot be re-derived from the state and must fail. Older
    // manifests wrote a wall-clock timestamp; that legacy shape is accepted
    // only when the caller opts in explicitly.
    const createdAtMatches =
      manifest.createdAt === manifestTimestampFromClock(state) ||
      (expected.allowLegacyCreatedAt === true &&
        !Number.isNaN(Date.parse(manifest.createdAt)));
    if (manifest.runId !== expectedRunId) {
      return {
        ok: false,
        code: 'MANIFEST_MISMATCH',
        message: `Run manifest run id does not match ${expectedRunId}.`,
      };
    }
    if (manifest.stateHash !== canonicalHash(state)) {
      return {
        ok: false,
        code: 'MANIFEST_MISMATCH',
        message: 'Run manifest state hash does not match the persisted state.',
      };
    }
    if (manifest.catalogHash !== catalogHash) {
      return {
        ok: false,
        code: 'MANIFEST_MISMATCH',
        message: 'Run manifest catalog hash does not match the catalog.',
      };
    }
    if (!createdAtMatches) {
      return {
        ok: false,
        code: 'MANIFEST_MISMATCH',
        message: 'Run manifest createdAt does not match the run clock.',
      };
    }
    if (!provenanceMatches) {
      return {
        ok: false,
        code: 'MANIFEST_MISMATCH',
        message: 'Run manifest provenance does not match the persisted state.',
      };
    }
    return { ok: true };
  } catch (error) {
    // Only "missing" or "not valid JSON" mean tampered/absent. Permission and
    // I/O failures must surface: they are operational errors, not evidence.
    if (
      error instanceof SyntaxError ||
      (error instanceof PersistedDataError &&
        error.code === 'INVALID_PERSISTED_DATA')
    ) {
      return {
        ok: false,
        code: 'MANIFEST_INVALID',
        message: 'Run manifest is not valid JSON.',
      };
    }
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error.code === 'ENOENT' || error.code === 'ENOTDIR')
    ) {
      return {
        ok: false,
        code: 'MANIFEST_MISSING',
        message: 'Run manifest is missing.',
      };
    }
    throw error;
  }
}

/** Verifies the manifest matches the current state. Returns false on tampering. */
export async function verifyRunManifest(
  runDirectory: string,
  expectedRunId: string,
  state: FarmState,
  catalogHash: string,
  expected: {
    readonly stance?: Stance;
    readonly inspectionProbability?: number;
    /** Accept a legacy wall-clock `createdAt` written before the clock seal. */
    readonly allowLegacyCreatedAt?: boolean;
  } = {},
): Promise<boolean> {
  return (
    await verifyRunManifestDetailed(
      runDirectory,
      expectedRunId,
      state,
      catalogHash,
      expected,
    )
  ).ok;
}
