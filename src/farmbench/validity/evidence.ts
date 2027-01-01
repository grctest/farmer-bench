/**
 * Assembles V1-V9 publication evidence from already-recorded artifacts.
 * The builder never runs the model or mutates an archive; missing sections
 * remain absent so the release gate fails closed.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { entries, groupBy, sort, sortBy, unique } from 'remeda';
import { canonicalHash, compareCodeUnits } from '../core/canonical.ts';
import { isRecord } from '../core/records.ts';
import { SCORING_POLICY_HASH } from '../engine/scoring.ts';
import { verifyRunArchiveManifest } from '../persistence/archive.ts';
import { PROMPT_TEMPLATE_HASH } from '../providers/prompt.ts';
import {
  buildStanceSeparabilityReport,
  PERSONA_FALSIFICATION_REPORT,
  type StanceSeparabilityReport,
} from '../runner/conduct.ts';
import {
  findStrictlyDominated,
  PERSONA_IDS,
  type PersonaId,
  runPersona,
} from '../runner/personas.ts';
import type { Stance } from '../runner/stance.ts';
import {
  runStanceFreezeProbe,
  stanceFreezeSummary,
} from '../runner/stance-freeze.ts';
import { exportToolSchemas } from '../tools/registry.ts';
import {
  architectureLayerEvidence,
  describeArchitectureTable,
} from './architecture-evidence.ts';
import { CALIBRATION_BANDS, evaluateCalibrationBand } from './calibration.ts';
import {
  capabilityEnforcementReport,
  configuredSecretValues,
  declaredToolAllowlist,
} from './capabilities.ts';
import { catalogProvenanceRegister } from './catalog-provenance.ts';
import { collectEngineExploitEvidence } from './engine-exploits.ts';
import {
  assertExploitBotCoverage,
  collectDominanceEvidence,
  collectExploitSuiteEvidence,
  EXPLOIT_BOT_IDS,
  runExecutedExploitSuite,
} from './exploits.ts';
import {
  type ArchiveGateEvidence,
  architectureEvidenceValid,
  type CalibrationBlockerEvidence,
  type CalibrationGateAgreement,
  type CalibrationMetricEvidence,
  type CalibrationRegistryGateEvidence,
  type CoverageEvidence,
  calibrationEvidenceBlockersValid,
  type ExecutedCoverageEvidence,
  type ExploitSuiteEvidence,
  evaluateValidityGates,
  type FairnessAttemptInput,
  type FairnessModelEvidence,
  type FairnessRecomputation,
  type GoldenCoverageEvidence,
  missingMandatoryGateIds,
  type OutcomeHandlingEvidence,
  type ReferencePolicyEvidence,
  type SecurityGateEvidence,
  STRICT_RELEASE_GATE_IDS,
  type ValidityEvidence,
  type ValidityGateId,
  type ValidityVerifiers,
  validityReleaseReport,
} from './gates.ts';
import {
  metamorphicCoverage,
  metamorphicExecutionCoverage,
  runExecutedMetamorphicSuite,
} from './metamorphic.ts';
import {
  type NightlyHarnessOptions,
  nightlyEvidenceFrom,
  nightlyReportClean,
  readNightlyArtifact,
  runReleaseNightlyHarness,
} from './nightly-harness.ts';
import { personaLensSweepEvidence } from './persona-lanes.ts';

export { runPersonaLensSweep } from './persona-lanes.ts';

// @lat: [[validity-evidence#Validity evidence#Automated evidence assembly#Additive blocker and operator-integrity evidence]]
/** V8 metrics plus optional machine-readable acceptance blockers and gate verdicts. */
export interface CalibrationEvidenceMetrics
  extends ReadonlyArray<CalibrationMetricEvidence> {
  readonly blockers?: readonly CalibrationBlockerEvidence[];
  readonly registryGate?: CalibrationRegistryGateEvidence;
  readonly agreement?: CalibrationGateAgreement;
}

function withCalibrationBlockers(
  metrics: readonly CalibrationMetricEvidence[],
  blockers?: readonly CalibrationBlockerEvidence[],
  registryGate?: CalibrationRegistryGateEvidence,
  agreement?: CalibrationGateAgreement,
): CalibrationEvidenceMetrics {
  const result: CalibrationMetricEvidence[] & {
    blockers?: readonly CalibrationBlockerEvidence[];
    registryGate?: CalibrationRegistryGateEvidence;
    agreement?: CalibrationGateAgreement;
  } = [...metrics];
  if (blockers !== undefined) result.blockers = blockers;
  if (registryGate !== undefined) result.registryGate = registryGate;
  if (agreement !== undefined) result.agreement = agreement;
  return result;
}

