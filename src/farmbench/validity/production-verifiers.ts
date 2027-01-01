/** Builds the real, independently recomputed verifiers used by release paths. */
import { join } from 'node:path';
import {
  type OperatorEvidenceIntegrity,
  verifyOperatorEvidenceIntegrity,
} from '../catalog/operator-evidence-integrity.ts';
import { canonicalHash } from '../core/canonical.ts';
import { isRecord } from '../core/records.ts';
import { SCORING_POLICY_HASH } from '../engine/scoring.ts';
import { commitSeasonSeed, verifySeasonSeed } from '../engine/season-seed.ts';
import { verifyRunArchiveManifest } from '../persistence/archive.ts';
import { openRunStore } from '../persistence/run-store.ts';
import {
  type PortableProvenanceInput,
  portableProvenanceHash,
} from '../runner/results.ts';
import { exportToolSchemas } from '../tools/registry.ts';
import {
  type CapabilityEnforcementReport,
  capabilityEnforcementReport,
  configuredSecretValues,
  declaredToolAllowlist,
} from './capabilities.ts';
import {
  recomputeSeedDisclosure,
  type SeedDisclosureCheck,
} from './disclosure.ts';
import {
  collectCoverageEvidence,
  collectExecutedCoverageEvidence,
  collectVerifiedNightlyEvidence,
  fairnessRecomputationFromAttempts,
} from './evidence.ts';
import {
  collectDominanceEvidence,
  collectExploitSuiteEvidence,
} from './exploits.ts';
import type {
  CoverageEvidence,
  DominanceEvidence,
  ExecutedCoverageEvidence,
  ExploitSuiteEvidence,
  FairnessAttemptInput,
  FairnessRecomputation,
  ReferencePolicyEvidence,
  ValidityEvidence,
  ValidityVerifiers,
} from './gates.ts';
import { referencePolicyEvidenceFromArtifact } from './reference-artifact.ts';

// @lat: [[validity#Validity#Publication and validity]]
/** Injectable long-running harness collectors used by production verifiers. */
export interface ProductionHarnessCollectors {
  /** Executed exploit/metamorphic/engine coverage; defaults to the real suite. */
  readonly executedCoverage?: () => Promise<ExecutedCoverageEvidence | null>;
  /** Nightly harness evidence; defaults to the verified release nightly sweep. */
  readonly nightly?: () => Promise<NonNullable<
    ValidityEvidence['nightly']
  > | null>;
}

/** Operator inputs needed to recompute published seed and archive commitments. */
export interface ProductionVerifierInput {
  /** Operator-held season seed; never written to published evidence. */
  readonly seasonSeed?: string;
  /** Optional salt paired with the season seed commitment. */
  readonly seasonSeedSalt?: string;
  /** Run-directory lookup keyed by the archive run id. */
  readonly archiveDirectories?: Readonly<Record<string, string>>;
  readonly rulesHash?: string;
  readonly secrets?: readonly string[];
  readonly publicPayloads?: readonly unknown[];
  /** Attempt manifests used to recompute V1 fairness facts from the run. */
  readonly attempts?: readonly FairnessAttemptInput[];
  /**
   * Independently recomputed V10 ranked-attempt count, derived from the sealed
   * attempts manifest (`rankedAttemptCountFromManifest`). A board is a
   * submission, not an authority: without a manifest this stays null so V10
   * fails closed instead of checking a board against itself.
   */
  readonly rankedAttemptCount?: number;
  /**
   * Dominance sweep size to recompute for V7. Defaults to 4 (the gate
   * minimum); a stricter submitted sweep (for example `--dominance-seeds 5`)
   * must be recomputed at the same size so V7 compares like with like instead
   * of failing a stronger sweep as a mismatch against a hardcoded 4.
   */
  readonly dominanceSeeds?: number;
  /**
   * Recomputed operator-baseline gate verdict. When supplied it is ANDed into
   * the nightly evidence's `baselinePass`, so V11 cannot pass on the harness's
   * self-declared baseline alone.
   */
  readonly baselinePass?: boolean;
  /**
   * Collect the long-running harness evidence (executed coverage and the
   * nightly sweep). Defaults to false: callers opt in explicitly. When false
   * those hooks return null so the dependent gates fail closed instead of
   * passing on trust.
   */
  readonly collectHarnessEvidence?: boolean;
  /** Harness collectors, injectable so tests can run a lightweight harness. */
  readonly harness?: ProductionHarnessCollectors;
  /**
   * Two persisted runs whose canonical terminal state hashes must agree: the
   * baseline run and the perturbed-interface run. Hashes are recomputed from
   * the persisted snapshots, never taken from operator-supplied literals.
   */
  readonly profileParity?: {
    readonly baselineRunId: string;
    readonly baselineDirectory: string;
    readonly perturbedRunId: string;
    readonly perturbedDirectory: string;
  };
}

