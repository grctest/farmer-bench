/** Reads, validates, and writes versioned metadata manifests for persisted runs. */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { canonicalHash } from '../core/canonical.ts';
import type {
  DifficultyTier,
  FarmState,
  PerturbationProfileId,
} from '../engine/state/types.ts';
import type { ObservabilityLevel } from '../runner/observability.ts';
import { runProvenanceFromState } from '../runner/run-provenance.ts';
import { writeFileAtomic } from './atomic-write.ts';
import { decodeJsonArtifact } from './persisted-json.ts';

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

// @lat: [[persistence#Persistence#Manifests and archives]]
/** Writes a manifest with the current state hash. */
export async function writeRunManifest(
  runDirectory: string,
  runId: string,
  state: FarmState,
  catalogHash: string,
): Promise<void> {
  const provenance = runProvenanceFromState(state);
  const manifest: RunManifest = {
    runId,
    stateHash: canonicalHash(state),
    catalogHash,
    createdAt: new Date().toISOString(),
    rulesetId: provenance.rulesetId,
    difficulty: provenance.difficulty,
    observabilityLevel: provenance.observabilityLevel,
    perturbationProfile: provenance.perturbationProfile,
  };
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
    const raw = await readFile(join(runDirectory, 'manifest.json'), 'utf8');
    const manifest = decodeJsonArtifact(
      raw,
      `run manifest ${runDirectory}/manifest.json`,
    ) as RunManifest;
    const provenance = runProvenanceFromState(state);
    const provenanceMatches =
      (manifest.rulesetId === undefined ||
        manifest.rulesetId === provenance.rulesetId) &&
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