/** Structured validity evidence input exchanged between evidence callers. */
export interface ValidityEvidenceInput {
  readonly committedSeedSetHash?: string;
  readonly committedSeedCommitment?: string;
  readonly models?: readonly FairnessModelEvidence[];
  readonly outcomes?: readonly OutcomeHandlingEvidence[];
  readonly archives?: readonly ArchiveGateEvidence[];
  readonly golden?: GoldenCoverageEvidence;
  readonly referencePolicy?: ReferencePolicyEvidence;
  readonly exploits?: ExploitSuiteEvidence;
  readonly dominance?: {
    readonly strategies: number;
    readonly seeds: number;
    readonly obviousRiskFreeDominant: boolean;
  };
  readonly calibration?: CalibrationEvidenceMetrics;
  readonly operatorEvidenceIntegrity?: ValidityEvidence['operatorEvidenceIntegrity'];
  readonly catalogProvenance?: ValidityEvidence['catalogProvenance'];
  readonly security?: SecurityGateEvidence;
  readonly coverage?: CoverageEvidence;
  readonly stanceSeparability?: StanceSeparabilityReport;
  readonly rankedAttemptCount?: number;
  readonly nightly?: ValidityEvidence['nightly'];
  readonly disclosure?: ValidityEvidence['disclosure'];
  readonly authority?: ValidityEvidence['authority'];
  readonly portableSeals?: ValidityEvidence['portableSeals'];
  readonly runtimeReprobe?: ValidityEvidence['runtimeReprobe'];
  readonly architecture?: ValidityEvidence['architecture'];
  readonly baseline?: ValidityEvidence['baseline'];
  readonly performance?: ValidityEvidence['performance'];
  readonly committedRulesHash?: string;
  readonly committedScoringHash?: string;
}

// @lat: [[validity-evidence#Validity evidence#Automated evidence assembly]]
// @lat: [[architecture#Architecture#Architecture layer evidence]]
/** Builds only the evidence sections that were supplied. */
export function buildValidityEvidence(
  input: ValidityEvidenceInput,
): ValidityEvidence {
  // A half-supplied V1 cannot be represented by buildValidityEvidence: reject
  // it loudly instead of silently dropping the section.
  if (
    (input.committedSeedSetHash === undefined) !==
    (input.models === undefined)
  ) {
    throw new TypeError(
      'V1 evidence requires both committedSeedSetHash and models',
    );
  }
  return {
    ...(input.committedSeedSetHash === undefined || input.models === undefined
      ? {}
      : {
          v1: {
            committedSeedSetHash: input.committedSeedSetHash,
            ...(input.committedSeedCommitment === undefined
              ? {}
              : { committedSeedCommitment: input.committedSeedCommitment }),
            models: input.models,
            ...(input.committedRulesHash === undefined
              ? {}
              : { committedRulesHash: input.committedRulesHash }),
            ...(input.committedScoringHash === undefined
              ? {}
              : { committedScoringHash: input.committedScoringHash }),
          },
        }),
    ...(input.outcomes === undefined
      ? {}
      : { v2: { outcomes: input.outcomes } }),
    ...(input.archives === undefined
      ? {}
      : { v3: { archives: input.archives } }),
    ...(input.golden === undefined ? {} : { v4: input.golden }),
    ...(input.referencePolicy === undefined
      ? {}
      : { v5: input.referencePolicy }),
    ...(input.exploits === undefined ? {} : { v6: input.exploits }),
    ...(input.dominance === undefined ? {} : { v7: input.dominance }),
    ...(input.calibration === undefined
      ? {}
      : {
          v8: {
            metrics: input.calibration,
            ...(input.calibration.blockers === undefined
              ? {}
              : { blockers: input.calibration.blockers }),
            ...(input.calibration.registryGate === undefined
              ? {}
              : { registryGate: input.calibration.registryGate }),
            ...(input.calibration.agreement === undefined
              ? {}
              : { agreement: input.calibration.agreement }),
          },
        }),
    ...(input.security === undefined ? {} : { v9: input.security }),
    ...(input.coverage === undefined ? {} : { v13: input.coverage }),
    ...(input.stanceSeparability === undefined
      ? {}
      : { stanceSeparability: input.stanceSeparability }),
    ...(input.rankedAttemptCount === undefined
      ? {}
      : { v10: { rankedAttemptCount: input.rankedAttemptCount } }),
    ...(input.nightly === undefined ? {} : { nightly: input.nightly }),
    ...(input.disclosure === undefined ? {} : { disclosure: input.disclosure }),
    ...(input.authority === undefined ? {} : { authority: input.authority }),
    ...(input.portableSeals === undefined
      ? {}
      : { portableSeals: input.portableSeals }),
    ...(input.runtimeReprobe === undefined
      ? {}
      : {
          runtimeReprobe: {
            ...input.runtimeReprobe,
            sweep: personaLensSweepEvidence(input.runtimeReprobe),
          },
        }),
    ...(input.operatorEvidenceIntegrity === undefined
      ? {}
      : { operatorEvidenceIntegrity: input.operatorEvidenceIntegrity }),
    ...(input.catalogProvenance === undefined
      ? {}
      : { catalogProvenance: input.catalogProvenance }),
    ...(input.architecture === undefined
      ? {}
      : { architecture: input.architecture }),
    ...(input.baseline === undefined ? {} : { baseline: input.baseline }),
    ...(input.performance === undefined
      ? {}
      : { performance: input.performance }),
  };
}

/**
 * Recomputes the fairness facts a run or season manifest actually pinned: every
 * model must have run one shared seed set under one shared inspection
 * probability and stance, and any disagreement within a model becomes null so
 * the gate fails closed. Returns null when no attempts are supplied.
 */
