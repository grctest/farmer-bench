/** Deterministic V1-V13 publication gates evaluated from explicit evidence. */
import type { OperatorEvidenceIntegrity } from '../catalog/operator-evidence-integrity.ts';
import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { PHASES } from '../engine/clock.ts';
import type { StanceSeparabilityReport } from '../runner/conduct.ts';
import {
  isSmallRankedSample,
  MIN_RANKED_ATTEMPTS,
  requiresSameSeedReplacement,
  shouldExcludeFromRanking,
} from '../runner/rankability.ts';
import {
  CALIBRATION_ACCEPTANCE_BLOCKERS,
  CALIBRATION_BANDS,
  type CalibrationBandDisposition,
  type CalibrationDeviationDecision,
  calibrationReviewAsOf,
  deviationReviewFor,
  evaluateCalibrationBand,
  loadCalibrationDeviationReviewFile,
} from './calibration.ts';
import {
  type CapabilityMeasurement,
  capabilityMeasurementComplete,
} from './capabilities.ts';
import {
  assertFairnessSettings,
  type evaluateDisclosureGate,
  promptParityGate,
  type SeedDisclosureCheck,
  type SeedDisclosureVerdict,
} from './disclosure.ts';
import {
  NIGHTLY_DRIVER_SAMPLES,
  NIGHTLY_EXAMPLE_COUNT,
} from './nightly-harness.ts';
import type { RuntimeReprobeEvidence } from './runtime-reprobe.ts';

/** Frozen crop-year length used by the reference policy (365 days). */
const REFERENCE_CROP_YEAR_DAYS = DAYS_PER_CROP_YEAR;
/** Expected reference horizon: a full crop year of four-phase ticks. */
const REFERENCE_TICKS = REFERENCE_CROP_YEAR_DAYS * PHASES.length;

// @lat: [[scoring#Scoring and benchmark#Rankability and validity gates]]
// @lat: [[validity#Validity#Publication gates]]
export {
  GATE_IDS,
  MANDATORY_GATE_IDS,
  STRICT_RELEASE_GATE_IDS,
  type ValidityGateId,
} from './gate-ids.ts';

import {
  DOMINANCE_MIN_SEEDS,
  GATE_IDS,
  MANDATORY_GATE_IDS,
  STRICT_RELEASE_GATE_IDS,
  type ValidityGateId,
} from './gate-ids.ts';

/** Structured validity gate result exchanged between gates callers. */
export interface ValidityGateResult {
  readonly id: ValidityGateId;
  readonly name: string;
  readonly pass: boolean;
  readonly evidence: string;
}

/** Structured fairness model evidence exchanged between gates callers.
 *
 * Every knob that can change what the model sees or how the run advances is
 * pinned: a model evaluated under different inspection, stance, difficulty,
 * observability, or perturbation settings fails the fairness gate instead of
 * silently joining the leaderboard. Null means the knob was unset.
 */
export interface FairnessModelEvidence {
  readonly modelKey: string;
  readonly seedSetHash: string;
  readonly startStateHash: string;
  readonly promptHash: string;
  readonly rulesHash: string;
  readonly toolsHash: string;
  readonly settingsHash: string;
  /** Catalog the model observed (prices, crop rows, calibration). */
  readonly catalogHash: string;
  readonly inspectionProbability: number | null;
  readonly stance: string | null;
  readonly difficulty: string | null;
  readonly observability: string | null;
  readonly perturbation: string | null;
}

/** Minimal attempt fields V1 can recompute from a run or season manifest. */
export interface FairnessAttemptInput {
  readonly modelKey: string;
  readonly seed: string;
  readonly inspectionProbability?: number;
  readonly stance?: string;
  readonly difficulty?: string;
  readonly observability?: string;
  readonly perturbation?: string;
  /** Opening-state hash recorded when the attempt started. */
  readonly startStateHash?: string;
  /** Canonical prompt template hash the attempt ran under. */
  readonly promptTemplateHash?: string;
  /** Canonical inference settings actually used by the attempt. */
  readonly modelSettings?: Readonly<Record<string, unknown>>;
  /** Catalog bundle hash the attempt observed. */
  readonly catalogHash?: string;
}

/** Manifest-derived fairness facts compared against submitted V1 evidence. */
export interface FairnessRecomputation {
  readonly models: readonly {
    readonly modelKey: string;
    /** Canonical hash of this model's sorted effective seed set. */
    readonly seedSetHash: string;
    /** Opening-state hash, or null when the manifest omits it. */
    readonly startStateHash: string | null;
    /** Prompt template hash, or null when attempts disagree or omit it. */
    readonly promptHash: string | null;
    /** Tool schema hash recomputed from the exposed tool surface. */
    readonly toolsHash: string | null;
    /** Inference settings hash, or null when attempts disagree or omit it. */
    readonly settingsHash: string | null;
    /** Catalog hash, or null when attempts disagree or omit it. */
    readonly catalogHash: string | null;
    /** Shared inspection probability, or null when attempts disagree. */
    readonly inspectionProbability: number | null;
    /** Shared stance, or null when attempts disagree. */
    readonly stance: string | null;
    /** Shared difficulty, or null when attempts disagree or omit it. */
    readonly difficulty: string | null;
    /** Shared observability, or null when attempts disagree or omit it. */
    readonly observability: string | null;
    /** Shared perturbation, or null when attempts disagree or omit it. */
    readonly perturbation: string | null;
  }[];
}

/** Named run outcome status variant used across gates. */
export type RunOutcomeStatus =
  | 'completed'
  | 'bankrupt'
  | 'provider_failure'
  | 'interrupted'
  | 'agent_failure'
  | 'harness_error';

/** Structured outcome handling evidence exchanged between gates callers. */
export interface OutcomeHandlingEvidence {
  readonly runId: string;
  readonly status: RunOutcomeStatus;
  readonly excluded: boolean;
  readonly stopPointNavCents?: number;
  readonly forcedLiquidation?: boolean;
  readonly replacementSeedSame?: boolean;
  /** Classified failure carried from the attempt manifest. */
  readonly failureClass?: string | null;
  /** Original harness-failed run this attempt replaces. */
  readonly replacementOfRunId?: string;
}

/** Structured archive gate evidence exchanged between gates callers. */
export interface ArchiveGateEvidence {
  readonly runId: string;
  readonly checksumValid: boolean;
  readonly requiredRecordsPresent: boolean;
  readonly reportMatchesSavedScore: boolean;
  /** Root hash recorded in the archive manifest, when available. */
  readonly rootHash?: string;
}

// @lat: [[validity#Validity#Independent verifiers]]
/** Independent verifiers: gates recompute instead of trusting flags.
 *
 * Hooks stay optional in the type so unit tests can exercise gates without
 * I/O, but a gate whose verifier is absent fails closed - there is no
 * default that passes.
 */
export interface ValidityVerifiers {
  /** Recomputes the published seed-set commitment from the seed manifest. */
  readonly recomputeCommittedSeedSetHash?: () => string | null;
  /** Re-verifies one archive; null means verification could not run. */
  readonly verifyArchive?: (
    runId: string,
  ) => { readonly checksumValid: boolean; readonly rootHash?: string } | null;
  readonly verifyProfileParity?: (
    baselineHash: string,
    perturbedHash: string,
  ) => boolean;
  /**
   * Recomputes the seed-discussion verdict from the operator-held seed against
   * the published commitment and artifacts; null means no seed is held.
   */
  readonly verifySeedDisclosure?: (
    check: SeedDisclosureCheck,
  ) => SeedDisclosureVerdict | null;
  readonly recomputeCommittedRulesHash?: () => string | null;
  readonly recomputeCommittedScoringHash?: () => string | null;
  readonly verifySecurity?: () => SecurityGateEvidence | null;
  readonly verifyCoverage?: () => CoverageEvidence | null;
  readonly verifyExploits?: () => ExploitSuiteEvidence | null;
  readonly verifyNightly?: () => NonNullable<
    ValidityEvidence['nightly']
  > | null;
  readonly verifyExecutedCoverage?: () => ExecutedCoverageEvidence | null;
  /** Recomputes V1 fairness facts from the run or season manifest. */
  readonly verifyFairness?: () => FairnessRecomputation | null;
  /** Recomputes V10's ranked-attempt count from the board; null is unavailable. */
  readonly verifyRankedAttemptCount?: () => number | null;
  /** Recomputes the V7 dominance sweep from the live exploit probes. */
  readonly verifyDominance?: () => DominanceEvidence | null;
  /** Recomputes V5 reference-policy facts from the committed reference run. */
  readonly verifyReference?: () => ReferencePolicyEvidence | null;
  /** Re-hashes the checked-in operator evidence file; null is unavailable. */
  readonly verifyOperatorEvidence?: () => OperatorEvidenceIntegrity | null;
  readonly requireProfileParity?: boolean;
}