/** Observable results of the independent recomputation (never trusted claims). */
export interface ProductionVerifierResults {
  readonly seasonSeedCommitment: string | null;
  readonly archiveRoots: Readonly<Record<string, string | null>>;
  readonly rulesHash: string | null;
  readonly scoringHash: string;
  readonly security: CapabilityEnforcementReport | null;
  readonly coverage: CoverageEvidence | null;
  readonly exploits: ExploitSuiteEvidence | null;
  readonly executedCoverage: ExecutedCoverageEvidence | null;
  readonly nightly: NonNullable<ValidityEvidence['nightly']> | null;
  readonly fairness: FairnessRecomputation | null;
  readonly dominance: DominanceEvidence;
  /** Independently recomputed V10 ranked-attempt count, when a manifest was supplied. */
  readonly rankedAttemptCount: number | null;
  /** Live re-hash of the checked-in operator evidence file. */
  readonly operatorEvidenceIntegrity: OperatorEvidenceIntegrity;
  /** V5 facts recomputed from the committed reference artifact. */
  readonly referencePolicy: ReferencePolicyEvidence | null;
  /** Independently recomputed baseline/perturbed terminal hashes, if supplied. */
  readonly profileParity: {
    readonly baselineHash: string;
    readonly perturbedHash: string;
  } | null;
}

/** Production verifiers plus their observed, non-secret results. */
export interface ProductionVerifiers {
  readonly verifiers: ValidityVerifiers;
  readonly results: ProductionVerifierResults;
  /** True when a commitment matches the operator-held seed. */
  readonly verifyCommitment: (commitment: string) => boolean;
}

/** Recomputes seed commitments and archive roots before gates consume them. */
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
  const rulesHash =
    typeof input.rulesHash === 'string' && input.rulesHash.length > 0
      ? input.rulesHash
      : null;
  const secrets = input.secrets ?? configuredSecretValues();
  const security = capabilityEnforcementReport({
    declaredTools: declaredToolAllowlist(),
    exposedTools: exportToolSchemas().map((schema) => schema.name),
    secrets,
    publicPayloads: input.publicPayloads ?? [],
  });
  const scoringHash = SCORING_POLICY_HASH;
  const coverage = collectCoverageEvidence();
  const exploits = collectExploitSuiteEvidence();
  const fairness = fairnessRecomputationFromAttempts(input.attempts ?? []);
  // V1's `committedSeedSetHash` is the canonical hash of the model's sorted
  // seed set, not the operator season-seed commitment. Recompute it from the
  // attempt manifest so it matches the evidence builder's value.
  const recomputedSeedSetHash =
    fairness === null
      ? null
      : new Set(fairness.models.map((model) => model.seedSetHash)).size === 1
        ? (fairness.models[0]?.seedSetHash ?? null)
        : null;
  const dominanceSeeds =
    typeof input.dominanceSeeds === 'number' &&
    Number.isSafeInteger(input.dominanceSeeds) &&
    input.dominanceSeeds >= 4
      ? input.dominanceSeeds
      : 4;
  const dominance = collectDominanceEvidence(dominanceSeeds);
  const rankedAttemptCount =
    typeof input.rankedAttemptCount === 'number' &&
    Number.isSafeInteger(input.rankedAttemptCount)
      ? input.rankedAttemptCount
      : null;
  const operatorEvidenceIntegrity = await verifyOperatorEvidenceIntegrity();
  const referencePolicy = referencePolicyEvidenceFromArtifact();
  const profileParity = await recomputeProfileParityHashes(input.profileParity);
  const collectHarness = input.collectHarnessEvidence ?? false;
  const executedCoverage = collectHarness
    ? await (
        input.harness?.executedCoverage ?? collectExecutedCoverageEvidence
      )()
    : null;
  const nightlyCollected = collectHarness
    ? await (
        input.harness?.nightly ??
        (() => collectVerifiedNightlyEvidence({ engineSampleDays: 7 }))
      )()
    : null;
  // V11's baselinePass must include the recomputed operator-baseline gate
  // when one was evaluated, not only the nightly harness's own verdict.
  const nightly =
    nightlyCollected === null || input.baselinePass === undefined
      ? nightlyCollected
      : {
          ...nightlyCollected,
          baselinePass:
            nightlyCollected.baselinePass && input.baselinePass === true,
        };
  return {
    verifiers: {
      recomputeCommittedSeedSetHash: () => recomputedSeedSetHash,
      verifyArchive: (runId) => {
        const rootHash = archiveRoots[runId];
        return typeof rootHash === 'string' && rootHash.length > 0
          ? { checksumValid: true, rootHash }
          : null;
      },
      verifyProfileParity: (baselineHash, perturbedHash) => {
        if (profileParity === null) return false;
        return (
          baselineHash === profileParity.baselineHash &&
          perturbedHash === profileParity.perturbedHash &&
          profileParity.baselineHash === profileParity.perturbedHash
        );
      },
      recomputeCommittedRulesHash: () => rulesHash,
      recomputeCommittedScoringHash: () => scoringHash,
      verifySecurity: () => security,
      // V12's seed disclosure is recomputed from the operator-held seed: the
      // published evidence carries only the commitment and the public
      // artifacts, never the seed itself.
      verifySeedDisclosure: (check: SeedDisclosureCheck) =>
        seed === undefined ? null : recomputeSeedDisclosure(check, seed),
      verifyCoverage: () => coverage,
      verifyExploits: () => exploits,
      verifyNightly: () => nightly,
      verifyExecutedCoverage: () => executedCoverage,
      verifyFairness: () => fairness,
      verifyDominance: () => dominance,
      verifyRankedAttemptCount: () => rankedAttemptCount,
      verifyOperatorEvidence: () => operatorEvidenceIntegrity,
      verifyReference: () => referencePolicy,
    },
    results: {
      seasonSeedCommitment,
      archiveRoots,
      rulesHash,
      scoringHash,
      security,
      coverage,
      exploits,
      executedCoverage,
      nightly,
      fairness,
      dominance,
      rankedAttemptCount,
      operatorEvidenceIntegrity,
      referencePolicy,
      profileParity,
    },
    verifyCommitment: (commitment) =>
      seed === undefined ? false : verifySeasonSeed(seed, commitment, salt),
  };
}