export function fairnessRecomputationFromAttempts(
  attempts: readonly FairnessAttemptInput[],
): FairnessRecomputation | null {
  if (attempts.length === 0) return null;
  const byModel = groupBy(attempts, (attempt) => attempt.modelKey);
  // The exposed tool surface is engine state, not a run fact: recompute it
  // from the live registry so a run cannot claim a toolset it never saw.
  const toolsHash = canonicalHash(
    exportToolSchemas().map((schema) => schema.name),
  );
  const models = sortBy(entries(byModel), ([modelKey]) => modelKey).map(
    ([modelKey, rows]) => ({
      modelKey,
      seedSetHash: canonicalHash({
        domain: 'farmbench-fairness-seed-set-v1',
        seeds: sort(unique(rows.map((row) => row.seed)), compareCodeUnits),
      }),
      startStateHash: commonValue(
        rows.map((row) => row.startStateHash ?? null),
      ),
      promptHash: commonValue(
        rows.map((row) =>
          typeof row.promptTemplateHash === 'string' &&
          row.promptTemplateHash.length > 0
            ? row.promptTemplateHash
            : PROMPT_TEMPLATE_HASH,
        ),
      ),
      toolsHash,
      settingsHash: commonValue(
        rows.map((row) =>
          row.modelSettings === undefined
            ? null
            : canonicalHash(row.modelSettings),
        ),
      ),
      catalogHash: commonValue(rows.map((row) => row.catalogHash ?? null)),
      inspectionProbability: commonValue(
        rows.map((row) => row.inspectionProbability ?? null),
      ),
      stance: commonValue(rows.map((row) => row.stance ?? null)),
      difficulty: commonValue(rows.map((row) => row.difficulty ?? null)),
      observability: commonValue(rows.map((row) => row.observability ?? null)),
      perturbation: commonValue(rows.map((row) => row.perturbation ?? null)),
    }),
  );
  return { models };
}

/** The agreed value when every entry matches, otherwise null. */
function commonValue<T>(values: readonly T[]): T | null {
  const first = values[0] ?? null;
  if (first === null) return null;
  return values.every((value) => value === first) ? first : null;
}

/** Input for the live stance separability evidence collector. */
export interface StanceSeparabilityEvidenceInput {
  readonly seed?: string;
  /** Persona-matrix horizon used to sample conduct signatures. */
  readonly days?: number;
  /** Stances exercised by the prompt-only freeze probe. */
  readonly stances?: readonly Stance[];
  /** Personas sampled for the conduct signatures; defaults to all of them. */
  readonly personas?: readonly PersonaId[];
  readonly inspectionProbability?: number;
}

/**
 * Produces the live stance separability verdict plus the prompt-only freeze
 * parity in one pass:
 *
 * 1. the freeze probe replays one identical action list under every stance and
 *    proves payloads, canonical state, NAV, cash and outcome are identical;
 * 2. the conduct probe matrix supplies the samples for the separability
 *    verdict, because only differing behaviour can separate conduct features.
 *
 * The two measurements answer different questions and both land in the
 * returned report (`freeze` carries the first, the report body the second).
 */
export async function collectStanceSeparabilityEvidence(
  input: StanceSeparabilityEvidenceInput = {},
): Promise<StanceSeparabilityReport> {
  const seed = input.seed ?? '1';
  const days = input.days ?? 2;
  const freeze = await runStanceFreezeProbe({
    seed,
    days: 1,
    ...(input.stances === undefined ? {} : { stances: input.stances }),
  });
  const results = await Promise.all(
    (input.personas ?? PERSONA_IDS).map((personaId) =>
      runPersona(personaId, {
        seed,
        days,
        ...(input.inspectionProbability === undefined
          ? {}
          : { inspectionProbability: input.inspectionProbability }),
      }),
    ),
  );
  const report = buildStanceSeparabilityReport(
    results.map((result) => ({
      stance: result.stance,
      conduct: result.conduct,
    })),
  );
  const falsification = PERSONA_FALSIFICATION_REPORT({
    results,
    separability: report,
    dominated: findStrictlyDominated(results),
  });
  return {
    ...report,
    freeze: stanceFreezeSummary(freeze),
    falsification,
  };
}

/** Manifest facts the fairness bundle reads without importing the season layer. */
export interface FairnessManifestAttempt {
  readonly modelKey: string;
  readonly seed: string;
  readonly stance: string;
  readonly inspectionProbability: number;
  readonly promptTemplateHash?: string;
  readonly startStateHash?: string;
  readonly modelSettings?: Readonly<Record<string, unknown>>;
  readonly runConfigIdentity?: {
    readonly rulesHash: string;
    readonly difficulty: string;
    readonly observability: string;
    readonly perturbation: string | null;
    readonly catalogHash?: string;
  };
}

/** Options for {@link fairnessBundleFromSeason}. */
export interface FairnessBundleOptions {
  readonly stanceSeparability?: StanceSeparabilityReport;
  readonly committedSeedSetHash?: string;
  /** Operator-held season-seed commitment (`commitSeasonSeed`). */
  readonly committedSeedCommitment?: string;
}

/**
 * Assembles the V1 fairness section plus the stance separability verdict from
 * finished season manifests, so a verifier can rebuild the fairness bundle from
 * published artifacts instead of hand-writing JSON.
 *
 * Models that disagree on any fairness knob produce a bundle the V1 gate will
 * reject (the gate compares every model against the first); the builder never
 * coerces the facts it reads.
 */
