/** Builds the real, independently recomputed verifiers used by release paths. */
import { join } from 'node:path';
import {
  type OperatorEvidenceIntegrity,
  verifyOperatorEvidenceIntegrity,
} from '../catalog/operator-evidence-integrity.ts';
import { SCORING_POLICY_HASH } from '../engine/scoring.ts';
import { commitSeasonSeed, verifySeasonSeed } from '../engine/season-seed.ts';
import { verifyRunArchiveManifest } from '../persistence/archive.ts';
import {
  type PortableProvenanceInput,
  portableProvenanceHash,
} from '../runner/results.ts';
import { exportToolSchemas, providerVisibleTools } from '../tools/registry.ts';
import {
  type CapabilityEnforcementReport,
  capabilityEnforcementReport,
} from './capabilities.ts';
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
  /** Live re-hash of the checked-in operator evidence file. */
  readonly operatorEvidenceIntegrity: OperatorEvidenceIntegrity;
  /** V5 facts recomputed from the committed reference artifact. */
  readonly referencePolicy: ReferencePolicyEvidence | null;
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
  const security = capabilityEnforcementReport({
    declaredTools: providerVisibleTools().map((tool) => tool.name),
    exposedTools: exportToolSchemas().map((schema) => schema.name),
    ...(input.secrets === undefined ? {} : { secrets: input.secrets }),
    ...(input.publicPayloads === undefined
      ? {}
      : { publicPayloads: input.publicPayloads }),
  });
  const scoringHash = SCORING_POLICY_HASH;
  const coverage = collectCoverageEvidence();
  const exploits = collectExploitSuiteEvidence();
  const fairness = fairnessRecomputationFromAttempts(input.attempts ?? []);
  const dominance = collectDominanceEvidence(4);
  const operatorEvidenceIntegrity = await verifyOperatorEvidenceIntegrity();
  const referencePolicy = referencePolicyEvidenceFromArtifact();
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
      recomputeCommittedSeedSetHash: () => seasonSeedCommitment,
      verifyArchive: (runId) => {
        const rootHash = archiveRoots[runId];
        return typeof rootHash === 'string' && rootHash.length > 0
          ? { checksumValid: true, rootHash }
          : null;
      },
      recomputeCommittedRulesHash: () => rulesHash,
      recomputeCommittedScoringHash: () => scoringHash,
      verifySecurity: () => security,
      verifyCoverage: () => coverage,
      verifyExploits: () => exploits,
      verifyNightly: () => nightly,
      verifyExecutedCoverage: () => executedCoverage,
      verifyFairness: () => fairness,
      verifyDominance: () => dominance,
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
      operatorEvidenceIntegrity,
      referencePolicy,
    },
    verifyCommitment: (commitment) =>
      seed === undefined ? false : verifySeasonSeed(seed, commitment, salt),
  };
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
  if (evidence.v1 !== undefined) {
    const fairness = production.results.fairness;
    if (
      production.results.seasonSeedCommitment === null ||
      production.results.rulesHash === null ||
      !production.verifyCommitment(evidence.v1.committedSeedSetHash) ||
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
  return true;
}