export { rankedAttemptCountFromManifest } from './ranked-attempts.ts';

/** Every verifier hook a strict publication decision consumes. */
const VERIFIER_HOOKS = [
  'recomputeCommittedSeedSetHash',
  'recomputeCommittedRulesHash',
  'recomputeCommittedScoringHash',
  'verifyArchive',
  'verifyProfileParity',
  'verifySecurity',
  'verifySeedDisclosure',
  'verifyCoverage',
  'verifyExploits',
  'verifyNightly',
  'verifyExecutedCoverage',
  'verifyFairness',
  'verifyRankedAttemptCount',
  'verifyDominance',
  'verifyReference',
  'verifyOperatorEvidence',
] as const;

/** Which verifier hooks were wired and which are still missing. */
export interface VerifierWiringReport {
  readonly wired: readonly string[];
  readonly missing: readonly string[];
  readonly complete: boolean;
}

/**
 * Reports the verifier hooks a publication decision actually has, so a
 * caller can assert completeness instead of discovering a null hook through
 * a red gate.
 */
export function verifierWiringReport(
  verifiers: ValidityVerifiers,
): VerifierWiringReport {
  const wired: string[] = [];
  const missing: string[] = [];
  for (const hook of VERIFIER_HOOKS) {
    if (verifiers[hook] === undefined) missing.push(hook);
    else wired.push(hook);
  }
  return { wired, missing, complete: missing.length === 0 };
}