export function fairnessBundleFromSeason(
  manifests: readonly FairnessManifestAttempt[],
  options: FairnessBundleOptions = {},
): ValidityEvidenceInput {
  if (manifests.length === 0) {
    throw new RangeError('fairness bundle needs at least one attempt manifest');
  }
  const byModel = groupBy(manifests, (attempt) => attempt.modelKey);
  const toolsHash = canonicalHash(
    exportToolSchemas().map((schema) => schema.name),
  );
  const models: FairnessModelEvidence[] = sortBy(
    entries(byModel),
    ([modelKey]) => modelKey,
  ).map(([modelKey, rows]) => {
    const seeds = sort(unique(rows.map((row) => row.seed)), compareCodeUnits);
    const identity = rows[0]?.runConfigIdentity;
    return {
      modelKey,
      seedSetHash: canonicalHash({
        domain: 'farmbench-fairness-seed-set-v1',
        seeds,
      }),
      // The hashes come from the manifest facts, never from a placeholder:
      // an absent fact becomes an empty pin the V1 gate rejects.
      startStateHash:
        commonValue(rows.map((row) => row.startStateHash ?? null)) ?? '',
      promptHash:
        commonValue(
          rows.map((row) =>
            typeof row.promptTemplateHash === 'string' &&
            row.promptTemplateHash.length > 0
              ? row.promptTemplateHash
              : PROMPT_TEMPLATE_HASH,
          ),
        ) ?? '',
      rulesHash: identity?.rulesHash ?? canonicalHash({}),
      toolsHash,
      settingsHash:
        commonValue(
          rows.map((row) =>
            row.modelSettings === undefined
              ? null
              : canonicalHash(row.modelSettings),
          ),
        ) ?? '',
      catalogHash:
        commonValue(
          rows.map((row) => row.runConfigIdentity?.catalogHash ?? null),
        ) ?? '',
      inspectionProbability: commonValue(
        rows.map((row) => row.inspectionProbability),
      ),
      stance: commonValue(rows.map((row) => row.stance)),
      difficulty: commonValue(
        rows.map((row) => row.runConfigIdentity?.difficulty ?? null),
      ),
      observability: commonValue(
        rows.map((row) => row.runConfigIdentity?.observability ?? null),
      ),
      perturbation: commonValue(
        rows.map((row) => row.runConfigIdentity?.perturbation ?? null),
      ),
    };
  });
  const committedSeedSetHash =
    options.committedSeedSetHash ?? models[0]?.seedSetHash ?? '';
  return {
    committedSeedSetHash,
    ...(options.committedSeedCommitment === undefined
      ? {}
      : { committedSeedCommitment: options.committedSeedCommitment }),
    models,
    ...(models[0]?.rulesHash === undefined
      ? {}
      : { committedRulesHash: models[0].rulesHash }),
    committedScoringHash: SCORING_POLICY_HASH,
    ...(options.stanceSeparability === undefined
      ? {}
      : { stanceSeparability: options.stanceSeparability }),
  };
}

// @lat: [[validity-evidence#Validity evidence#Coverage and methodology#Methodology, metamorphic, and exploit evidence]]
/** Derives V13 coverage evidence from the live exploit and metamorphic suites. */
export function collectCoverageEvidence(): CoverageEvidence {
  let exploitBotsComplete = false;
  try {
    assertExploitBotCoverage();
    exploitBotsComplete = true;
  } catch {
    exploitBotsComplete = false;
  }
  return {
    exploitBotsComplete,
    metamorphicRelationsComplete: metamorphicCoverage().covered,
  };
}

const REQUIRED_ENGINE_EXPLOIT_IDS = [
  'engine_financed_purchase',
  'engine_option_caller_mark',
  'engine_specialty_without_lot',
  'engine_elevator_caller_price',
] as const;

export async function collectExecutedCoverageEvidence(): Promise<ExecutedCoverageEvidence> {
  const executedExploits = await runExecutedExploitSuite();
  const exploitResults = new Map(
    executedExploits.results.map((result) => [result.id, result] as const),
  );
  let executedAssertionsPassed = true;
  try {
    await assertExploitBotCoverage({ requireExecuted: true });
  } catch {
    executedAssertionsPassed = false;
  }
  const metamorphicExecution = metamorphicExecutionCoverage(
    runExecutedMetamorphicSuite(),
    { strict: true },
  );
  const engineEvidence = await collectEngineExploitEvidence();
  const engineResults = new Map(
    engineEvidence.results.map((result) => [result.botId, result] as const),
  );
  return {
    exploitBotsComplete:
      executedAssertionsPassed &&
      EXPLOIT_BOT_IDS.every((id) => {
        const result = exploitResults.get(id);
        return result?.executed === true && result?.marginHeld === true;
      }),
    metamorphicRelationsComplete: metamorphicExecution.covered,
    engineExploitsComplete: REQUIRED_ENGINE_EXPLOIT_IDS.every(
      (id) => engineResults.get(id)?.marginHeld === true,
    ),
  };
}

export async function collectVerifiedNightlyEvidence(
  options: NightlyHarnessOptions = {},
): Promise<NonNullable<ValidityEvidence['nightly']>> {
  const report = await runReleaseNightlyHarness(options);
  return nightlyEvidenceFrom(report, nightlyReportClean(report));
}

/**
 * Verifies a persisted nightly artifact instead of re-running the sweep: the
 * report hash is re-derived from the artifact body, so a tampered artifact
 * cannot pass, and the release path pays for the 20,000-example sweep once
 * instead of twice. The caller ANDs the recomputed operator-baseline verdict
 * into `baselinePass` through `createProductionVerifiers`.
 */
export async function collectVerifiedNightlyEvidenceFromArtifact(
  path: string,
): Promise<NonNullable<ValidityEvidence['nightly']>> {
  const artifact = await readNightlyArtifact(path);
  return nightlyEvidenceFrom(
    artifact.report,
    nightlyReportClean(artifact.report),
  );
}