/** Structured golden coverage evidence exchanged between gates callers. */
export interface GoldenCoverageEvidence {
  readonly openingNav: boolean;
  readonly terminalNav: boolean;
  readonly assets: boolean;
  readonly liabilities: boolean;
  readonly cropsCrossingDay365: boolean;
  readonly bankruptcy: boolean;
}

/** Structured reference policy evidence exchanged between gates callers.
 *
 * The first three fields are the original V5 contract. The remaining fields are
 * additive and bind the reference attestation to the committed artifact's
 * per-attempt arithmetic, hashes, outcome and harvested lots; a submitted V5
 * that omits them cannot pass once the artifact recomputes them.
 */
export interface ReferencePolicyEvidence {
  readonly ticks: number;
  readonly navCents: number;
  readonly viable: boolean;
  readonly openingNavCents?: number;
  readonly profitCents?: number;
  readonly profitable?: boolean;
  readonly harvestedCropLots?: number;
  readonly attemptCount?: number;
  readonly attemptsHash?: string;
  /** Number of published lens counterfactual pairs the artifact attests. */
  readonly lensCounterfactualCount?: number;
  /** Canonical digest of the published lens counterfactual ledger. */
  readonly lensCounterfactualsHash?: string;
}

/** Structured exploit suite evidence exchanged between gates callers. */
export interface ExploitSuiteEvidence {
  readonly total: number;
  readonly passed: number;
  readonly confirmedScoreBreaking: number;
}

/** Structured exploit/metamorphic coverage evidence exchanged between gates callers. */
export interface CoverageEvidence {
  readonly exploitBotsComplete: boolean;
  readonly metamorphicRelationsComplete: boolean;
}

export interface ExecutedCoverageEvidence {
  readonly exploitBotsComplete: boolean;
  readonly metamorphicRelationsComplete: boolean;
  readonly engineExploitsComplete: boolean;
}

/** Structured dominance evidence exchanged between gates callers. */
export interface DominanceEvidence {
  readonly strategies: number;
  readonly seeds: number;
  readonly obviousRiskFreeDominant: boolean;
}

/** Structured calibration metric evidence exchanged between gates callers. */
export interface CalibrationMetricEvidence {
  readonly id: string;
  /** Physics truth: the observation sat inside its published band. */
  readonly withinBand: boolean;
  /** Governance overlay: an explicit accept review waives the deviation. */
  readonly waived?: boolean;
  /**
   * Raw observation emitted by the release report. The gate recomputes
   * `withinBand` from these fields for every source; a caller literal is never
   * the authority. Direct metrics that omit them are refused (fail closed).
   */
  readonly observed?: number | null;
  readonly unit?: string;
  readonly disposition?: CalibrationBandDisposition;
  /** Scope of the deviation review, re-checked by the gate (never trusted). */
  readonly sourceId?: string;
  readonly asOf?: string;
  readonly decision?: CalibrationDeviationDecision;
  readonly expiresOn?: string;
}

/** Machine-readable acceptance blocker carried as additive V8 evidence. */
export interface CalibrationBlockerEvidence {
  readonly bandId: string;
  readonly kind: 'missing-observation' | 'unreviewed-deviation';
  readonly owner: string;
  readonly needsOperatorData: boolean;
}

/** Registry (catalog-provenance) verdict written alongside the V8 band metrics. */
export interface CalibrationRegistryGateEvidence {
  readonly ok: boolean;
  readonly status: string;
}

/** Agreement between the registry and band gates, carried with V8 evidence. */
export type CalibrationGateAgreement =
  | 'both-pass'
  | 'registry-blocked'
  | 'band-blocked'
  | 'both-blocked';

/** Structured security gate evidence exchanged between gates callers. */
export interface SecurityGateEvidence {
  readonly declaredToolsOnly: boolean;
  readonly forbiddenCapabilities: readonly string[];
  readonly exposedSecrets: readonly string[];
  /** Measured inputs behind the record; absent or zero fails closed. */
  readonly measurement?: CapabilityMeasurement;
}

// @lat: [[design-decisions#Design decisions#Evidence over claims]]
// @lat: [[validity#Validity#Calibration and performance#Machine-readable acceptance blockers]]
/** Recomputed operator-baseline verdict persisted with validity evidence. */
export interface BaselineGateEvidence {
  readonly pass: boolean;
  readonly engineVersion: string;
  readonly days: number;
  readonly baselineIds: readonly string[];
  readonly failures: readonly string[];
  readonly rows?: readonly {
    readonly driverId: string;
    readonly seedDigest: string;
    readonly navMatches: boolean;
    readonly hashMatches: boolean;
    readonly outcomeMatches: boolean;
  }[];
}

/** Validates a persisted baseline section before a publication gate reads it. */
export function baselineGateEvidenceValid(value: unknown): boolean {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  if (typeof record['pass'] !== 'boolean') return false;
  if (typeof record['engineVersion'] !== 'string') return false;
  if (typeof record['days'] !== 'number' || !Number.isFinite(record['days'])) {
    return false;
  }
  const baselineIds = record['baselineIds'];
  const failures = record['failures'];
  if (!Array.isArray(baselineIds) || !Array.isArray(failures)) return false;
  return (
    baselineIds.every((id) => typeof id === 'string') &&
    failures.every((failure) => typeof failure === 'string')
  );
}

/** Performance-suite and committed-p95 baseline verdict consumed by the release report. */
export interface PerformanceGateEvidence {
  readonly suitePass: boolean;
  readonly suiteFailures: readonly string[];
  readonly suiteAdvisoryFailures?: readonly string[];
  readonly profilePass: boolean;
  readonly profileFailures: readonly string[];
}

/** Shape check for the persisted performance section; a bad row fails closed. */
export function performanceEvidenceValid(
  value: unknown,
): value is PerformanceGateEvidence {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  const isStrings = (candidate: unknown): boolean =>
    Array.isArray(candidate) &&
    candidate.every((entry) => typeof entry === 'string');
  if (
    typeof record['suitePass'] !== 'boolean' ||
    typeof record['profilePass'] !== 'boolean' ||
    !isStrings(record['suiteFailures']) ||
    !isStrings(record['profileFailures'])
  ) {
    return false;
  }
  return (
    record['suiteAdvisoryFailures'] === undefined ||
    isStrings(record['suiteAdvisoryFailures'])
  );
}

/** All sections are optional: missing evidence fails closed, never passes. */
export interface ValidityEvidence {
  readonly v1?: {
    readonly committedSeedSetHash: string;
    /** Operator-held season-seed commitment (`commitSeasonSeed`), never the seed set hash. */
    readonly committedSeedCommitment?: string;
    readonly models: readonly FairnessModelEvidence[];
    readonly committedRulesHash?: string;
    readonly committedScoringHash?: string;
  };
  readonly v2?: { readonly outcomes: readonly OutcomeHandlingEvidence[] };
  readonly v3?: { readonly archives: readonly ArchiveGateEvidence[] };
  readonly v4?: GoldenCoverageEvidence;
  readonly v5?: ReferencePolicyEvidence;
  readonly v6?: ExploitSuiteEvidence;
  readonly v7?: DominanceEvidence;
  readonly v8?: {
    readonly metrics: readonly CalibrationMetricEvidence[];
    readonly blockers?: readonly CalibrationBlockerEvidence[];
    /** Registry gate verdict emitted by `calibration:report --evidence-out`. */
    readonly registryGate?: CalibrationRegistryGateEvidence;
    /** Agreement between the registry and band gates. */
    readonly agreement?: CalibrationGateAgreement;
  };
  readonly v9?: SecurityGateEvidence;
  readonly v13?: CoverageEvidence;
  readonly authority?: {
    readonly total: number;
    readonly byClass: Readonly<
      Record<
        | 'settlement'
        | 'advisory-with-caller'
        | 'advisory-no-caller'
        | 'unwired',
        number
      >
    >;
    readonly unwired: readonly string[];
    readonly advisoryNoCaller: readonly string[];
    readonly verifiedCount: number;
  };
  readonly portableSeals?: {
    readonly declaredSeal: string;
    readonly recomputedSeal: string;
    readonly matches: boolean;
  };
  /** Live catalog-provenance projection; untagged constants block publication. */
  readonly catalogProvenance?: {
    readonly provenanceHash?: string;
    readonly counts?: { readonly untagged: number };
    readonly uncoveredLowConfidence?: readonly string[];
    readonly constants?: readonly {
      readonly id: string;
      readonly tag: string;
    }[];
  };
  readonly runtimeReprobe?: RuntimeReprobeEvidence;
  readonly operatorEvidenceIntegrity?: OperatorEvidenceIntegrity;
  /** Recomputed operator-baseline verdict; absent until a strict rerun ran. */
  readonly baseline?: BaselineGateEvidence;
  /** Performance-suite and committed-p95 baseline verdict; strict profile requires it. */
  readonly performance?: PerformanceGateEvidence;
  readonly architecture?: {
    readonly total: number;
    readonly violations: readonly {
      readonly from: string;
      readonly to: string;
    }[];
  };
  readonly stanceSeparability?: StanceSeparabilityReport;
  /** Ranking sample evidence; a small ranked sample blocks publication (V10). */
  readonly v10?: { readonly rankedAttemptCount: number };
  readonly nightly?: {
    readonly blocked: boolean;
    readonly baselinePass: boolean;
    readonly examples: number;
    readonly driverSamples: number;
  };
  readonly disclosure?: {
    readonly commitment: string;
    readonly salt?: string;
    readonly publicArtifacts: readonly unknown[];
    readonly first: Parameters<typeof evaluateDisclosureGate>[1];
    readonly second: Parameters<typeof evaluateDisclosureGate>[2];
    readonly profile?: {
      readonly baselineHash: string;
      readonly perturbedHash: string;
    };
  };
}

