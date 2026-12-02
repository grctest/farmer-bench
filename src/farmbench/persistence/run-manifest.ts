/** Reads, validates, and writes versioned metadata manifests for persisted runs. */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { canonicalHash } from '../core/canonical.ts';
import { assertStateInvariants } from '../engine/state/invariants.ts';
import type {
  DifficultyTier,
  FarmState,
  PerturbationProfileId,
} from '../engine/state/types.ts';
import type { ObservabilityLevel } from '../runner/observability.ts';
import { runProvenanceFromState } from '../runner/run-provenance.ts';
import { writeFileAtomic } from './atomic-write.ts';
import { decodeJsonArtifact, PersistedDataError } from './persisted-json.ts';

/** Structured run manifest exchanged between run manifest callers. */
export interface RunManifest {
  readonly runId: string;
  readonly stateHash: string;
  readonly catalogHash: string;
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
  const record = value as Record<string, unknown>;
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

// @lat: [[persistence#Persistence#Manifests and archives]]
/** Writes a manifest with the current state hash. */
export async function writeRunManifest(
  runDirectory: string,
  runId: string,
  state: FarmState,
  catalogHash: string,
): Promise<void> {
  const provenance = runProvenanceFromState(state);
  const manifest = {
    runId,
    stateHash: canonicalHash(state),
    catalogHash,
    createdAt: new Date().toISOString(),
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
  } catch (error) {
    if (
      error instanceof TypeError ||
      (error instanceof PersistedDataError &&
        error.code === 'INVALID_PERSISTED_DATA')
    ) {
      return false;
    }
    throw error;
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
    const provenanceMatches =
      (manifest.rulesetId === undefined ||
        manifest.rulesetId === 'realism_v1') &&
      (manifest.difficulty === undefined ||
        manifest.difficulty === provenance.difficulty) &&
      (manifest.observabilityLevel === undefined ||
        manifest.observabilityLevel === provenance.observabilityLevel) &&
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