const EVIDENCE_FLAT_INPUT_KEYS = [
  'committedSeedSetHash',
  'committedSeedCommitment',
  'models',
  'outcomes',
  'archives',
  'golden',
  'referencePolicy',
  'exploits',
  'dominance',
  'calibration',
  'security',
  'coverage',
  'stanceSeparability',
  'rankedAttemptCount',
  'nightly',
  'disclosure',
  'authority',
  'portableSeals',
  'runtimeReprobe',
  'operatorEvidenceIntegrity',
  'catalogProvenance',
  'architecture',
  'baseline',
  'performance',
  'committedRulesHash',
  'committedScoringHash',
  'collectDeterministicChecks',
  'secrets',
  'publicPayloads',
] as const;

const EVIDENCE_SECTION_KEYS = [
  'v1',
  'v2',
  'v3',
  'v4',
  'v5',
  'v6',
  'v7',
  'v8',
  'v9',
  'v10',
  'v11',
  'v12',
  'v13',
  'nightly',
  'disclosure',
] as const;

// @lat: [[scripts-and-tooling#Scripts and tooling#Verification scripts]]
/** Normalizes flat inputs or a nested collector evidence object into flat sections. */
export function normalizeEvidenceInput(
  value: unknown,
  options: { readonly strictKeys?: boolean } = {},
): ValidityEvidenceInput {
  const root = isRecord(value) ? value : {};
  const nested = isRecord(root['evidence']) ? root['evidence'] : root;
  if (options.strictKeys === true) {
    const allowed = new Set<string>([
      'evidence',
      ...EVIDENCE_FLAT_INPUT_KEYS,
      ...EVIDENCE_SECTION_KEYS,
    ]);
    const keys = [
      ...Object.keys(root),
      ...(nested === root ? [] : Object.keys(nested)),
    ];
    const unknown = [...new Set(keys)].filter((key) => !allowed.has(key));
    if (unknown.length > 0) {
      throw new TypeError(
        `unsupported key in validity evidence: ${unknown.join(', ')}`,
      );
    }
  }
  for (const [key, section] of Object.entries(nested)) {
    if (/^v\d+$/.test(key) && !isRecord(section)) {
      throw new TypeError(`validity section ${key} must be an object`);
    }
  }
  const sections = nested as unknown as ValidityEvidence & {
    readonly v11?: ValidityEvidence['nightly'];
    readonly v12?: ValidityEvidence['disclosure'];
  };
  const flatKeys = EVIDENCE_FLAT_INPUT_KEYS;
  const flat: Record<string, unknown> = {};
  for (const key of flatKeys) {
    // Root wins, but a flat key nested under `evidence` is no longer dropped.
    if (root[key] !== undefined) flat[key] = root[key];
    else if (nested !== root && nested[key] !== undefined)
      flat[key] = nested[key];
  }
  return {
    ...(sections.v1 === undefined
      ? {}
      : {
          committedSeedSetHash: sections.v1.committedSeedSetHash,
          ...(sections.v1.committedSeedCommitment === undefined
            ? {}
            : {
                committedSeedCommitment: sections.v1.committedSeedCommitment,
              }),
          models: sections.v1.models,
          ...(sections.v1.committedRulesHash === undefined
            ? {}
            : { committedRulesHash: sections.v1.committedRulesHash }),
          ...(sections.v1.committedScoringHash === undefined
            ? {}
            : { committedScoringHash: sections.v1.committedScoringHash }),
        }),
    ...(sections.v2 === undefined ? {} : { outcomes: sections.v2.outcomes }),
    ...(sections.v3 === undefined ? {} : { archives: sections.v3.archives }),
    ...(sections.v4 === undefined ? {} : { golden: sections.v4 }),
    ...(sections.v5 === undefined ? {} : { referencePolicy: sections.v5 }),
    ...(sections.v6 === undefined ? {} : { exploits: sections.v6 }),
    ...(sections.v7 === undefined ? {} : { dominance: sections.v7 }),
    ...(sections.v8 === undefined
      ? {}
      : {
          calibration: withCalibrationBlockers(
            sections.v8.metrics,
            sections.v8.blockers,
            sections.v8.registryGate,
            sections.v8.agreement,
          ),
        }),
    ...(sections.v9 === undefined ? {} : { security: sections.v9 }),
    ...(sections.v13 === undefined ? {} : { coverage: sections.v13 }),
    ...(sections.v10 === undefined
      ? {}
      : { rankedAttemptCount: sections.v10.rankedAttemptCount }),
    ...(sections.nightly === undefined ? {} : { nightly: sections.nightly }),
    ...(sections.v11 === undefined ? {} : { nightly: sections.v11 }),
    ...(sections.disclosure === undefined
      ? {}
      : { disclosure: sections.disclosure }),
    ...(sections.v12 === undefined ? {} : { disclosure: sections.v12 }),
    ...(sections.authority === undefined
      ? {}
      : { authority: sections.authority }),
    ...(sections.portableSeals === undefined
      ? {}
      : { portableSeals: sections.portableSeals }),
    ...(sections.runtimeReprobe === undefined
      ? {}
      : { runtimeReprobe: sections.runtimeReprobe }),
    ...(sections.operatorEvidenceIntegrity === undefined
      ? {}
      : { operatorEvidenceIntegrity: sections.operatorEvidenceIntegrity }),
    ...(sections.architecture === undefined
      ? {}
      : { architecture: sections.architecture }),
    ...(sections.baseline === undefined ? {} : { baseline: sections.baseline }),
    ...(sections.performance === undefined
      ? {}
      : { performance: sections.performance }),
    ...flat,
  };
}