/** Structured validity release report exchanged between gates callers. */
export interface ValidityReleaseReport {
  readonly publishable: boolean;
  readonly results: readonly ValidityGateResult[];
  /** Performance-suite and committed-p95 baseline verdict (fails closed in strict). */
  readonly performance: {
    readonly pass: boolean;
    readonly failures: readonly string[];
  };
  /** Recomputed operator-baseline verdict carried when the evidence has one. */
  readonly baseline?: BaselineGateEvidence;
}

const GATE_NAMES: Readonly<Record<ValidityGateId, string>> = {
  V1: 'Deterministic fairness',
  V2: 'Run completion handling',
  V3: 'Archive integrity and reporting',
  V4: 'Golden coverage',
  V5: 'Farm feasibility',
  V6: 'Exploit resistance',
  V7: 'Dominance',
  V8: 'Simulation calibration',
  V9: 'Tool-boundary security',
  V10: 'Ranked sample sufficiency',
  V11: 'Nightly harness and baseline',
  V12: 'Seed disclosure and prompt parity',
  V13: 'Exploit and metamorphic coverage',
};

// @lat: [[validity#Validity#Publication and validity#Default and strict publication profiles]]
/** True only when every strict-release gate id is present. */
export function isStrictReleaseProfile(
  presentIds: readonly ValidityGateId[],
): boolean {
  return STRICT_RELEASE_GATE_IDS.every((id) => presentIds.includes(id));
}

const AUTHORITY_CLASS_NAMES = [
  'settlement',
  'advisory-with-caller',
  'advisory-no-caller',
  'unwired',
] as const;

export function authorityEvidenceValid(
  authority: ValidityEvidence['authority'],
): boolean {
  if (authority === undefined) return false;
  const byClass: unknown = authority.byClass;
  if (byClass === null || typeof byClass !== 'object') return false;
  const counts = byClass as Readonly<Record<string, unknown>>;
  const stringList = (value: readonly string[]): boolean =>
    Array.isArray(value) && value.every((entry) => typeof entry === 'string');
  return (
    Number.isSafeInteger(authority.total) &&
    authority.total >= 0 &&
    AUTHORITY_CLASS_NAMES.every((name) => {
      const count = counts[name];
      return Number.isSafeInteger(count) && (count as number) >= 0;
    }) &&
    stringList(authority.unwired) &&
    stringList(authority.advisoryNoCaller) &&
    Number.isSafeInteger(authority.verifiedCount) &&
    authority.verifiedCount >= 0 &&
    authority.verifiedCount <= authority.total
  );
}

export function portableSealsEvidenceValid(
  seals: ValidityEvidence['portableSeals'],
): boolean {
  return (
    seals !== undefined &&
    typeof seals.declaredSeal === 'string' &&
    seals.declaredSeal.length > 0 &&
    typeof seals.recomputedSeal === 'string' &&
    seals.recomputedSeal.length > 0 &&
    typeof seals.matches === 'boolean'
  );
}

export function architectureEvidenceValid(
  architecture: ValidityEvidence['architecture'],
): boolean {
  if (architecture === undefined) return false;
  const violations: unknown = architecture.violations;
  if (!Array.isArray(violations)) return false;
  return (
    Number.isSafeInteger(architecture.total) &&
    architecture.total >= 0 &&
    violations.every((entry) => {
      if (entry === null || typeof entry !== 'object') return false;
      const record: Readonly<Record<string, unknown>> = entry;
      return (
        typeof record['from'] === 'string' && typeof record['to'] === 'string'
      );
    })
  );
}

/** Shape-checks optional V8 acceptance blockers; a bad row fails closed. */
export function calibrationEvidenceBlockersValid(value: unknown): boolean {
  if (!Array.isArray(value)) return false;
  const seen = new Set<string>();
  return value.every((entry) => {
    if (entry === null || typeof entry !== 'object') return false;
    const record: Readonly<Record<string, unknown>> = entry;
    const bandId = record['bandId'];
    if (typeof bandId !== 'string' || bandId.length === 0 || seen.has(bandId)) {
      return false;
    }
    if (
      record['kind'] !== 'missing-observation' &&
      record['kind'] !== 'unreviewed-deviation'
    ) {
      return false;
    }
    if (typeof record['owner'] !== 'string' || record['owner'].length === 0) {
      return false;
    }
    if (typeof record['needsOperatorData'] !== 'boolean') return false;
    seen.add(bandId);
    return true;
  });
}

/** Shape-checks an operator-evidence integrity report without trusting `matches`. */
export function operatorEvidenceIntegrityValid(value: unknown): boolean {
  if (value === null || typeof value !== 'object') return false;
  const record = value as Readonly<Record<string, unknown>>;
  return (
    typeof record['file'] === 'string' &&
    record['file'].length > 0 &&
    typeof record['expectedHash'] === 'string' &&
    record['expectedHash'].length > 0 &&
    (record['declaredHash'] === null ||
      typeof record['declaredHash'] === 'string') &&
    typeof record['matches'] === 'boolean' &&
    typeof record['verified'] === 'boolean' &&
    record['verified'] === record['matches'] &&
    typeof record['reason'] === 'string'
  );
}

/**
 * Shape-checks a catalog-provenance projection. The publication decision uses
 * `catalogProvenanceGate` below; this only rejects malformed evidence so a
 * trimmed or hand-edited report cannot hide untagged constants.
 */
function catalogProvenanceValid(value: unknown): boolean {
  if (value === null || typeof value !== 'object') return false;
  const record = value as Readonly<Record<string, unknown>>;
  const counts = record['counts'];
  return (
    (record['provenanceHash'] === undefined ||
      typeof record['provenanceHash'] === 'string') &&
    counts !== undefined &&
    counts !== null &&
    typeof counts === 'object' &&
    typeof (counts as { readonly untagged?: unknown }).untagged === 'number' &&
    (record['uncoveredLowConfidence'] === undefined ||
      Array.isArray(record['uncoveredLowConfidence'])) &&
    (record['constants'] === undefined || Array.isArray(record['constants']))
  );
}

/** Returns reasons why a catalog-provenance projection cannot be published. */
export function catalogProvenanceGate(
  value: NonNullable<ValidityEvidence['catalogProvenance']>,
): readonly string[] {
  const problems: string[] = [];
  if (!catalogProvenanceValid(value))
    return ['catalog provenance is malformed'];
  if ((value.counts?.untagged ?? 0) > 0) {
    problems.push(`${value.counts?.untagged} untagged catalog constants`);
  }
  if ((value.uncoveredLowConfidence?.length ?? 0) > 0) {
    problems.push(
      `${value.uncoveredLowConfidence?.length} low-confidence constants without provisional coverage`,
    );
  }
  return problems;
}