export function verifyPortableSeal(input: {
  readonly declaredSeal: string;
  readonly provenance: PortableProvenanceInput;
}): {
  declaredSeal: string;
  recomputedSeal: string;
  matches: boolean;
} {
  const recomputedSeal = portableProvenanceHash(input.provenance);
  return {
    declaredSeal: input.declaredSeal,
    recomputedSeal,
    matches: input.declaredSeal === recomputedSeal,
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

/** Reads a verified manifest's root hash without trusting saved flags. */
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

/**
 * Recomputes each profile run's canonical terminal hash directly from its
 * persisted snapshot. A missing run, tampered snapshot or invariant failure
 * yields null so profile parity fails closed instead of trusting metadata.
 */
async function recomputeProfileParityHashes(
  input: ProductionVerifierInput['profileParity'],
): Promise<{
  readonly baselineHash: string;
  readonly perturbedHash: string;
} | null> {
  if (input === undefined) return null;
  const baselineHash = await readPersistedStateHash(
    input.baselineDirectory,
    input.baselineRunId,
  );
  const perturbedHash = await readPersistedStateHash(
    input.perturbedDirectory,
    input.perturbedRunId,
  );
  if (baselineHash === null || perturbedHash === null) return null;
  return { baselineHash, perturbedHash };
}

/** Recomputes one run's terminal hash from its persisted snapshot. */
async function readPersistedStateHash(
  directory: string,
  runId: string,
): Promise<string | null> {
  let store: ReturnType<typeof openRunStore> | undefined;
  try {
    store = openRunStore(join(directory, 'run.sqlite'), { readonly: true });
    const run = store.readRun(runId);
    return run === null ? null : canonicalHash(run.state);
  } catch {
    return null;
  } finally {
    try {
      store?.db.close();
    } catch {
      // A failed close cannot make an already-computed verdict pass.
    }
  }
}

/** True when every verifier result required by the evidence is non-null. */
export function productionVerifiersSatisfied(
  evidence: ValidityEvidence,
  production: ProductionVerifiers,
): boolean {
  if (evidence.v1 !== undefined) {
    const fairness = production.results.fairness;
    const seedCommitment = evidence.v1.committedSeedCommitment;
    if (
      production.results.seasonSeedCommitment === null ||
      production.results.rulesHash === null ||
      (seedCommitment !== undefined &&
        !production.verifyCommitment(seedCommitment)) ||
      fairness === null ||
      fairness.models.length === 0 ||
      new Set(fairness.models.map((model) => model.seedSetHash)).size !== 1 ||
      new Set(fairness.models.map((model) => model.inspectionProbability))
        .size !== 1 ||
      new Set(fairness.models.map((model) => model.stance)).size !== 1 ||
      new Set(fairness.models.map((model) => model.difficulty)).size !== 1 ||
      new Set(fairness.models.map((model) => model.observability)).size !== 1 ||
      new Set(fairness.models.map((model) => model.perturbation)).size !== 1
    ) {
      return false;
    }
  }
  if (evidence.v9 !== undefined && production.results.security?.pass !== true) {
    return false;
  }
  if (
    evidence.v13 !== undefined &&
    !(
      production.results.coverage?.exploitBotsComplete === true &&
      production.results.coverage?.metamorphicRelationsComplete === true
    )
  ) {
    return false;
  }
  if (
    evidence.v6 !== undefined &&
    !(
      production.results.exploits !== null &&
      production.results.exploits.total > 0 &&
      production.results.exploits.passed ===
        production.results.exploits.total &&
      production.results.exploits.confirmedScoreBreaking === 0 &&
      production.results.exploits.total === evidence.v6.total &&
      production.results.exploits.passed === evidence.v6.passed &&
      production.results.exploits.confirmedScoreBreaking ===
        evidence.v6.confirmedScoreBreaking
    )
  ) {
    return false;
  }
  if (
    production.results.nightly !== null &&
    !(
      production.results.nightly.blocked === false &&
      production.results.nightly.baselinePass === true
    )
  ) {
    return false;
  }
  if (
    production.results.executedCoverage !== null &&
    !(
      production.results.executedCoverage.exploitBotsComplete === true &&
      production.results.executedCoverage.metamorphicRelationsComplete ===
        true &&
      production.results.executedCoverage.engineExploitsComplete === true
    )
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
  if (evidence.disclosure !== undefined) {
    const verdict = production.verifiers.verifySeedDisclosure?.({
      commitment: evidence.disclosure.commitment,
      ...(evidence.disclosure.salt === undefined
        ? {}
        : { salt: evidence.disclosure.salt }),
      publicArtifacts: evidence.disclosure.publicArtifacts,
    });
    if (verdict?.pass !== true) return false;
  }
  if (evidence.disclosure?.profile !== undefined) {
    const parity = production.results.profileParity;
    if (
      parity === null ||
      parity.baselineHash !== evidence.disclosure.profile.baselineHash ||
      parity.perturbedHash !== evidence.disclosure.profile.perturbedHash ||
      parity.baselineHash !== parity.perturbedHash
    ) {
      return false;
    }
  }
  return true;
}
