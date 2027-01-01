/** Persists explicit season attempt manifests for reproducible reruns and reports. */
import { readFileSync } from 'node:fs';
import { access, mkdir, readFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import type { SetOptional } from 'type-fest';
import { canonicalHash, canonicalStringify } from '../core/canonical.ts';
import { verifyRunArchiveManifest } from '../persistence/archive.ts';
import { writeFileAtomicExclusive } from '../persistence/atomic-write.ts';
import { decodeJsonArtifact } from '../persistence/persisted-json.ts';
import { portableProvenanceHash } from '../runner/portable-provenance.ts';
import { seasonArchiveContentHash } from './manager.ts';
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
  /** Ordered committed base seeds; resume rejects a reseed or reorder. */
  readonly baseSeeds?: readonly string[];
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
  'startStateHash',
  'transcriptRounds',
  'simulatedDays',
  'providerDays',
  'phasesCompleted',
  'usage',
  'stance',
  'inspectionProbability',
  'conduct',
  'stewardship',
  'relativeNav',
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
  'runConfigIdentity',
  // `archivePath` and `archiveDigest` are machine-local evidence, not portable
  // provenance: the digest roots over archived SQLite bytes that carry
  // wall-clock timestamps, so hashing it made the same seed's seal differ
  // across runs. Both stay on the manifest for evidence; the separate
  // `archiveContentSeal` binds the archive bytes and is verified on read.
  'harnessError',
  'harnessErrors',
  'invariant',
  'warnings',
  'operatorTelemetry',
  'consultations',
  'snapshotPolicy',
] as const satisfies readonly (keyof AttemptManifest)[];

/**
 * Projects an attempt onto its deterministic scored core. Latency and
 * environment-dependent evidence (attemptWarnings, which carries telemetry
 * and observer errors, plus contextError) stay on the manifest but not in the
 * hash, so a seed's seal is reproducible across runs.
 */
function scoredAttemptCore(
  manifest: SetOptional<AttemptManifest, 'contentHash'>,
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
  manifest: SetOptional<AttemptManifest, 'contentHash'>,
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
  baseSeeds?: readonly string[],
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
  if (baseSeeds !== undefined && baseSeeds.length > 0) {
    bundle = { ...bundle, baseSeeds: [...baseSeeds] };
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
    // `generatedAt` is wall-clock metadata outside every seal: a repeat season
    // with the same attempts must be writable, so only the remaining content
    // is compared and the first write's timestamp is kept.
    const sameExceptTimestamp =
      existing !== null &&
      typeof existing === 'object' &&
      !Array.isArray(existing) &&
      canonicalStringify(
        withoutGeneratedAt(existing as Record<string, unknown>),
      ) ===
        canonicalStringify(
          withoutGeneratedAt(bundle as unknown as Record<string, unknown>),
        );
    if (!sameExceptTimestamp) {
      throw new Error(
        `Season manifest already exists with different content: ${path}`,
      );
    }
  }
  return path;
}

/** Drops the wall-clock `generatedAt` field before an idempotency comparison. */
function withoutGeneratedAt(
  value: Record<string, unknown>,
): Record<string, unknown> {
  const { generatedAt: _generatedAt, ...rest } = value;
  return rest;
}

/**
 * Binds one sealed attempt to the run it claims to represent. The season
 * manifest alone is self-consistent: without these reads a fabricated
 * `stateHash` or `archiveDigest` passes every content-hash check.
 */