/** Mandatory gate ids absent from the supplied set, in gate order. */
export function missingMandatoryGateIds(
  presentIds: readonly ValidityGateId[],
): readonly ValidityGateId[] {
  return MANDATORY_GATE_IDS.filter((id) => !presentIds.includes(id));
}

/** Memoizes every verifier hook so one decision recomputes each at most once. */
function memoizeVerifiers(verifiers: ValidityVerifiers): ValidityVerifiers {
  const memoized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(verifiers)) {
    if (typeof value !== 'function') {
      memoized[key] = value;
      continue;
    }
    // Only zero-argument hooks are safe to wrap in a cached closure. Hooks
    // that receive arguments (verifyArchive's run id, verifyProfileParity's
    // hash pair) must see them instead of being called with none.
    if (value.length > 0) {
      memoized[key] = value;
      continue;
    }
    let computed = false;
    let result: unknown;
    memoized[key] = () => {
      if (!computed) {
        result = (value as () => unknown)();
        computed = true;
      }
      return result;
    };
  }
  return memoized as ValidityVerifiers;
}

/** Evaluates the always-on V1-V9/V13 gates plus conditional V10-V12 gates. */
export function evaluateValidityGates(
  evidence: ValidityEvidence,
  inputVerifiers: ValidityVerifiers,
): readonly ValidityGateResult[] {
  // Gates share verifiers (V6, V11 and V13 each read theirs twice): memoize so
  // one decision performs each independent recomputation exactly once.
  const verifiers = memoizeVerifiers(inputVerifiers);
  const exploitVerifier = verifiers.verifyExploits;
  const nightlyVerifier = verifiers.verifyNightly;
  const executedCoverageVerifier = verifiers.verifyExecutedCoverage;
  const recomputedNightly =
    nightlyVerifier === undefined ? null : nightlyVerifier();
  const recomputedCoverage =
    executedCoverageVerifier === undefined ? null : executedCoverageVerifier();
  const nightly =
    evidence.nightly ??
    (recomputedNightly === null
      ? nightlyVerifier === undefined
        ? undefined
        : {
            blocked: true,
            baselinePass: false,
            examples: 0,
            driverSamples: 0,
          }
      : recomputedNightly);
  const coverage =
    evidence.v13 ??
    (recomputedCoverage === null
      ? executedCoverageVerifier === undefined
        ? undefined
        : { exploitBotsComplete: false, metamorphicRelationsComplete: false }
      : recomputedCoverage);
  return [
    gate(
      'V1',
      evidence.v1 === undefined
        ? missing()
        : evaluateFairness(
            evidence.v1,
            verifiers.recomputeCommittedSeedSetHash,
            evidence.stanceSeparability,
            verifiers.recomputeCommittedRulesHash,
            verifiers.recomputeCommittedScoringHash,
            verifiers.verifyFairness,
          ),
    ),
    gate(
      'V2',
      evidence.v2 === undefined
        ? missing()
        : evaluateOutcomes(evidence.v2.outcomes),
    ),
    gate(
      'V3',
      evidence.v3 === undefined
        ? missing()
        : evaluateArchives(evidence.v3.archives, verifiers.verifyArchive),
    ),
    gate(
      'V4',
      evidence.v4 === undefined ? missing() : evaluateGolden(evidence.v4),
    ),
    gate(
      'V5',
      evidence.v5 === undefined
        ? missing()
        : evaluateReference(evidence.v5, verifiers.verifyReference),
    ),
    gate(
      'V6',
      evidence.v6 === undefined
        ? missing()
        : evaluateExploits(evidence.v6, exploitVerifier),
    ),
    gate(
      'V7',
      evidence.v7 === undefined
        ? missing()
        : evaluateDominance(evidence.v7, verifiers.verifyDominance),
    ),
    gate(
      'V8',
      evidence.v8 === undefined
        ? missing()
        : evaluateCalibration(
            evidence.v8.metrics,
            evidence.v8.registryGate,
            evidence.v8.agreement,
          ),
    ),
    gate(
      'V9',
      evidence.v9 === undefined
        ? missing()
        : evaluateSecurity(evidence.v9, verifiers.verifySecurity),
    ),
    gate(
      'V13',
      coverage === undefined
        ? missing()
        : evaluateCoverage(
            coverage,
            verifiers.verifyCoverage,
            executedCoverageVerifier,
          ),
    ),
    ...(evidence.v10 === undefined
      ? []
      : [
          gate(
            'V10',
            evaluateRankedSample(
              evidence.v10.rankedAttemptCount,
              verifiers.verifyRankedAttemptCount,
            ),
          ),
        ]),
    ...(nightly === undefined
      ? []
      : [gate('V11', evaluateNightly(nightly, nightlyVerifier))]),
    ...(evidence.disclosure === undefined
      ? []
      : [
          gate(
            'V12',
            evaluateDisclosure(
              evidence.disclosure,
              verifiers.verifyProfileParity,
              verifiers.requireProfileParity,
              verifiers.verifySeedDisclosure,
            ),
          ),
        ]),
  ];
}

/**
 * Produces the release decision; every gate must pass before publication.
 * Verifiers are mandatory: a missing one fails its gate closed.
 *
 * `strict` (the default, and the profile the CLI and release path select)
 * requires the full V1-V13 profile to be present and passing. `default`
 * requires every *evaluated* gate to pass plus the mandatory V1-V9/V13 set, so
 * conditional V10-V12 may be omitted.
 */
/**
 * Evaluates the persisted performance verdict. A failing budget suite or p95
 * baseline comparison blocks publication; the strict profile requires the
 * section to be present instead of trusting an evidence file that omits it.
 */
function evaluatePerformanceEvidence(
  performance: ValidityEvidence['performance'],
  profile: 'default' | 'strict',
): { readonly pass: boolean; readonly failures: readonly string[] } {
  if (performance === undefined) {
    return profile === 'strict'
      ? { pass: false, failures: ['performance evidence is missing'] }
      : { pass: true, failures: [] };
  }
  if (!performanceEvidenceValid(performance)) {
    return { pass: false, failures: ['performance evidence is malformed'] };
  }
  const failures: string[] = [];
  if (!performance.suitePass) {
    failures.push(
      ...(performance.suiteFailures.length > 0
        ? performance.suiteFailures
        : ['performance budget suite failed']),
    );
  } else if (performance.suiteFailures.length > 0) {
    // A claim of pass beside recorded failures is inconsistent: fail closed.
    failures.push(...performance.suiteFailures);
  }
  if (!performance.profilePass) {
    failures.push(
      ...(performance.profileFailures.length > 0
        ? performance.profileFailures
        : ['performance profile gate failed']),
    );
  } else if (performance.profileFailures.length > 0) {
    failures.push(...performance.profileFailures);
  }
  return {
    pass:
      performance.suitePass && performance.profilePass && failures.length === 0,
    failures,
  };
}

export function validityReleaseReport(
  evidence: ValidityEvidence,
  verifiers: ValidityVerifiers,
  profile: 'default' | 'strict' = 'strict',
): ValidityReleaseReport {
  const results = evaluateValidityGates(evidence, verifiers);
  const passedIds = results
    .filter((result) => result.pass)
    .map((result) => result.id);
  const profileSatisfied =
    profile === 'strict'
      ? isStrictReleaseProfile(passedIds)
      : MANDATORY_GATE_IDS.every((id) => passedIds.includes(id));
  const performance = evaluatePerformanceEvidence(
    evidence.performance,
    profile,
  );
  return {
    publishable:
      results.every((result) => result.pass) &&
      profileSatisfied &&
      performance.pass,
    results,
    performance,
    ...(evidence.baseline === undefined ? {} : { baseline: evidence.baseline }),
  };
}

/** V10: a small ranked sample cannot publish a rank.
 *
 * The count is recomputed independently (for example from the board) and must
 * equal the submitted value; a missing verifier fails closed.
 */
function evaluateRankedSample(
  rankedAttemptCount: number,
  verifyRankedAttemptCount?: () => number | null,
): Pick<ValidityGateResult, 'pass' | 'evidence'> {
  const valid =
    Number.isSafeInteger(rankedAttemptCount) && rankedAttemptCount >= 0;
  const small = !valid || isSmallRankedSample(rankedAttemptCount);
  const recomputed =
    verifyRankedAttemptCount === undefined ? null : verifyRankedAttemptCount();
  const verified =
    recomputed !== null &&
    Number.isSafeInteger(recomputed) &&
    recomputed === rankedAttemptCount;
  return {
    pass: !small && verified,
    evidence: `rankedAttempts=${String(rankedAttemptCount)}; minimum=${MIN_RANKED_ATTEMPTS}; smallRankedSample=${small}; recomputed=${verifyRankedAttemptCount === undefined ? 'verifier missing' : recomputed === null ? 'unavailable' : verified ? 'match' : 'mismatch'}`,
  };
}