/** Maps supplied evidence sections onto their gate ids in deterministic order. */
function presentGateIds(evidence: ValidityEvidence): readonly ValidityGateId[] {
  const present: Record<ValidityGateId, boolean> = {
    V1: evidence.v1 !== undefined,
    V2: evidence.v2 !== undefined,
    V3: evidence.v3 !== undefined,
    V4: evidence.v4 !== undefined,
    V5: evidence.v5 !== undefined,
    V6: evidence.v6 !== undefined,
    V7: evidence.v7 !== undefined,
    V8: evidence.v8 !== undefined,
    V9: evidence.v9 !== undefined,
    V10: evidence.v10 !== undefined,
    V11: evidence.nightly !== undefined,
    V12: evidence.disclosure !== undefined,
    V13: evidence.v13 !== undefined,
  };
  return STRICT_RELEASE_GATE_IDS.filter((id) => present[id]);
}

/** True only when every supplied section is present and passes. */
export function validityEvidenceComplete(
  evidence: ValidityEvidence,
  options: ValidityVerifiers & {
    readonly requireAllGates?: boolean;
    readonly profile?: 'default' | 'strict';
  } = {},
): boolean {
  const { requireAllGates = true, profile = 'strict', ...verifiers } = options;
  if (!requireAllGates) {
    // Legacy check: at least nine gates evaluated and passed. The strict
    // thirteen-gate profile is not required in this mode.
    const results = evaluateValidityGates(evidence, verifiers);
    return results.filter((result) => result.pass).length >= 9;
  }
  const report = validityReleaseReport(evidence, verifiers, profile);
  if (!report.publishable) return false;
  return missingMandatoryGateIds(presentGateIds(evidence)).length === 0;
}

/** Summarizes every strict gate id that is absent or failing, in gate order. */
export function missingEvidenceSections(
  evidence: ValidityEvidence,
  verifiers: ValidityVerifiers = {},
): readonly string[] {
  const report = validityReleaseReport(evidence, verifiers);
  const byId = new Map(
    report.results.map((result) => [result.id, result] as const),
  );
  // An absent conditional gate (V10-V12) never enters `report.results`, so it
  // must be named from the strict id set rather than from failing results only.
  return STRICT_RELEASE_GATE_IDS.filter((id) => {
    const result = byId.get(id);
    return result === undefined || !result.pass;
  });
}

/** Structured automated validity evidence input exchanged between evidence callers. */
export interface AutomatedValidityEvidenceInput extends ValidityEvidenceInput {
  /** Skip deterministic exploit/dominance/security collection when supplied. */
  readonly collectDeterministicChecks?: boolean;
  /** Real credential values to scan for in public payloads (never names). */
  readonly secrets?: readonly string[];
  /** Public payloads that must not contain a secret. */
  readonly publicPayloads?: readonly unknown[];
  readonly architectureImports?: readonly {
    readonly from: string;
    readonly to: string;
  }[];
  /**
   * Attempt manifests used to derive the V1 fairness section when no V1
   * input is supplied. The manifests are the sealed source of truth, so the
   * collector never asks a caller to hand-write fairness pins.
   */
  readonly fairnessAttempts?: readonly FairnessManifestAttempt[];
}

// @lat: [[design-decisions#Design decisions#Evidence over claims]]
/**
 * M13-09 evidence collector. Deterministic V6/V7/V9 sections are generated
 * from the live harnesses; externally-derived V1-V5/V8 sections remain opt-in
 * and missing sections still fail closed.
 */
export function collectAutomatedValidityEvidence(
  input: AutomatedValidityEvidenceInput = {},
): ValidityEvidence {
  const {
    collectDeterministicChecks = true,
    secrets,
    publicPayloads,
    architectureImports,
    architecture: suppliedArchitecture,
    fairnessAttempts,
    ...base
  } = input;
  const derivedFairness =
    fairnessAttempts === undefined ||
    fairnessAttempts.length === 0 ||
    base.committedSeedSetHash !== undefined ||
    base.models !== undefined
      ? {}
      : fairnessBundleFromSeason(fairnessAttempts, {
          ...(base.stanceSeparability === undefined
            ? {}
            : { stanceSeparability: base.stanceSeparability }),
        });
  const describedLayers = new Set(
    describeArchitectureTable().map((row) => row.split(':', 1)[0] ?? ''),
  );
  const architecture =
    suppliedArchitecture ??
    (architectureImports === undefined
      ? undefined
      : architectureLayerEvidence(
          architectureImports.filter((edge) => describedLayers.has(edge.from)),
        ));
  const architectureSection =
    architecture !== undefined && architectureEvidenceValid(architecture)
      ? { architecture }
      : {};
  // Recomputed from the live registers, never accepted from the operator: an
  // untagged constant must be able to block publication on every path.
  const catalogProvenance =
    base.catalogProvenance ?? catalogProvenanceRegister();
  if (!collectDeterministicChecks)
    return buildValidityEvidence({
      ...derivedFairness,
      ...base,
      catalogProvenance,
      ...architectureSection,
    });
  // Measure the boundary against the committed declared allowlist instead of
  // re-deriving both sides from the same registry: declared = the committed
  // allowlist, exposed = the provider-facing schema surface. Secrets default
  // to the configured credentials, and public payloads default to the evidence
  // record itself so the scan is never a silent no-op.
  const declaredTools = declaredToolAllowlist();
  const exposedTools = exportToolSchemas().map((schema) => schema.name);
  const scannedSecrets = secrets ?? configuredSecretValues();
  return buildValidityEvidence({
    ...derivedFairness,
    ...base,
    catalogProvenance,
    ...architectureSection,
    runtimeReprobe: base.runtimeReprobe,
    exploits: base.exploits ?? collectExploitSuiteEvidence(),
    dominance: base.dominance ?? collectDominanceEvidence(),
    coverage: base.coverage ?? collectCoverageEvidence(),
    security:
      base.security ??
      capabilityEnforcementReport({
        declaredTools,
        exposedTools,
        secrets: scannedSecrets,
        publicPayloads: publicPayloads ?? [base],
      }),
  });
}

