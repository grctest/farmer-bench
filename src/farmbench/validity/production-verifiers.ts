/** Builds the real, independently recomputed verifiers used by release paths. */
import { join } from 'node:path';
import { commitSeasonSeed, verifySeasonSeed } from '../engine/season-seed.ts';
import { verifyRunArchiveManifest } from '../persistence/archive.ts';
import type { ValidityEvidence, ValidityVerifiers } from './gates.ts';

/** Operator inputs needed to recompute published seed and archive commitments. */
export interface ProductionVerifierInput {
  /** Operator-held season seed; never written to published evidence. */
  readonly seasonSeed?: string;
  /** Optional salt paired with the season seed commitment. */
  readonly seasonSeedSalt?: string;
  /** Run-directory lookup keyed by the archive run id. */
  readonly archiveDirectories?: Readonly<Record<string, string>>;
}

/** Observable results of the independent recomputation (never trusted claims). */
export interface ProductionVerifierResults {
  readonly seasonSeedCommitment: string | null;
  readonly archiveRoots: Readonly<Record<string, string | null>>;
}

/** Production verifiers plus their observed, non-secret results. */
export interface ProductionVerifiers {
  readonly verifiers: ValidityVerifiers;
  readonly results: ProductionVerifierResults;
  /** True when a commitment matches the operator-held seed. */
  readonly verifyCommitment: (commitment: string) => boolean;
}

/** Recomputes seed commitments and archive roots before gates consume them. */
// @lat: [[remediation-state#Publication and validity]]
export async function createProductionVerifiers(
  input: ProductionVerifierInput = {},
): Promise<ProductionVerifiers> {
  const seed =
    typeof input.seasonSeed === 'string' && input.seasonSeed.length > 0
      ? input.seasonSeed
      : undefined;
  const salt = input.seasonSeedSalt ?? '';
  const seasonSeedCommitment =
    seed === undefined ? null : commitSeasonSeed(seed, salt);
  const archiveRoots = await recomputeArchiveRoots(
    input.archiveDirectories ?? {},
  );
  return {
    verifiers: {
      recomputeCommittedSeedSetHash: () => seasonSeedCommitment,
      verifyArchive: (runId) => {
        const rootHash = archiveRoots[runId];
        return typeof rootHash === 'string' && rootHash.length > 0
          ? { checksumValid: true, rootHash }
          : null;
      },
    },
    results: { seasonSeedCommitment, archiveRoots },
    verifyCommitment: (commitment) =>
      seed === undefined ? false : verifySeasonSeed(seed, commitment, salt),
  };
}

/** Recomputes each archive manifest root; null means verification failed. */
async function recomputeArchiveRoots(
  directories: Readonly<Record<string, string>>,
): Promise<Readonly<Record<string, string | null>>> {
  const roots: Record<string, string | null> = {};
  for (const [runId, directory] of Object.entries(directories)) {
    const valid = await verifyRunArchiveManifest(directory, runId).catch(
      () => false,
    );
    roots[runId] = valid ? await readRootHash(directory) : null;
  }
  return roots;
}

/** Reads the verified manifest's root hash without trusting saved flags. */
async function readRootHash(directory: string): Promise<string | null> {
  try {
    const parsed = JSON.parse(
      await Bun.file(join(directory, 'archive.json')).text(),
    ) as { readonly rootHash?: unknown };
    return typeof parsed?.rootHash === 'string' && parsed.rootHash.length > 0
      ? parsed.rootHash
      : null;
  } catch {
    return null;
  }
}

/** True when every verifier result required by the evidence is non-null. */
export function productionVerifiersSatisfied(
  evidence: ValidityEvidence,
  production: ProductionVerifiers,
): boolean {
  if (
    evidence.v1 !== undefined &&
    (production.results.seasonSeedCommitment === null ||
      !production.verifyCommitment(evidence.v1.committedSeedSetHash))
  ) {
    return false;
  }
  if (evidence.v3 !== undefined) {
    for (const archive of evidence.v3.archives) {
      const verified = production.results.archiveRoots[archive.runId];
      if (
        typeof verified !== 'string' ||
        verified.length === 0 ||
        verified !== archive.rootHash
      ) {
        return false;
      }
    }
  }
  return true;
}