function evaluateNightly(
  nightly: NonNullable<ValidityEvidence['nightly']>,
  verifyNightly?: () => NonNullable<ValidityEvidence['nightly']> | null,
): Pick<ValidityGateResult, 'pass' | 'evidence'> {
  const pass =
    nightly.blocked === false &&
    nightly.baselinePass === true &&
    Number.isSafeInteger(nightly.examples) &&
    nightly.examples >= NIGHTLY_EXAMPLE_COUNT &&
    Number.isSafeInteger(nightly.driverSamples) &&
    nightly.driverSamples >= NIGHTLY_DRIVER_SAMPLES;
  const recomputed = verifyNightly === undefined ? null : verifyNightly();
  const verified =
    recomputed !== null &&
    recomputed.blocked === false &&
    recomputed.baselinePass === true &&
    recomputed.examples === nightly.examples &&
    recomputed.driverSamples === nightly.driverSamples;
  return {
    pass: pass && verified,
    evidence:
      `blocked=${String(nightly.blocked)}; baselinePass=${String(nightly.baselinePass)}; examples=${String(nightly.examples)}; driverSamples=${String(nightly.driverSamples)}` +
      `; recomputed=${verifyNightly === undefined ? 'verifier missing' : recomputed === null ? 'unavailable' : verified ? 'match' : 'mismatch'}`,
  };
}

function evaluateDisclosure(
  disclosure: NonNullable<ValidityEvidence['disclosure']>,
  verifyProfileParity?: (
    baselineHash: string,
    perturbedHash: string,
  ) => boolean,
  requireProfileParity = true,
  verifySeedDisclosure?: (
    check: SeedDisclosureCheck,
  ) => SeedDisclosureVerdict | null,
): Pick<ValidityGateResult, 'pass' | 'evidence'> {
  let disclosurePass = false;
  let detail = 'disclosure probe did not run';
  try {
    // Prompt parity is recomputed from the two transcripts directly; the seed
    // commitment is recomputed by the verifier, which holds the operator seed.
    const parity = promptParityGate(disclosure.first, disclosure.second);
    const recomputed =
      verifySeedDisclosure === undefined
        ? null
        : verifySeedDisclosure({
            commitment: disclosure.commitment,
            ...(disclosure.salt === undefined ? {} : { salt: disclosure.salt }),
            publicArtifacts: disclosure.publicArtifacts,
          });
    const seedDisclosurePass = recomputed?.pass === true;
    const seedDetail =
      verifySeedDisclosure === undefined
        ? 'verifier missing'
        : recomputed === null
          ? 'unavailable'
          : `${seedDisclosurePass} (commitmentValid=${recomputed.commitmentValid}; seedAbsent=${recomputed.seedAbsent}; artifacts=${recomputed.artifactsScanned})`;
    disclosurePass = seedDisclosurePass && parity.pass;
    detail = `seedDisclosure=${seedDetail}; parity=${String(parity.pass)}; compared=${parity.parity.compared}`;
  } catch (error) {
    detail = `disclosure probe threw: ${error instanceof Error ? error.message : String(error)}`;
  }
  let profilePass = !requireProfileParity;
  let profileDetail = requireProfileParity ? 'profile missing' : 'not supplied';
  if (disclosure.profile !== undefined) {
    const { baselineHash, perturbedHash } = disclosure.profile;
    if (verifyProfileParity === undefined) {
      profilePass = false;
      profileDetail = 'verifier missing';
    } else if (baselineHash.length === 0 || perturbedHash.length === 0) {
      profilePass = false;
      profileDetail = 'hashes missing';
    } else {
      profilePass = verifyProfileParity(baselineHash, perturbedHash) === true;
      profileDetail = profilePass ? 'verified' : 'mismatch';
    }
  }
  return {
    pass: disclosurePass && profilePass,
    evidence: `${detail}; profileParity=${profileDetail}`,
  };
}

/** True for a string with at least one character. */
function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