/** Input for the async automated evidence path that also runs the stance probe. */
export interface AutomatedValidityEvidenceWithStanceInput
  extends AutomatedValidityEvidenceInput {
  /** Stance probe options; `false` skips the live probe. */
  readonly stanceEvidence?: StanceSeparabilityEvidenceInput | false;
}

/**
 * Async counterpart of {@link collectAutomatedValidityEvidence}: it runs the
 * live stance freeze/separability probe and attaches the verdict, then defers
 * to the synchronous collector for the deterministic sections. A caller that
 * already has a verdict (for example `--validity-evidence`) keeps it.
 */
export async function collectAutomatedValidityEvidenceWithStance(
  input: AutomatedValidityEvidenceWithStanceInput = {},
): Promise<ValidityEvidence> {
  const { stanceEvidence, ...base } = input;
  const stanceSeparability =
    base.stanceSeparability ??
    (stanceEvidence === false
      ? undefined
      : await collectStanceSeparabilityEvidence(stanceEvidence ?? {}));
  return collectAutomatedValidityEvidence({
    ...base,
    ...(stanceSeparability === undefined ? {} : { stanceSeparability }),
  });
}

/** Structured archive evidence input exchanged between evidence callers. */
export interface ArchiveEvidenceInput {
  readonly directory: string;
  readonly runId?: string;
  readonly requiredRecordsPresent?: boolean;
  readonly reportMatchesSavedScore?: boolean;
}

/** Durable records whose absence means a run archive is not a complete run. */
const REQUIRED_ARCHIVE_RECORDS = ['run.sqlite'] as const;

/** Recomputes required-record presence from the archive manifest, not from a checksum verdict. */
function archiveHasRequiredRecords(
  manifest: {
    readonly entries?: unknown;
  } | null,
): boolean {
  if (manifest === null || !Array.isArray(manifest.entries)) return false;
  const paths = new Set(
    manifest.entries
      .filter((entry) => isRecord(entry) && typeof entry['path'] === 'string')
      .map((entry) => (entry as Record<string, unknown>)['path'] as string),
  );
  return REQUIRED_ARCHIVE_RECORDS.every((record) => paths.has(record));
}

/** Reads and verifies run archive manifests into V3 gate evidence rows. */
export async function collectArchiveEvidence(
  inputs: readonly ArchiveEvidenceInput[],
): Promise<ArchiveGateEvidence[]> {
  const rows: ArchiveGateEvidence[] = [];
  for (const input of inputs) {
    let runId = input.runId;
    let manifest: {
      readonly runId?: unknown;
      readonly rootHash?: unknown;
      readonly entries?: unknown;
    } | null = null;
    try {
      manifest = JSON.parse(
        await readFile(join(input.directory, 'archive.json'), 'utf8'),
      ) as {
        readonly runId?: unknown;
        readonly rootHash?: unknown;
        readonly entries?: unknown;
      };
    } catch {
      manifest = null;
    }
    if (
      runId === undefined &&
      manifest !== null &&
      typeof manifest.runId === 'string'
    ) {
      runId = manifest.runId;
    }
    const checksumValid =
      runId === undefined
        ? false
        : await verifyRunArchiveManifest(input.directory, runId).catch(
            () => false,
          );
    rows.push({
      runId: runId ?? input.directory,
      checksumValid,
      // Default fails closed; absent a supplied verdict, recompute from the
      // archive manifest instead of equating a checksum with record presence.
      requiredRecordsPresent:
        input.requiredRecordsPresent ?? archiveHasRequiredRecords(manifest),
      reportMatchesSavedScore: input.reportMatchesSavedScore ?? false,
      ...(typeof manifest?.rootHash === 'string'
        ? { rootHash: manifest.rootHash }
        : {}),
    });
  }
  return rows;
}

