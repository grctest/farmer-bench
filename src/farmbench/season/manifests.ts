/** Persists explicit season attempt manifests for reproducible reruns and reports. */
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { isAbsolute, join, resolve } from 'node:path';
import { canonicalHash } from '../core/canonical.ts';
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
}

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
  const { contentHash: _ignored, ...core } = manifest;
  void _ignored;
  return canonicalHash(core);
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
  const sealed = attempts.every(
    (attempt) =>
      typeof attempt.contentHash === 'string' && attempt.contentHash.length > 0,
  );
  return {
    schemaVersion: 1,
    seasonId,
    generatedAt,
    attempts,
    ...(sealed ? { archiveSeal: sealManifestContentHashes(attempts) } : {}),
  };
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
): Promise<string> {
  const bundle = createSeasonManifestBundle(
    seasonId,
    manifests,
    generatedAt ?? new Date().toISOString(),
  );
  const path = seasonManifestPath(dataDir, seasonId);
  await mkdir(resolve(path, '..'), { recursive: true });
  const temporaryPath = join(
    resolve(path, '..'),
    `.manifest-${randomUUID()}.tmp`,
  );
  try {
    await writeFile(temporaryPath, JSON.stringify(bundle, null, 2), {
      encoding: 'utf8',
      flag: 'wx',
    });
    await rename(temporaryPath, path);
  } catch (error) {
    try {
      await unlink(temporaryPath);
    } catch (cleanupError) {
      if (
        !(cleanupError instanceof Error) ||
        !('code' in cleanupError) ||
        cleanupError.code !== 'ENOENT'
      ) {
        throw new AggregateError(
          [error, cleanupError],
          `Could not write or clean up season manifest: ${path}`,
        );
      }
    }
    throw error;
  }
  return path;
}

/** Reads and shape-checks a persisted season manifest bundle. */
export async function readSeasonManifest(
  dataDir: string,
  seasonId: string,
): Promise<SeasonManifestBundle> {
  const path = seasonManifestPath(dataDir, seasonId);
  const parsed: unknown = JSON.parse(await readFile(path, 'utf8'));
  if (!isSeasonManifestBundle(parsed) || parsed.seasonId !== seasonId) {
    throw new TypeError(`Invalid season manifest: ${path}`);
  }
  return parsed;
}

/** Validates the minimum serialized manifest shape used by reports. */
function isSeasonManifestBundle(value: unknown): value is SeasonManifestBundle {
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