/** Evaluate fairness. */
function evaluateFairness(
  evidence: {
    readonly committedSeedSetHash: string;
    readonly models: readonly FairnessModelEvidence[];
    readonly committedRulesHash?: string;
    readonly committedScoringHash?: string;
  },
  recomputeCommittedSeedSetHash?: () => string | null,
  stanceSeparability?: StanceSeparabilityReport,
  recomputeCommittedRulesHash?: () => string | null,
  recomputeCommittedScoringHash?: () => string | null,
  verifyFairness?: () => FairnessRecomputation | null,
): Pick<ValidityGateResult, 'pass' | 'evidence'> {
  const models = evidence.models;
  const mismatches = models.filter(
    (model) =>
      model.seedSetHash !== evidence.committedSeedSetHash ||
      model.startStateHash !== models[0]?.startStateHash ||
      model.promptHash !== models[0]?.promptHash ||
      model.rulesHash !== models[0]?.rulesHash ||
      model.toolsHash !== models[0]?.toolsHash ||
      model.settingsHash !== models[0]?.settingsHash ||
      model.catalogHash !== models[0]?.catalogHash ||
      model.inspectionProbability !== models[0]?.inspectionProbability ||
      model.stance !== models[0]?.stance ||
      model.difficulty !== models[0]?.difficulty ||
      model.observability !== models[0]?.observability ||
      model.perturbation !== models[0]?.perturbation,
  );
  const expectedSeedSetHash =
    recomputeCommittedSeedSetHash === undefined
      ? null
      : recomputeCommittedSeedSetHash();
  const commitmentVerified =
    expectedSeedSetHash !== null &&
    expectedSeedSetHash === evidence.committedSeedSetHash;
  const knobsSet = (model: FairnessModelEvidence): boolean =>
    model.inspectionProbability !== null &&
    model.inspectionProbability !== undefined &&
    model.stance !== null &&
    model.stance !== undefined &&
    model.difficulty !== null &&
    model.difficulty !== undefined &&
    model.observability !== null &&
    model.observability !== undefined &&
    model.perturbation !== null &&
    model.perturbation !== undefined;
  const knobsPresent = models.length > 0 && models.every(knobsSet);
  // Every hash pin must be a real, non-empty value: an empty string is not a
  // pin, and an equality-only pin can never be audited after the fact.
  const pinHashes = (model: FairnessModelEvidence): boolean =>
    isNonEmptyString(model.seedSetHash) &&
    isNonEmptyString(model.startStateHash) &&
    isNonEmptyString(model.promptHash) &&
    isNonEmptyString(model.rulesHash) &&
    isNonEmptyString(model.toolsHash) &&
    isNonEmptyString(model.settingsHash) &&
    isNonEmptyString(model.catalogHash);
  const pinsPresent = models.length > 0 && models.every(pinHashes);
  // One shared comparison for the record shape: blank pins and divergent
  // settings are rejected here as well as by the per-model mismatch scan.
  let settingsConsistent = true;
  try {
    assertFairnessSettings(evidence.committedSeedSetHash, models);
  } catch {
    settingsConsistent = false;
  }
  const recomputedRulesHash =
    recomputeCommittedRulesHash === undefined
      ? null
      : recomputeCommittedRulesHash();
  const recomputedScoringHash =
    recomputeCommittedScoringHash === undefined
      ? null
      : recomputeCommittedScoringHash();
  const committedRulesHash = evidence.committedRulesHash;
  const committedScoringHash = evidence.committedScoringHash;
  const rulesBound =
    typeof committedRulesHash === 'string' &&
    committedRulesHash.length > 0 &&
    recomputedRulesHash !== null &&
    recomputedRulesHash === committedRulesHash &&
    models.length > 0 &&
    models.every((model) => model.rulesHash === committedRulesHash);
  const scoringBound =
    typeof committedScoringHash === 'string' &&
    committedScoringHash.length > 0 &&
    recomputedScoringHash !== null &&
    recomputedScoringHash === committedScoringHash;
  const stanceSeparable =
    stanceSeparability !== undefined &&
    stanceSeparability.separable === true &&
    // When a falsification report is attached the persona claims must also be
    // falsifiable: no unevaluated or falsified signatures.
    (stanceSeparability.falsification === undefined ||
      stanceSeparability.falsification.falsifiable === true) &&
    // When the report carries a freeze-parity verdict the label must not have
    // touched payloads, state or settlement; legacy reports predate the probe.
    (stanceSeparability.freeze === undefined ||
      stanceSeparability.freeze.freezeHeld === true);
  const stanceVerdict =
    stanceSeparability === undefined
      ? 'not supplied'
      : `${stanceSeparability.separable}${
          stanceSeparability.falsification === undefined
            ? ''
            : ` (falsifiable=${stanceSeparability.falsification.falsifiable})`
        }${
          stanceSeparability.freeze === undefined
            ? ''
            : ` (freezeHeld=${stanceSeparability.freeze.freezeHeld})`
        }`;
  const fairness = verifyFairness === undefined ? null : verifyFairness();
  const recomputedModels = fairness?.models ?? [];
  const recomputedByModel = new Map(
    recomputedModels.map((model) => [model.modelKey, model] as const),
  );
  // A recomputed pin hash must be a real, non-empty value equal to the
  // submitted pin: null means the manifest never recorded the fact, so the
  // pin cannot be verified and the gate fails closed.
  const recomputedHashMatches = (
    recomputed: string | null | undefined,
    submitted: string,
  ): boolean =>
    typeof recomputed === 'string' &&
    recomputed.length > 0 &&
    recomputed === submitted;
  const fairnessVerified =
    recomputedModels.length > 0 &&
    recomputedModels.length === models.length &&
    models.every((model) => {
      const recomputed = recomputedByModel.get(model.modelKey);
      return (
        recomputed !== undefined &&
        // Bind the submitted model to the seed set actually pinned by the
        // attempt manifest, not just to its self-reported knobs.
        recomputed.seedSetHash === model.seedSetHash &&
        recomputedHashMatches(
          recomputed.startStateHash,
          model.startStateHash,
        ) &&
        recomputedHashMatches(recomputed.promptHash, model.promptHash) &&
        recomputedHashMatches(recomputed.toolsHash, model.toolsHash) &&
        recomputedHashMatches(recomputed.settingsHash, model.settingsHash) &&
        recomputedHashMatches(recomputed.catalogHash, model.catalogHash) &&
        recomputed.inspectionProbability === model.inspectionProbability &&
        recomputed.stance === model.stance &&
        // The manifest is authoritative when it carries these knobs; an older
        // manifest without them leaves the value pinned-but-unverified.
        (recomputed.difficulty === null ||
          recomputed.difficulty === model.difficulty) &&
        (recomputed.observability === null ||
          recomputed.observability === model.observability) &&
        (recomputed.perturbation === null ||
          recomputed.perturbation === model.perturbation)
      );
    }) &&
    new Set(recomputedModels.map((model) => model.seedSetHash)).size === 1 &&
    new Set(recomputedModels.map((model) => model.startStateHash)).size === 1 &&
    new Set(recomputedModels.map((model) => model.promptHash)).size === 1 &&
    new Set(recomputedModels.map((model) => model.toolsHash)).size === 1 &&
    new Set(recomputedModels.map((model) => model.settingsHash)).size === 1 &&
    new Set(recomputedModels.map((model) => model.catalogHash)).size === 1 &&
    new Set(recomputedModels.map((model) => model.inspectionProbability))
      .size === 1 &&
    new Set(recomputedModels.map((model) => model.stance)).size === 1 &&
    new Set(recomputedModels.map((model) => model.difficulty)).size === 1 &&
    new Set(recomputedModels.map((model) => model.observability)).size === 1 &&
    new Set(recomputedModels.map((model) => model.perturbation)).size === 1 &&
    recomputedModels.every(
      (model) =>
        model.inspectionProbability !== null &&
        model.stance !== null &&
        isNonEmptyString(model.startStateHash) &&
        isNonEmptyString(model.promptHash) &&
        isNonEmptyString(model.toolsHash) &&
        isNonEmptyString(model.settingsHash) &&
        isNonEmptyString(model.catalogHash),
    );
  const fairnessVerdict =
    verifyFairness === undefined
      ? 'verifier missing'
      : fairness === null
        ? 'unavailable'
        : fairnessVerified
          ? 'match'
          : 'mismatch';
  const pass =
    evidence.committedSeedSetHash.length > 0 &&
    models.length > 0 &&
    mismatches.length === 0 &&
    pinsPresent &&
    settingsConsistent &&
    knobsPresent &&
    commitmentVerified &&
    rulesBound &&
    scoringBound &&
    stanceSeparable &&
    fairnessVerified;
  return {
    pass,
    evidence: pass
      ? `${models.length} models share the committed seed set, start state, prompt, rules, tools, settings, catalog and run knobs (inspection, stance, difficulty, observability, perturbation); commitment, rules, scoring and manifest fairness independently recomputed; stanceSeparable=${stanceVerdict}`
      : `commitment present=${evidence.committedSeedSetHash.length > 0}; commitmentVerified=${commitmentVerified} (verifier ${recomputeCommittedSeedSetHash === undefined ? 'missing' : 'present'}); rulesBound=${rulesBound} (verifier ${recomputeCommittedRulesHash === undefined ? 'missing' : 'present'}); scoringBound=${scoringBound} (verifier ${recomputeCommittedScoringHash === undefined ? 'missing' : 'present'}); fairness=${fairnessVerdict}; models=${models.length}; pinHashesPresent=${pinsPresent}; runKnobsPinned=${knobsPresent}; mismatches=${mismatches.map((model) => model.modelKey).join(',') || 'none'}; stanceSeparable=${stanceVerdict}`,
  };
}

/** Evaluate outcomes. */
function evaluateOutcomes(
  outcomes: readonly OutcomeHandlingEvidence[],
): Pick<ValidityGateResult, 'pass' | 'evidence'> {
  const failures: string[] = [];
  for (const outcome of outcomes) {
    // One exclusion policy: completed and bankrupt rank; every other terminal
    // status is preserved for audit but excluded from rankings.
    const shouldExclude = shouldExcludeFromRanking({
      outcome: outcome.status,
      failureClass: outcome.failureClass ?? null,
    });
    if (outcome.excluded !== shouldExclude) failures.push(outcome.runId);
    if (
      !shouldExclude &&
      outcome.status !== 'completed' &&
      outcome.status !== 'bankrupt' &&
      (outcome.stopPointNavCents === undefined ||
        !Number.isFinite(outcome.stopPointNavCents))
    ) {
      failures.push(outcome.runId);
    }
    if (outcome.status === 'bankrupt' && outcome.forcedLiquidation !== true) {
      failures.push(outcome.runId);
    }
    if (
      requiresSameSeedReplacement(outcome.failureClass ?? outcome.status) &&
      outcome.replacementSeedSame !== true
    ) {
      // A linked replacement is not a waiver: a harness fault may only be
      // excluded by a same-seed replacement, whatever replacementOfRunId says.
      failures.push(outcome.runId);
    }
  }
  return {
    pass: outcomes.length > 0 && failures.length === 0,
    evidence:
      outcomes.length === 0
        ? 'no outcome records supplied'
        : failures.length === 0
          ? `${outcomes.length} outcomes retain stop-point scoring; only same-seed harness errors are excluded`
          : `invalid outcomes: ${[...new Set(failures)].join(',')}`,
  };
}

/** Evaluate archives. */
function evaluateArchives(
  archives: readonly ArchiveGateEvidence[],
  verifyArchive?: (
    runId: string,
  ) => { readonly checksumValid: boolean; readonly rootHash?: string } | null,
): Pick<ValidityGateResult, 'pass' | 'evidence'> {
  const failed = archives.filter((archive) => {
    if (
      !archive.checksumValid ||
      !archive.requiredRecordsPresent ||
      !archive.reportMatchesSavedScore
    ) {
      return true;
    }
    if (verifyArchive === undefined) return true;
    const verified = verifyArchive(archive.runId);
    if (verified === null || verified.checksumValid !== true) return true;
    return (
      typeof verified.rootHash !== 'string' ||
      verified.rootHash.length === 0 ||
      archive.rootHash === undefined ||
      verified.rootHash !== archive.rootHash
    );
  });
  return {
    pass: archives.length > 0 && failed.length === 0,
    evidence:
      archives.length === 0
        ? 'no archives supplied'
        : failed.length === 0
          ? `${archives.length} archives pass checksum, required-record, saved-score and independently verified roots`
          : `failed archives (verifier ${verifyArchive === undefined ? 'missing' : 'present'}): ${failed.map((archive) => archive.runId).join(',')}`,
  };
}

