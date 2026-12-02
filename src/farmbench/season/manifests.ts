/** Persists explicit season attempt manifests for reproducible reruns and reports. */
import { access, mkdir, readFile } from 'node:fs/promises';
import { dirname, isAbsolute, resolve } from 'node:path';
import { canonicalHash, canonicalStringify } from '../core/canonical.ts';
import { verifyRunArchiveManifest } from '../persistence/archive.ts';
import { writeFileAtomicExclusive } from '../persistence/atomic-write.ts';
import { decodeJsonArtifact } from '../persistence/persisted-json.ts';
import type { AttemptManifest } from './orchestration.ts';

/** Structured season manifest bundle exchanged between manifests callers. */
export interface SeasonManifestBundle {
  readonly schemaVersion: 1;
  readonly seasonId: string;
  readonly generatedAt: string;
  readonly attempts: readonly AttemptManifest[];
  /**
   * Sealed content binding carried over from `SeasonClosureSummary`: hash
   * over the sorted per-attempt content hashes. Present when every attempt
   * carries a content hash; absent otherwise (a missing seal fails open
   * would hide gaps, so readers must treat absence as unsealed).
   */
  readonly archiveSeal?: string;
  readonly archiveContentSeal?: string;
  /** Computed on read; legacy manifests stay readable but visibly unsealed. */
  readonly sealStatus?: 'sealed' | 'legacyUnsealed';
}

/** Scored/provenance fields bound by an attempt hash; wall clock is excluded. */
const SCORED_ATTEMPT_FIELDS = [
  'runId',
  'seasonId',
  'provider',
  'modelKey',
  'seed',
  'baseSeed',
  'runNumber',
  'outcome',
  'failureClass',
  'score',
  'navCents',
  'navBasis',
  'excludedFromRanking',
  'openingNavCents',
  'stateHash',
  'transcriptRounds',
  'simulatedDays',
  'providerDays',
  'phasesCompleted',
  'usage',
  'stance',
  'inspectionProbability',
  'conduct',
  'stewardship',
  'contextSource',
  'contextTokens',
  'contextDegraded',
  'promptTemplateHash',
  'noActionResponses',
  'malformedResponses',
  'requestCount',
  'providerRetries',
  'preflight',
  'modelSettings',
  'archivePath',
  'archiveDigest',
  'harnessError',
  'harnessErrors',
  'warnings',
  'operatorTelemetry',
  'snapshotPolicy',
] as const satisfies readonly (keyof AttemptManifest)[];

/**
 * Projects an attempt onto its deterministic scored core. Latency and
 * environment-dependent evidence (attemptWarnings, which carries telemetry
 * and observer errors, plus contextError) stay on the manifest but not in the
 * hash, so a seed's seal is reproducible across runs.
 */
function scoredAttemptCore(
  manifest: Omit<AttemptManifest, 'contentHash'> & {
    readonly contentHash?: string;
  },
): Record<string, unknown> {
  const core: Record<string, unknown> = {};
  for (const field of SCORED_ATTEMPT_FIELDS) {
    const value = manifest[field];
    if (value !== undefined) core[field] = value;
  }
  return core;
}

// @lat: [[provenance-integrity#Provenance and integrity#Manifest and result sealing]]
// @lat: [[season-workflows#Season workflows#Manifests and sealing]]
/**
 * Binds one attempt's scored content: canonical hash over the manifest core
 * (identity, outcome, score hashes, usage, provenance). Recomputed by
 * readers to detect tampering without re-running the season.
 */
export function attemptContentHash(
  manifest: Omit<AttemptManifest, 'contentHash'> & {
    readonly contentHash?: string;
  },
): string {
  return canonicalHash(scoredAttemptCore(manifest));
}

/** Seals sorted per-attempt content hashes into one bundle binding. */
export function sealManifestContentHashes(
  manifests: readonly AttemptManifest[],
): string {
  return canonicalHash(
    [...manifests]
      .sort((left, right) =>
        left.runId < right.runId ? -1 : left.runId > right.runId ? 1 : 0,
      )
      .map((manifest) => ({
        runId: manifest.runId,
        hash: manifest.contentHash ?? attemptContentHash(manifest),
      })),
  );
}