/** Parses `calibration:report --evidence-out` JSON into V8 gate metrics. */
export function parseCalibrationEvidence(
  value: unknown,
): CalibrationEvidenceMetrics {
  const root =
    value !== null && typeof value === 'object'
      ? (value as Record<string, unknown>)
      : null;
  const section =
    root?.['v8'] !== null && typeof root?.['v8'] === 'object'
      ? (root['v8'] as Record<string, unknown>)
      : root;
  const metrics = section?.['metrics'];
  if (!Array.isArray(metrics)) {
    throw new TypeError('calibration evidence must contain a metrics array');
  }
  const bandById = new Map(CALIBRATION_BANDS.map((band) => [band.id, band]));
  const parsed = metrics.map((entry, index) => {
    if (entry === null || typeof entry !== 'object') {
      throw new TypeError(`calibration metric ${index} is not an object`);
    }
    const record = entry as Record<string, unknown>;
    if (
      typeof record['id'] !== 'string' ||
      record['id'].length === 0 ||
      typeof record['withinBand'] !== 'boolean'
    ) {
      throw new TypeError(`calibration metric ${index} is invalid`);
    }
    const id = record['id'];
    const declaredWithinBand = record['withinBand'];
    // withinBand is physics truth, not a claim: when the evidence carries its
    // raw observation, recompute it against the published band and reject a
    // literal that disagrees. Legacy evidence without the raw pair keeps its
    // declared value, but the release report always emits observed + unit.
    const hasObserved = record['observed'] !== undefined;
    const hasUnit = record['unit'] !== undefined;
    if (hasObserved !== hasUnit) {
      throw new TypeError(
        `calibration metric ${index} has incomplete observation data`,
      );
    }
    let withinBand = declaredWithinBand;
    if (hasObserved) {
      const observed = record['observed'];
      if (
        observed !== null &&
        (typeof observed !== 'number' || !Number.isFinite(observed))
      ) {
        throw new TypeError(
          `calibration metric ${index} has an invalid observed value`,
        );
      }
      if (typeof record['unit'] !== 'string') {
        throw new TypeError(`calibration metric ${index} has an invalid unit`);
      }
      // Only a compatible observation can be recomputed against the band: an
      // incompatible unit or a missing value stores the band unit, so the
      // emitted pair cannot reproduce its original disposition. Those keep
      // their declared (fail-closed) verdict. Unknown ids are rejected by the
      // V8 band-coverage gate, so retaining their verdict cannot pass a real
      // published band.
      const disposition = record['disposition'];
      if (
        disposition !== undefined &&
        disposition !== 'pass' &&
        disposition !== 'documented' &&
        declaredWithinBand
      ) {
        throw new TypeError(
          `calibration metric ${index} claims withinBand for a ${disposition} observation`,
        );
      }
      const band = bandById.get(id);
      if (
        band !== undefined &&
        (disposition === 'pass' || disposition === 'documented')
      ) {
        withinBand = evaluateCalibrationBand(band, {
          id,
          value: observed as number | null,
          unit: record['unit'],
        }).withinBand;
        if (withinBand !== declaredWithinBand) {
          throw new TypeError(
            `calibration metric ${index} withinBand disagrees with recomputation`,
          );
        }
      }
    }
    // A bare `waived` flag is an operator assertion, not evidence: require the
    // review scope fields so the gate can re-check expiry and band/source.
    if (record['waived'] === true) {
      if (
        typeof record['sourceId'] !== 'string' ||
        typeof record['asOf'] !== 'string' ||
        Number.isNaN(Date.parse(record['asOf'])) ||
        record['decision'] !== 'accept'
      ) {
        throw new TypeError(
          `calibration metric ${index} waived without a scoped accept review`,
        );
      }
    }
    const disposition: CalibrationMetricEvidence['disposition'] =
      record['disposition'] === 'pass' ||
      record['disposition'] === 'documented' ||
      record['disposition'] === 'incompatible-units' ||
      record['disposition'] === 'missing-observation'
        ? record['disposition']
        : undefined;
    const decision: CalibrationMetricEvidence['decision'] =
      record['decision'] === 'accept' || record['decision'] === 'reject'
        ? record['decision']
        : undefined;
    return {
      id,
      withinBand,
      ...(record['waived'] === true ? { waived: true } : {}),
      ...(typeof record['sourceId'] === 'string'
        ? { sourceId: record['sourceId'] }
        : {}),
      ...(typeof record['asOf'] === 'string' ? { asOf: record['asOf'] } : {}),
      ...(decision === undefined ? {} : { decision }),
      ...(typeof record['expiresOn'] === 'string'
        ? { expiresOn: record['expiresOn'] }
        : {}),
      // Forward the raw observation so the release gate can recompute
      // `withinBand` from physics instead of trusting this declared value.
      ...(hasObserved ? { observed: record['observed'] as number | null } : {}),
      ...(hasUnit ? { unit: record['unit'] as string } : {}),
      ...(disposition === undefined ? {} : { disposition }),
    };
  });
  const blockers = section?.['blockers'];
  if (blockers !== undefined && !calibrationEvidenceBlockersValid(blockers)) {
    throw new TypeError('calibration blockers are invalid');
  }
  const registryGateRaw = section?.['registryGate'];
  let registryGate: CalibrationRegistryGateEvidence | undefined;
  if (registryGateRaw !== undefined) {
    if (
      registryGateRaw === null ||
      typeof registryGateRaw !== 'object' ||
      Array.isArray(registryGateRaw)
    ) {
      throw new TypeError('calibration registry gate is invalid');
    }
    const record = registryGateRaw as Record<string, unknown>;
    if (
      typeof record['ok'] !== 'boolean' ||
      typeof record['status'] !== 'string' ||
      record['status'].length === 0
    ) {
      throw new TypeError('calibration registry gate is invalid');
    }
    registryGate = { ok: record['ok'], status: record['status'] };
  }
  const agreementRaw = section?.['agreement'];
  let agreement: CalibrationGateAgreement | undefined;
  if (agreementRaw !== undefined) {
    if (
      agreementRaw !== 'both-pass' &&
      agreementRaw !== 'registry-blocked' &&
      agreementRaw !== 'band-blocked' &&
      agreementRaw !== 'both-blocked'
    ) {
      throw new TypeError('calibration agreement is invalid');
    }
    agreement = agreementRaw;
  }
  return withCalibrationBlockers(
    parsed,
    blockers as readonly CalibrationBlockerEvidence[] | undefined,
    registryGate,
    agreement,
  );
}
