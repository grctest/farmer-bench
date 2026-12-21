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
import { assertStateInvariants } from '../engine/state/invariants.ts';
import type {
  DifficultyTier,
  FarmState,
  PerturbationProfileId,
} from '../engine/state/types.ts';
import type { ObservabilityLevel } from '../runner/observability.ts';
import type { RunProvenance } from '../runner/run-provenance.ts';
import {
  hasRunProvenanceSeam,
  runProvenanceFromState,
} from '../runner/run-provenance.ts';
import { writeFileAtomic } from './atomic-write.ts';
import { decodeJsonArtifact, PersistedDataError } from './persisted-json.ts';

/** Structured run manifest exchanged between run manifest callers. */
export interface RunManifest {
  readonly runId: string;
  readonly stateHash: string;
  readonly catalogHash: string;
  /** ISO timestamp derived from the run clock; legacy manifests hold a wall-clock value. */
  readonly createdAt: string;
  /** Explicit run-mode provenance; legacy manifests may omit these fields. */
  readonly rulesetId?: string;
  readonly difficulty?: DifficultyTier;
  readonly observabilityLevel?: ObservabilityLevel;
  readonly perturbationProfile?: PerturbationProfileId;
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
    typeof record['createdAt'] === 'string' &&
    (record['rulesetId'] === undefined ||
      typeof record['rulesetId'] === 'string') &&
    (record['difficulty'] === undefined ||
      typeof record['difficulty'] === 'string') &&
    (record['observabilityLevel'] === undefined ||
      typeof record['observabilityLevel'] === 'string') &&
    (record['perturbationProfile'] === undefined ||
      typeof record['perturbationProfile'] === 'string')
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
  options: { readonly provenance?: RunProvenance } = {},
): Promise<void> {
  const provenance = options.provenance ?? runProvenanceFromState(state);
  const manifest = {
    runId,
    stateHash: canonicalHash(state),
    catalogHash,
    createdAt: manifestTimestampFromClock(state),
    rulesetId: 'realism_v1',
    difficulty: provenance.difficulty,
    observabilityLevel: provenance.observabilityLevel,
    perturbationProfile: provenance.perturbationProfile,
  } satisfies RunManifest;
  await writeFileAtomic(
    join(runDirectory, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
  );
}

/** Verifies the manifest matches the current state. Returns false on tampering. */
export async function verifyRunManifest(
  runDirectory: string,
  expectedRunId: string,
  state: FarmState,
  catalogHash: string,
): Promise<boolean> {
  try {
    assertStateInvariants(state);
  } catch {
    // Invariant failures are validation verdicts, never operational errors:
    // every error class from the validator (TypeError, RangeError, typed
    // PersistedDataError, ...) means the state is not trustworthy, so it is
    // reported as a failed verification instead of escaping to the caller.
    return false;
  }
  try {
    const raw = await readFile(join(runDirectory, 'manifest.json'), 'utf8');
    const decoded = decodeJsonArtifact(
      raw,
      `run manifest ${runDirectory}/manifest.json`,
    );
    if (!isRunManifest(decoded)) return false;
    const manifest = decoded;
    const provenance = runProvenanceFromState(state);
    // A migrated/labelled manifest is the durable record of the fidelity a run
    // was executed at: the label is descriptive and can be absent from the
    // reloaded state (the non-enumerable seam is not serialized). When the
    // state carries no explicit seam, trust the manifest's label rather than
    // reporting a false tamper verdict; a present seam must still agree.
    const stateHasSeam = hasRunProvenanceSeam(state);
    const provenanceMatches =
      (manifest.rulesetId === undefined ||
        manifest.rulesetId === 'realism_v1') &&
      (manifest.difficulty === undefined ||
        manifest.difficulty === provenance.difficulty) &&
      (manifest.observabilityLevel === undefined ||
        manifest.observabilityLevel === provenance.observabilityLevel ||
        !stateHasSeam) &&
      (manifest.perturbationProfile === undefined ||
        manifest.perturbationProfile === provenance.perturbationProfile);
    return (
      manifest.runId === expectedRunId &&
      manifest.stateHash === canonicalHash(state) &&
      manifest.catalogHash === catalogHash &&
      provenanceMatches
    );
  } catch (error) {
    // Only "missing" or "not valid JSON" mean tampered/absent. Permission and
    // I/O failures must surface: they are operational errors, not evidence.
    if (
      error instanceof SyntaxError ||
      (error instanceof PersistedDataError &&
        error.code === 'INVALID_PERSISTED_DATA') ||
      (typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error.code === 'ENOENT' || error.code === 'ENOTDIR'))
    ) {
      return false;
    }
    throw error;
  }
}