/** Builds a validated manifest bundle for one season. */
export function createSeasonManifestBundle(
  seasonId: string,
  manifests: readonly AttemptManifest[],
  generatedAt = new Date().toISOString(),
): SeasonManifestBundle {
  if (seasonId.trim().length === 0) {
    throw new RangeError('season ID must not be empty');
  }
  if (Number.isNaN(Date.parse(generatedAt))) {
    throw new RangeError('manifest generatedAt must be a valid date');
  }
  const mismatched = manifests.find(
    (manifest) => manifest.seasonId !== seasonId,
  );
  if (mismatched !== undefined) {
    throw new TypeError(
      `manifest ${mismatched.runId} belongs to another season`,
    );
  }
  const attempts = [...manifests].sort((left, right) =>
    left.runId < right.runId ? -1 : left.runId > right.runId ? 1 : 0,
  );
  const sealed =
    attempts.length > 0 &&
    attempts.every(
      (attempt) =>
        typeof attempt.contentHash === 'string' &&
        attempt.contentHash.length > 0,
    );
  return {
    schemaVersion: 1,
    seasonId,
    generatedAt,
    attempts,
    ...(sealed ? { archiveSeal: sealManifestContentHashes(attempts) } : {}),
  };
}

export function manifestWithArchiveContentSeal(
  bundle: SeasonManifestBundle,
  seal: string,
): SeasonManifestBundle {
  return { ...bundle, archiveContentSeal: seal };
}

/** Returns the deterministic manifest path under the data directory. */
export function seasonManifestPath(dataDir: string, seasonId: string): string {
  if (!isAbsolute(dataDir)) {
    throw new RangeError('run data directory must be an absolute path');
  }
  if (seasonId.trim().length === 0) {
    throw new RangeError('season ID must not be empty');
  }
  return resolve(
    dataDir,
    'seasons',
    `~${encodeURIComponent(seasonId)}`,
    'manifest.json',
  );
}

/** Writes a season manifest bundle atomically without overwriting silently. */
export async function writeSeasonManifest(
  dataDir: string,
  seasonId: string,
  manifests: readonly AttemptManifest[],
  generatedAt?: string,
  archiveContentSeal?: string,
): Promise<string> {
  const rawBundle = createSeasonManifestBundle(
    seasonId,
    manifests,
    generatedAt ?? new Date().toISOString(),
  );
  // Hash exactly what will be serialized. This also rejects accidental
  // non-plain objects (for example a test matcher) before they can make the
  // on-disk manifest disagree with its stored content hashes.
  const normalized = JSON.parse(
    JSON.stringify(rawBundle),
  ) as SeasonManifestBundle;
  const { archiveSeal: _ignoredSeal, ...rest } = normalized;
  void _ignoredSeal;
  const attempts = normalized.attempts.map((attempt) =>
    attempt.contentHash === undefined
      ? attempt
      : { ...attempt, contentHash: attemptContentHash(attempt) },
  );
  const sealed =
    attempts.length > 0 &&
    attempts.every(
      (attempt) =>
        typeof attempt.contentHash === 'string' &&
        attempt.contentHash.length > 0,
    );
  let bundle: SeasonManifestBundle = {
    ...rest,
    attempts,
    ...(sealed ? { archiveSeal: sealManifestContentHashes(attempts) } : {}),
  };
  if (archiveContentSeal !== undefined) {
    bundle = manifestWithArchiveContentSeal(bundle, archiveContentSeal);
  }
  const path = seasonManifestPath(dataDir, seasonId);
  await mkdir(resolve(path, '..'), { recursive: true });
  const created = await writeFileAtomicExclusive(
    path,
    JSON.stringify(bundle, null, 2),
  );
  if (!created) {
    const existing = decodeJsonArtifact(
      await readFile(path, 'utf8'),
      `season manifest ${path}`,
    );
    if (canonicalStringify(existing) !== canonicalStringify(bundle)) {
      throw new Error(
        `Season manifest already exists with different content: ${path}`,
      );
    }
  }
  return path;
}