async function verifyAttemptRunBinding(
  attempt: AttemptManifest,
  runDirectory: string,
): Promise<void> {
  if (typeof attempt.stateHash !== 'string' || attempt.stateHash.length === 0) {
    throw new TypeError(
      `Invalid season manifest: attempt ${attempt.runId} has no state hash`,
    );
  }
  if (
    typeof attempt.archiveDigest !== 'string' ||
    attempt.archiveDigest.length === 0
  ) {
    throw new TypeError(
      `Invalid season manifest: attempt ${attempt.runId} has no archive digest`,
    );
  }
  let manifestRaw: string;
  try {
    manifestRaw = await readFile(join(runDirectory, 'manifest.json'), 'utf8');
  } catch (cause) {
    throw new TypeError(
      `Invalid season manifest: run manifest missing for ${attempt.runId}`,
      { cause },
    );
  }
  const manifest: unknown = decodeJsonArtifact(
    manifestRaw,
    `run manifest ${runDirectory}/manifest.json`,
  );
  const manifestStateHash =
    manifest !== null &&
    typeof manifest === 'object' &&
    !Array.isArray(manifest)
      ? (manifest as { readonly stateHash?: unknown }).stateHash
      : undefined;
  if (
    typeof manifestStateHash !== 'string' ||
    manifestStateHash !== attempt.stateHash
  ) {
    throw new TypeError(
      `Invalid season manifest: state hash does not match the run manifest for ${attempt.runId}`,
    );
  }
  let archiveRaw: string;
  try {
    archiveRaw = await readFile(join(runDirectory, 'archive.json'), 'utf8');
  } catch (cause) {
    throw new TypeError(
      `Invalid season manifest: archive manifest missing for ${attempt.runId}`,
      { cause },
    );
  }
  const archive: unknown = decodeJsonArtifact(
    archiveRaw,
    `run archive ${runDirectory}/archive.json`,
  );
  if (
    archive === null ||
    typeof archive !== 'object' ||
    Array.isArray(archive) ||
    (archive as { readonly runId?: unknown }).runId !== attempt.runId ||
    typeof (archive as { readonly rootHash?: unknown }).rootHash !== 'string'
  ) {
    throw new TypeError(
      `Invalid season manifest: invalid archive manifest for ${attempt.runId}`,
    );
  }
  if (
    (archive as { readonly rootHash: string }).rootHash !==
    attempt.archiveDigest
  ) {
    throw new TypeError(
      `Invalid season manifest: archive digest does not match the archive root for ${attempt.runId}`,
    );
  }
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
  const archiveHashes: Record<string, string> = {};
  for (const attempt of parsed.attempts) {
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
        await verifyAttemptRunBinding(attempt, dirname(attempt.archivePath));
      }
      // A sealed bundle binds the archive bytes, not the declared digest.
      // Recompute from the same decoded bytes the close path sealed, so a
      // replaced archive can no longer pass by carrying its old digest.
      if (parsed.archiveContentSeal !== undefined) {
        const bytes = await readFile(attempt.archivePath);
        archiveHashes[attempt.runId] = seasonArchiveContentHash(
          new TextDecoder().decode(bytes),
        );
      }
    }
  }
  assertSeasonManifestIntegrity(parsed, archiveHashes);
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

/** Shape and hash verification shared by async readers and the manifest tool. */
function assertSeasonManifestIntegrity(
  parsed: SeasonManifestBundle,
  archiveContentHashes: Readonly<Record<string, string>> = {},
): void {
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
    // The portable seal binds the machine-independent scored core; when it is
    // present it must recompute, so a hand-edited manifest is refused even on
    // a host that no longer has the run directory.
    const portableSeal = (
      attempt as AttemptManifest & { readonly portableSeal?: unknown }
    ).portableSeal;
    if (
      portableSeal !== undefined &&
      (typeof portableSeal !== 'string' ||
        portableSeal !== portableProvenanceHash(attempt))
    ) {
      throw new TypeError(
        `Invalid season manifest: portable seal mismatch for ${attempt.runId}`,
      );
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
  if (parsed.archiveContentSeal !== undefined) {
    const recomputedSeal = canonicalHash(
      Object.keys(archiveContentHashes)
        .sort()
        .map((runId) => ({ runId, hash: archiveContentHashes[runId] })),
    );
    if (recomputedSeal !== parsed.archiveContentSeal) {
      throw new TypeError(
        'Invalid season manifest: archive content seal mismatch',
      );
    }
  }
}

/** Synchronous hash-verified read for read-only tool surfaces. */
export function readSeasonManifestSync(
  dataDir: string,
  seasonId: string,
  options: { readonly allowUnsealed?: boolean } = {},
): SeasonManifestBundle {
  const path = seasonManifestPath(dataDir, seasonId);
  const parsed: unknown = decodeJsonArtifact(
    readFileSync(path, 'utf8'),
    `season manifest ${path}`,
  );
  if (!isSeasonManifestBundle(parsed) || parsed.seasonId !== seasonId) {
    throw new TypeError(`Invalid season manifest: ${path}`);
  }
  const archiveHashes: Record<string, string> = {};
  if (parsed.archiveContentSeal !== undefined) {
    for (const attempt of parsed.attempts) {
      if (attempt.archivePath === undefined) continue;
      let bytes: string;
      try {
        bytes = readFileSync(attempt.archivePath, 'utf8');
      } catch (cause) {
        throw new TypeError(
          `Invalid season manifest: archive path missing for ${attempt.runId}`,
          { cause },
        );
      }
      archiveHashes[attempt.runId] = seasonArchiveContentHash(bytes);
    }
  }
  assertSeasonManifestIntegrity(parsed, archiveHashes);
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
  if (manifest.attempts.some((attempt) => attempt.archivePath === undefined)) {
    throw new TypeError(
      'Invalid season manifest: publication requires an archive on every attempt',
    );
  }
  if (
    manifest.attempts.length > 0 &&
    manifest.archiveContentSeal === undefined
  ) {
    throw new TypeError(
      'Invalid season manifest: publication requires an archive content seal',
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
    (bundle.baseSeeds === undefined ||
      (Array.isArray(bundle.baseSeeds) &&
        bundle.baseSeeds.every((seed) => typeof seed === 'string'))) &&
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