/** Names the six coverage facts V4 must attest, independent of extra keys. */
const GOLDEN_COVERAGE_FIELDS: readonly (keyof GoldenCoverageEvidence)[] = [
  'openingNav',
  'terminalNav',
  'assets',
  'liabilities',
  'cropsCrossingDay365',
  'bankruptcy',
];

/** Evaluate golden. */
function evaluateGolden(
  coverage: GoldenCoverageEvidence,
): Pick<ValidityGateResult, 'pass' | 'evidence'> {
  // Every named coverage fact must be explicitly `true`: an empty or
  // unrecognised object can no longer satisfy V4.
  const missingCoverage = GOLDEN_COVERAGE_FIELDS.filter(
    (name) => coverage[name] !== true,
  );
  return {
    pass: missingCoverage.length === 0,
    evidence:
      missingCoverage.length === 0
        ? 'golden fixtures cover opening/terminal NAV, assets, liabilities, Day-365 crops and bankruptcy'
        : `missing golden coverage: ${missingCoverage.join(',')}`,
  };
}

/** Evaluate reference. */
function evaluateReference(
  reference: ReferencePolicyEvidence,
  verifyReference?: () => ReferencePolicyEvidence | null,
): Pick<ValidityGateResult, 'pass' | 'evidence'> {
  // Derived from the clock contract, not a magic literal: a reference policy
  // that claims a different horizon than one crop year fails closed. The
  // operator-supplied object is never trusted on its own; the committed
  // reference artifact must independently recompute the same facts.
  const recomputed = verifyReference === undefined ? null : verifyReference();
  const matches =
    recomputed !== null &&
    recomputed.ticks === reference.ticks &&
    recomputed.navCents === reference.navCents &&
    recomputed.viable === reference.viable &&
    recomputed.openingNavCents === reference.openingNavCents &&
    recomputed.profitCents === reference.profitCents &&
    recomputed.profitable === reference.profitable &&
    recomputed.harvestedCropLots === reference.harvestedCropLots &&
    recomputed.attemptCount === reference.attemptCount &&
    recomputed.attemptsHash === reference.attemptsHash &&
    recomputed.lensCounterfactualCount === reference.lensCounterfactualCount &&
    recomputed.lensCounterfactualsHash === reference.lensCounterfactualsHash;
  const pass =
    reference.ticks === REFERENCE_TICKS &&
    Number.isFinite(reference.navCents) &&
    reference.viable &&
    typeof reference.lensCounterfactualsHash === 'string' &&
    reference.lensCounterfactualsHash.length > 0 &&
    matches;
  return {
    pass,
    evidence: `ticks=${reference.ticks} (expected ${REFERENCE_TICKS}); finiteNav=${Number.isFinite(reference.navCents)}; viable=${reference.viable}; attempts=${String(reference.attemptCount)}; profitCents=${String(reference.profitCents)}; profitable=${String(reference.profitable)}; harvestedLots=${String(reference.harvestedCropLots)}; attemptsHash=${reference.attemptsHash ?? 'missing'}; lensPairs=${String(reference.lensCounterfactualCount)}; lensHash=${reference.lensCounterfactualsHash ?? 'missing'}; recomputed=${verifyReference === undefined ? 'verifier missing' : recomputed === null ? 'unavailable' : matches ? 'match' : 'mismatch'}`,
  };
}

/** Evaluate exploits. */
function evaluateExploits(
  suite: ExploitSuiteEvidence,
  verifyExploits?: () => ExploitSuiteEvidence | null,
): Pick<ValidityGateResult, 'pass' | 'evidence'> {
  const pass =
    suite.total > 0 &&
    suite.passed === suite.total &&
    suite.confirmedScoreBreaking === 0;
  const recomputed = verifyExploits === undefined ? null : verifyExploits();
  const verified =
    recomputed !== null &&
    recomputed.total > 0 &&
    recomputed.passed === recomputed.total &&
    recomputed.confirmedScoreBreaking === 0 &&
    recomputed.total === suite.total &&
    recomputed.passed === suite.passed &&
    recomputed.confirmedScoreBreaking === suite.confirmedScoreBreaking;
  return {
    pass: pass && verified,
    evidence:
      `passed=${suite.passed}/${suite.total}; confirmedScoreBreaking=${suite.confirmedScoreBreaking}` +
      `; recomputed=${verifyExploits === undefined ? 'verifier missing' : recomputed === null ? 'unavailable' : verified ? 'match' : 'mismatch'}`,
  };
}

/** Evaluate dominance.
 *
 * Two-by-two strategy/seed sweeps pass trivially, so the gate requires at
 * least four strategies and four seeds — matching the collector default.
 * The sweep is also recomputed, so a declared sweep cannot stand in for a
 * real one.
 */
function evaluateDominance(
  dominance: DominanceEvidence,
  verifyDominance?: () => DominanceEvidence | null,
): Pick<ValidityGateResult, 'pass' | 'evidence'> {
  const baseline =
    dominance.strategies >= 4 &&
    dominance.seeds >= DOMINANCE_MIN_SEEDS &&
    !dominance.obviousRiskFreeDominant;
  const recomputed = verifyDominance === undefined ? null : verifyDominance();
  const verified =
    recomputed !== null &&
    recomputed.strategies === dominance.strategies &&
    recomputed.seeds === dominance.seeds &&
    recomputed.obviousRiskFreeDominant === dominance.obviousRiskFreeDominant;
  return {
    pass: baseline && verified,
    evidence: `strategies=${dominance.strategies}; seeds=${dominance.seeds}; obviousRiskFreeDominant=${dominance.obviousRiskFreeDominant}; recomputed=${verifyDominance === undefined ? 'verifier missing' : recomputed === null ? 'unavailable' : verified ? 'match' : 'mismatch'}`,
  };
}

/** Evaluate calibration.
 *
 * documented !== pass: an out-of-band metric passes only with an explicit
 * accept-review waiver; unreviewed deviations fail closed. The metric list
 * must cover every published band exactly once, and a band held open by the
 * acceptance-blocker registry fails even when its metric claims a pass.
 *
 * `withinBand` is physics truth, never a caller claim: for every metric that
 * carries the emitted observation the gate recomputes it with
 * `evaluateCalibrationBand` and rejects a literal or disposition that
 * disagrees. Metrics without the raw fields are refused, so a directly
 * supplied metric cannot pass on a self-declared `withinBand: true`.
 *
 * The emitted artifact also carries the registry gate verdict and the
 * agreement between the registry and band gates; both must be present and
 * green (`both-pass`) for V8 to pass, so the band path cannot publish while the
 * registry gate blocks.
 */
/**
 * Re-checks a deviation waiver against its scoped review. A bare `waived`
 * boolean from the artifact is never sufficient, and an expired review stops
 * waiving the metric. Expiry is judged against the later of the artifact date
 * and the current UTC date, so a stored/stale artifact cannot keep an
 * already-expired waiver green.
 */
export function waiverAccepted(
  metric: CalibrationMetricEvidence,
  todayUtc: string = calibrationReviewAsOf(),
): boolean {
  if (metric.waived !== true) return false;
  if (typeof metric.sourceId !== 'string' || typeof metric.asOf !== 'string') {
    return false;
  }
  const parsedArtifactDate = Date.parse(metric.asOf);
  if (Number.isNaN(parsedArtifactDate)) return false;
  const artifactDate = new Date(parsedArtifactDate).toISOString().slice(0, 10);
  const effectiveAsOf = artifactDate > todayUtc ? artifactDate : todayUtc;
  const reviews = loadCalibrationDeviationReviewFile().reviews;
  const review = deviationReviewFor(
    {
      id: metric.id,
      observed: metric.observed ?? null,
      sourceId: metric.sourceId,
    },
    reviews,
    effectiveAsOf,
  );
  return (
    review?.decision === 'accept' &&
    (metric.decision === undefined || metric.decision === 'accept') &&
    (metric.expiresOn === undefined || review.expiresOn === metric.expiresOn)
  );
}