/** Reads and shape-checks a persisted season manifest bundle. */
export async function readSeasonManifest(
  dataDir: string,
  seasonId: string,
  options: {
    readonly allowUnsealed?: boolean;
    /** Verify each archive manifest/root hash (default true for publication). */
    readonly verifyArchives?: boolean;
  } = {},
): Promise<SeasonManifestBundle> {
  const path = seasonManifestPath(dataDir, seasonId);
  const parsed: unknown = decodeJsonArtifact(
    await readFile(path, 'utf8'),
    `season manifest ${path}`,
  );
  if (!isSeasonManifestBundle(parsed) || parsed.seasonId !== seasonId) {
    throw new TypeError(`Invalid season manifest: ${path}`);
  }
  const runIds = new Set<string>();
  for (const attempt of parsed.attempts) {
    if (runIds.has(attempt.runId)) {
      throw new TypeError(
        `Invalid season manifest: duplicate run ${attempt.runId}`,
      );
    }
    runIds.add(attempt.runId);
    if (attempt.contentHash === undefined) continue;
    if (attemptContentHash(attempt) !== attempt.contentHash) {
      throw new TypeError(
        `Invalid season manifest: content hash mismatch for ${attempt.runId}`,
      );
    }
    if (attempt.archivePath !== undefined) {
      try {
        await access(attempt.archivePath);
      } catch (cause) {
        throw new TypeError(
          `Invalid season manifest: archive path missing for ${attempt.runId}`,
          { cause },
        );
      }
      if (options.verifyArchives !== false) {
        const archiveOk = await verifyRunArchiveManifest(
          dirname(attempt.archivePath),
          attempt.runId,
        );
        if (!archiveOk) {
          throw new TypeError(
            `Invalid season manifest: archive verification failed for ${attempt.runId}`,
          );
        }
      }
    }
  }
  const ordered = [...parsed.attempts].sort((left, right) =>
    left.runId < right.runId ? -1 : left.runId > right.runId ? 1 : 0,
  );
  if (ordered.some((attempt, index) => attempt !== parsed.attempts[index])) {
    throw new TypeError('Invalid season manifest: attempts are not ordered');
  }
  if (
    parsed.archiveSeal !== undefined &&
    sealManifestContentHashes(parsed.attempts) !== parsed.archiveSeal
  ) {
    throw new TypeError('Invalid season manifest: archive seal mismatch');
  }
  if (parsed.archiveSeal === undefined && options.allowUnsealed === false) {
    throw new TypeError(
      'Invalid season manifest: publication requires an archive seal',
    );
  }
  return {
    ...parsed,
    sealStatus: parsed.archiveSeal === undefined ? 'legacyUnsealed' : 'sealed',
  };
}

export async function readPublicationSeasonManifest(
  dataDir: string,
  seasonId: string,
): Promise<SeasonManifestBundle> {
  const manifest = await readSeasonManifest(dataDir, seasonId, {
    allowUnsealed: false,
    verifyArchives: true,
  });
  if (manifest.sealStatus !== 'sealed') {
    throw new TypeError(
      'Invalid season manifest: publication requires a sealed bundle',
    );
  }
  if (
    manifest.attempts.some(
      (attempt) =>
        typeof attempt.contentHash !== 'string' ||
        attempt.contentHash.length === 0,
    )
  ) {
    throw new TypeError(
      'Invalid season manifest: publication requires a content hash on every attempt',
    );
  }
  return manifest;
}

/** Validates the minimum serialized manifest shape used by reports. */
export function isSeasonManifestBundle(
  value: unknown,
): value is SeasonManifestBundle {
  if (value === null || typeof value !== 'object') return false;
  const bundle = value as Partial<SeasonManifestBundle>;
  return (
    bundle.schemaVersion === 1 &&
    typeof bundle.seasonId === 'string' &&
    typeof bundle.generatedAt === 'string' &&
    Array.isArray(bundle.attempts) &&
    bundle.attempts.every(
      (attempt) =>
        attempt !== null &&
        typeof attempt === 'object' &&
        typeof attempt.runId === 'string' &&
        typeof attempt.seasonId === 'string' &&
        typeof attempt.provider === 'string' &&
        typeof attempt.modelKey === 'string' &&
        typeof attempt.seed === 'string' &&
        typeof attempt.outcome === 'string' &&
        typeof attempt.navCents === 'number',
    )
  );
}