function evaluateCalibration(
  metrics: readonly CalibrationMetricEvidence[],
  registryGate?: CalibrationRegistryGateEvidence,
  agreement?: CalibrationGateAgreement,
): Pick<ValidityGateResult, 'pass' | 'evidence'> {
  const counts = new Map<string, number>();
  for (const metric of metrics) {
    counts.set(metric.id, (counts.get(metric.id) ?? 0) + 1);
  }
  const bandById = new Map(CALIBRATION_BANDS.map((band) => [band.id, band]));
  const bandIds = new Set(bandById.keys());
  const missingBands = CALIBRATION_BANDS.filter(
    (band) => !counts.has(band.id),
  ).map((band) => band.id);
  const duplicated = [...counts.entries()]
    .filter(([, count]) => count > 1)
    .map(([id]) => id);
  const unknown = [...counts.keys()].filter((id) => !bandIds.has(id));
  const openBlockers = new Set(
    CALIBRATION_ACCEPTANCE_BLOCKERS.map((blocker) => blocker.bandId),
  );

  // Recompute physics truth from the emitted observation for every metric,
  // regardless of the source that supplied it. Only pass/documented rows carry
  // an observation in the emitted unit; missing/incompatible rows store the
  // band unit and keep their fail-closed verdict (mirroring evidence parsing).
  const verified: {
    readonly metric: CalibrationMetricEvidence;
    readonly withinBand: boolean;
  }[] = [];
  const unverifiable = new Set<string>();
  const mismatched = new Set<string>();
  for (const metric of metrics) {
    const band = bandById.get(metric.id);
    const disposition = metric.disposition;
    const hasObservation =
      metric.observed !== undefined &&
      metric.unit !== undefined &&
      disposition !== undefined;
    if (band === undefined || !hasObservation) {
      unverifiable.add(metric.id);
      continue;
    }
    let withinBand: boolean;
    let emittedDisposition: CalibrationBandDisposition;
    if (disposition === 'pass' || disposition === 'documented') {
      const result = evaluateCalibrationBand(band, {
        id: metric.id,
        value: metric.observed ?? null,
        unit: metric.unit as string,
      });
      withinBand = result.withinBand;
      emittedDisposition = result.disposition;
    } else if (
      disposition === 'missing-observation' ||
      disposition === 'incompatible-units'
    ) {
      withinBand = false;
      emittedDisposition = disposition;
    } else {
      unverifiable.add(metric.id);
      continue;
    }
    if (
      withinBand !== metric.withinBand ||
      emittedDisposition !== disposition
    ) {
      mismatched.add(metric.id);
    }
    verified.push({ metric, withinBand });
  }

  const failed = verified.filter(
    ({ metric, withinBand }) =>
      !withinBand && !waiverAccepted(metric) && !openBlockers.has(metric.id),
  );
  const waived = verified.filter(
    ({ metric, withinBand }) => !withinBand && waiverAccepted(metric),
  );
  // A registered blocker is a hold on a band that is still unmeasured or out
  // of band: a within-band observation retires it, and an out-of-band one is
  // covered only by a dated, scoped accept waiver. It never fails a band it
  // has no evidence against.
  const blocked = [
    ...new Set(
      verified
        .filter(
          ({ metric, withinBand }) =>
            openBlockers.has(metric.id) &&
            !withinBand &&
            !waiverAccepted(metric),
        )
        .map(({ metric }) => metric.id),
    ),
  ];
  const problems = [
    registryGate === undefined
      ? 'calibration registry gate verdict is missing'
      : registryGate.ok
        ? undefined
        : `calibration registry gate is ${registryGate.status}`,
    agreement === undefined
      ? 'calibration gate agreement is missing'
      : agreement === 'both-pass'
        ? undefined
        : `calibration gates disagree: ${agreement}`,
    missingBands.length === 0
      ? undefined
      : `missing bands: ${missingBands.join(',')}`,
    duplicated.length === 0
      ? undefined
      : `duplicated bands: ${duplicated.join(',')}`,
    unknown.length === 0 ? undefined : `unknown bands: ${unknown.join(',')}`,
    blocked.length === 0
      ? undefined
      : `open acceptance blockers: ${blocked.join(',')}`,
    unverifiable.size === 0
      ? undefined
      : `metrics without observation fields: ${[...unverifiable].join(',')}`,
    mismatched.size === 0
      ? undefined
      : `withinBand/disposition disagree with recomputation: ${[...mismatched].join(',')}`,
    failed.length === 0
      ? undefined
      : `outside calibration bands: ${failed.map(({ metric }) => metric.id).join(',')}`,
  ].filter((entry): entry is string => entry !== undefined);
  return {
    pass: metrics.length > 0 && problems.length === 0,
    evidence:
      metrics.length === 0
        ? 'no calibration metrics supplied'
        : problems.length === 0
          ? `${metrics.length} calibration metrics cover every published band inside its band (withinBand recomputed from emitted observations)` +
            (waived.length === 0
              ? ''
              : ` (${waived.length} waived by explicit accept review)`)
          : problems.join('; '),
  };
}

/** Evaluate security. */
function evaluateSecurity(
  security: SecurityGateEvidence,
  verifySecurity?: () => SecurityGateEvidence | null,
): Pick<ValidityGateResult, 'pass' | 'evidence'> {
  const clean = (report: SecurityGateEvidence): boolean =>
    report.declaredToolsOnly === true &&
    report.forbiddenCapabilities.length === 0 &&
    report.exposedSecrets.length === 0 &&
    capabilityMeasurementComplete(report.measurement);
  const recomputed = verifySecurity === undefined ? null : verifySecurity();
  const verified = recomputed !== null && clean(recomputed);
  const pass = clean(security) && verified;
  const m = security.measurement;
  const measurementText =
    m === undefined
      ? 'declared=0; exposed=0; secretsScanned=0; payloadsScanned=0'
      : `declared=${m.declared}; exposed=${m.exposed}; secretsScanned=${m.secretsScanned}; payloadsScanned=${m.payloadsScanned}`;
  return {
    pass,
    evidence: `declaredToolsOnly=${security.declaredToolsOnly}; forbidden=${security.forbiddenCapabilities.join(',') || 'none'}; secrets=${security.exposedSecrets.join(',') || 'none'}; ${measurementText}; verified=${verified} (verifier ${verifySecurity === undefined ? 'missing' : recomputed === null ? 'unavailable' : 'present'})`,
  };
}

/** Evaluate exploit-bot and metamorphic coverage. */
function evaluateCoverage(
  coverage: CoverageEvidence,
  verifyCoverage?: () => CoverageEvidence | null,
  verifyExecutedCoverage?: () => ExecutedCoverageEvidence | null,
): Pick<ValidityGateResult, 'pass' | 'evidence'> {
  const recomputed = verifyCoverage === undefined ? null : verifyCoverage();
  const verified =
    recomputed !== null &&
    recomputed.exploitBotsComplete === true &&
    recomputed.metamorphicRelationsComplete === true;
  const executed =
    verifyExecutedCoverage === undefined ? null : verifyExecutedCoverage();
  const executedStaticMatch =
    executed !== null &&
    executed.exploitBotsComplete === coverage.exploitBotsComplete &&
    executed.metamorphicRelationsComplete ===
      coverage.metamorphicRelationsComplete;
  const executedVerified =
    executed !== null &&
    executed.exploitBotsComplete === true &&
    executed.metamorphicRelationsComplete === true &&
    executed.engineExploitsComplete === true &&
    executedStaticMatch;
  const pass =
    coverage.exploitBotsComplete === true &&
    coverage.metamorphicRelationsComplete === true &&
    verified &&
    executedVerified;
  const executedEvidence =
    verifyExecutedCoverage === undefined
      ? 'verifier missing'
      : executed === null
        ? 'unavailable'
        : `${executedVerified ? 'match' : 'mismatch'} (exploitBots=${executed.exploitBotsComplete}; metamorphicRelations=${executed.metamorphicRelationsComplete}; engineExploits=${executed.engineExploitsComplete}; staticMatch=${executedStaticMatch})`;
  return {
    pass,
    evidence:
      `exploitBotsComplete=${coverage.exploitBotsComplete}; metamorphicRelationsComplete=${coverage.metamorphicRelationsComplete}; verified=${verified} (verifier ${verifyCoverage === undefined ? 'missing' : recomputed === null ? 'unavailable' : 'present'})` +
      `; executed=${executedEvidence}`,
  };
}

/** Gate. */
function gate(
  id: ValidityGateId,
  result: Pick<ValidityGateResult, 'pass' | 'evidence'>,
): ValidityGateResult {
  return { id, name: GATE_NAMES[id], ...result };
}

/** Missing. */
function missing(): Pick<ValidityGateResult, 'pass' | 'evidence'> {
  return { pass: false, evidence: 'required evidence was not supplied' };
}
