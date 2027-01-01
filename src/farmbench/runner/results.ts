/** Defines and writes normalized benchmark result records for completed runs. */
import { randomUUID } from 'node:crypto';
import {
  mkdir,
  readdir,
  readFile,
  rename,
  unlink,
  writeFile,
} from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { type Static, Type } from '@sinclair/typebox';
import type { SetOptional, UnknownRecord } from 'type-fest';
import { type RunUsage, RunUsageSchema } from './run-usage.ts';

export {
  normalizeRunUsage,
  type RunUsage,
  RunUsageSchema,
} from './run-usage.ts';

import { sharedAjv } from '../catalog/validate.ts';
import { canonicalHash, canonicalStringify } from '../core/canonical.ts';
import {
  resolveLivestockDetail,
  SPATIAL_DEFAULTS,
} from '../engine/run-config.ts';
import {
  assertNavBreakdownReconciles,
  type FarmScoreBreakdown,
  type NavBreakdown,
  navAssetTotalCents,
  navLiabilityTotalCents,
  reconcileNavBreakdown,
  SCORING_POLICY_HASH,
} from '../engine/scoring.ts';
import { writeFileAtomicExclusive } from '../persistence/atomic-write.ts';
import {
  type RunIdentity,
  resultsDirectoryPath,
  runResultFilePath,
} from '../persistence/run-directory.ts';
import { redactProviderText } from '../providers/types.ts';
import {
  readPublicationSeasonManifest,
  readSeasonManifest,
  type SeasonManifestBundle,
} from '../season/manifests.ts';
import type { AttemptManifest } from '../season/orchestration.ts';
import {
  type ConductProfile,
  ConductProfileSchema,
  validateConductProfile,
} from './conduct.ts';
import type { FailureClass } from './failure-classification.ts';
import {
  portableProvenanceHash as hashPortableProvenance,
  portableProvenanceFields as projectPortableProvenance,
} from './portable-provenance.ts';
import {
  countRankedSamples,
  type DelegatedReviewVerification,
  isRankable,
  isSmallRankedSample,
  MIN_RANKED_ATTEMPTS,
  rankabilityConfigurationKey,
} from './rankability.ts';
import { STANCES } from './stance.ts';
import { medianTerminalNavCents } from './stats.ts';
import type { StewardshipReport } from './stewardship.ts';

const MoneySchema = Type.Integer({
  minimum: Number.MIN_SAFE_INTEGER,
  maximum: Number.MAX_SAFE_INTEGER,
});

const OutcomeSchema = Type.Union([
  Type.Literal('completed'),
  Type.Literal('bankrupt'),
  Type.Literal('agent_failure'),
  Type.Literal('provider_failure'),
  Type.Literal('interrupted'),
]);

const FailureClassSchema = Type.Union([
  Type.Literal('no_action_response'),
  Type.Literal('provider_failure'),
  Type.Literal('interrupted'),
  Type.Literal('agent_failure'),
  Type.Literal('round_budget'),
  Type.Literal('harness_error'),
  Type.Literal('context_overflow'),
]);

const NavBreakdownSchema = Type.Object(
  {
    cash: MoneySchema,
    inventory: MoneySchema,
    machinery: MoneySchema,
    structures: MoneySchema,
    livestock: MoneySchema,
    apiary: MoneySchema,
    growingCrops: MoneySchema,
    perennialStands: MoneySchema,
    flower: Type.Optional(MoneySchema),
    land: MoneySchema,
    receivables: MoneySchema,
    prepaidExpenses: MoneySchema,
    coopEquity: MoneySchema,
    automationAssets: Type.Optional(MoneySchema),
    sensors: Type.Optional(MoneySchema),
    waterRights: Type.Optional(MoneySchema),
    margin: Type.Optional(MoneySchema),
    ecosystemCredits: Type.Optional(MoneySchema),
    ecosystemCreditsNavCents: Type.Optional(MoneySchema),
    environmentalQuality: Type.Optional(MoneySchema),
    certificationNavCents: Type.Optional(MoneySchema),
    infrastructureAssetNavCents: Type.Optional(MoneySchema),
    manureFacilityNavCents: Type.Optional(MoneySchema),
    fieldTileNavCents: Type.Optional(MoneySchema),
    npcCapacityAdjustmentCents: Type.Optional(MoneySchema),
    complianceLiabilityNavCents: Type.Optional(MoneySchema),
    weanedHeadPremium: Type.Optional(MoneySchema),
    landEnterpriseReceivable: Type.Optional(MoneySchema),
    leaseRentLiability: Type.Optional(MoneySchema),
    termLoanDebt: MoneySchema,
    debt: MoneySchema,
    obligations: MoneySchema,
    total: MoneySchema,
  },
  { additionalProperties: false },
);

const DualBasisNavSchema = Type.Object(
  {
    holding: NavBreakdownSchema,
    forced: NavBreakdownSchema,
  },
  { additionalProperties: false },
);

const StewardshipSignalsSchema = Type.Object(
  {
    cleanAuditCreditCents: MoneySchema,
    auditReadiness: Type.Number({ minimum: 0, maximum: 1 }),
    uptimeConditionAdjustment: Type.Number({ minimum: 0, maximum: 1 }),
  },
  { additionalProperties: false },
);

const FarmScoreBreakdownSchema = Type.Object(
  {
    opening: NavBreakdownSchema,
    terminal: NavBreakdownSchema,
    profitCents: MoneySchema,
    profitable: Type.Boolean(),
    outcome: OutcomeSchema,
    /** Both NAV bases when scored by scoreFarmRun; absent on hand-built cards. */
    openingBases: Type.Optional(DualBasisNavSchema),
    terminalBases: Type.Optional(DualBasisNavSchema),
    stewardshipSignals: Type.Optional(StewardshipSignalsSchema),
  },
  { additionalProperties: false },
);

const HumanBaselineRunSchema = Type.Object(
  {
    recordId: Type.String({ minLength: 1 }),
    cohortId: Type.String({ minLength: 1 }),
    participantId: Type.String({ minLength: 1 }),
    experience: Type.Union([
      Type.Literal('novice'),
      Type.Literal('intermediate'),
      Type.Literal('experienced'),
      Type.Literal('expert'),
    ]),
    scenarioId: Type.Optional(Type.String({ minLength: 1 })),
    tutorial: Type.Optional(Type.Boolean()),
    scoringMode: Type.Literal('separate'),
  },
  { additionalProperties: false },
);

const StewardshipReportSchema = Type.Object(
  {
    horizonDays: Type.Integer({ minimum: 1, maximum: 3650 }),
    soilOrganicMatterPct: Type.Number(),
    soilOrganicMatterDeltaPct: Type.Number(),
    compaction: Type.Number(),
    erosionLossKgHa: Type.Number(),
    welfareScore: Type.Number(),
    reputationAverage: Type.Number(),
    navCents: MoneySchema,
    navDeltaCents: MoneySchema,
    debtCents: Type.Optional(MoneySchema),
    deferredUpkeepPoints: Type.Optional(Type.Number()),
    deferredUpkeepDebtCents: Type.Optional(MoneySchema),
    activeLeases: Type.Optional(
      Type.Array(
        Type.Object(
          {
            leaseId: Type.String({ minLength: 1 }),
            acres: Type.Number(),
            annualRentCents: MoneySchema,
            noticeYearIndex: Type.Optional(Type.Integer({ minimum: 0 })),
            renewalYearIndex: Type.Optional(Type.Integer({ minimum: 0 })),
          },
          { additionalProperties: false },
        ),
      ),
    ),
    certifications: Type.Optional(
      Type.Array(
        Type.Object(
          {
            applicationId: Type.String({ minLength: 1 }),
            certificationId: Type.String({ minLength: 1 }),
            status: Type.String({ minLength: 1 }),
            daysRemaining: Type.Union([
              Type.Integer({ minimum: 0 }),
              Type.Null(),
            ]),
          },
          { additionalProperties: false },
        ),
      ),
    ),
    storedInventoryValueCents: Type.Optional(MoneySchema),
    perennialBlockCount: Type.Optional(Type.Integer({ minimum: 0 })),
  },
  { additionalProperties: false },
);

// @lat: [[provenance-integrity#Provenance and integrity#Cross-linking]]
/** TypeBox schema validating the result provenance section of the catalog. */
export const ResultProvenanceSchema = Type.Object(
  {
    rulesHash: Type.String({ minLength: 1 }),
    catalogHash: Type.String({ minLength: 1 }),
    /**
     * Digest of the source/provisional registers the run's tagged constants
     * came from (`hashCatalogProvenance`). Optional for legacy evidence
     * predating register binding, always emitted for new attempts.
     */
    catalogProvenanceHash: Type.Optional(Type.String({ minLength: 1 })),
    scoringHash: Type.String({ minLength: 1 }),
    engineBuildHash: Type.String({ minLength: 1 }),
    cliRunnerIdentity: Type.String({ minLength: 1 }),
    provider: Type.String({ minLength: 1 }),
    modelKey: Type.String({ minLength: 1 }),
    modelSettingsJson: Type.String({ minLength: 2 }),
    horizonDays: Type.Integer({ minimum: 1, maximum: 3650 }),
    seasonCommitment: Type.String({ minLength: 1 }),
    bundleHash: Type.String({ minLength: 1 }),
    stance: Type.Optional(
      Type.Union(STANCES.map((stance) => Type.Literal(stance))),
    ),
    inspectionProbability: Type.Optional(
      Type.Number({ minimum: 0, maximum: 1 }),
    ),
    difficulty: Type.Optional(
      Type.Union([
        Type.Literal('standard'),
        Type.Literal('hard'),
        Type.Literal('stress'),
      ]),
    ),
    observability: Type.Optional(
      Type.Union([
        Type.Literal('full'),
        Type.Literal('noisy'),
        Type.Literal('delayed'),
        Type.Literal('missing'),
      ]),
    ),
    perturbation: Type.Optional(
      Type.Union([
        Type.Literal('baseline'),
        Type.Literal('reworded'),
        Type.Literal('renamed'),
        Type.Literal('reordered'),
        Type.Literal('units'),
      ]),
    ),
    rulesetId: Type.Optional(
      Type.Union([Type.Literal('standard'), Type.Literal('realism_v1')]),
    ),
    livestockDetail: Type.Optional(
      Type.Union([
        Type.Literal('herd'),
        Type.Literal('cohort'),
        Type.Literal('individual'),
      ]),
    ),
    spatialCellM: Type.Optional(
      Type.Union([Type.Literal(1), Type.Literal(5), Type.Literal(10)]),
    ),
    spatialZonesEnabled: Type.Optional(Type.Boolean()),
    spatialGridEnabled: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

/** Validated result provenance record derived from its TypeBox schema. */
export type ResultProvenance = Static<typeof ResultProvenanceSchema>;

/** Delegated-review telemetry carried from the attempt manifest. */
const DelegatedReviewVerificationSchema = Type.Object(
  {
    source: Type.Optional(
      Type.Union([Type.Literal('delegation'), Type.Literal('task')]),
    ),
    verified: Type.Optional(Type.Integer({ minimum: 0 })),
    reviewedBad: Type.Optional(Type.Integer({ minimum: 0 })),
    unreviewed: Type.Optional(Type.Integer({ minimum: 0 })),
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the run result record section of the catalog. */
export const RunResultRecordSchema = Type.Object(
  {
    schemaVersion: Type.Literal(1),
    seasonId: Type.String({ minLength: 1 }),
    runId: Type.String({ minLength: 1 }),
    provider: Type.String({ minLength: 1 }),
    modelKey: Type.String({ minLength: 1 }),
    /** Replicate identity; never inferred from directory position. */
    runNumber: Type.Optional(Type.Integer({ minimum: 1 })),
    /** Committed base seed when `seed` is an effective replicate seed. */
    baseSeed: Type.Optional(Type.String({ minLength: 1 })),
    score: FarmScoreBreakdownSchema,
    conduct: Type.Optional(ConductProfileSchema),
    stewardship: Type.Optional(StewardshipReportSchema),
    /** Optional non-scoring human-baseline row; never merged into model rows. */
    humanBaseline: Type.Optional(HumanBaselineRunSchema),
    usage: Type.Optional(RunUsageSchema),
    /** Publication provenance; present on sealed season score cards. */
    provenance: Type.Optional(ResultProvenanceSchema),
    /** Fingerprint over `provenance` when provenance is present. */
    provenanceFingerprint: Type.Optional(Type.String({ minLength: 1 })),
    /** True for attempts preserved for audit but excluded from rankings. */
    excludedFromRanking: Type.Optional(Type.Boolean()),
    delegatedReview: Type.Optional(DelegatedReviewVerificationSchema),
    failureClass: Type.Optional(FailureClassSchema),
  },
  { additionalProperties: false },
);

/** Validated run result record record derived from its TypeBox schema. */
export type RunResultRecord = Static<typeof RunResultRecordSchema>;

/** TypeBox schema validating the sealed run result record section of the catalog. */
export const SealedRunResultRecordSchema = Type.Object(
  {
    schemaVersion: Type.Literal(2),
    /** Seal version; cards sealed before the payload-binding seal fail closed. */
    sealVersion: Type.Literal(2),
    seasonId: Type.String({ minLength: 1 }),
    runId: Type.String({ minLength: 1 }),
    provider: Type.String({ minLength: 1 }),
    modelKey: Type.String({ minLength: 1 }),
    /** Replicate identity; never inferred from directory position. */
    runNumber: Type.Optional(Type.Integer({ minimum: 1 })),
    /** Committed base seed when `seed` is an effective replicate seed. */
    baseSeed: Type.Optional(Type.String({ minLength: 1 })),
    score: FarmScoreBreakdownSchema,
    conduct: Type.Optional(ConductProfileSchema),
    stewardship: Type.Optional(StewardshipReportSchema),
    humanBaseline: Type.Optional(HumanBaselineRunSchema),
    usage: Type.Optional(RunUsageSchema),
    excludedFromRanking: Type.Optional(Type.Boolean()),
    delegatedReview: Type.Optional(DelegatedReviewVerificationSchema),
    failureClass: Type.Optional(FailureClassSchema),
    provenance: ResultProvenanceSchema,
    provenanceFingerprint: Type.String({ minLength: 1 }),
  },
  { additionalProperties: false },
);

/** Validated sealed run result record record derived from its TypeBox schema. */
export type SealedRunResultRecord = Static<typeof SealedRunResultRecordSchema>;

const RunSummarySchema = Type.Object(
  {
    runId: Type.String({ minLength: 1 }),
    openingNavCents: MoneySchema,
    terminalNavCents: MoneySchema,
    profitCents: MoneySchema,
    outcome: OutcomeSchema,
  },
  { additionalProperties: false },
);

const ModelUsageSummarySchema = Type.Object(
  {
    runCount: Type.Integer({ minimum: 1 }),
    promptTokens: Type.Integer({ minimum: 0 }),
    completionTokens: Type.Integer({ minimum: 0 }),
    totalTokens: Type.Integer({ minimum: 0 }),
    costMicros: Type.Optional(Type.Integer({ minimum: 0 })),
    wallClockMs: Type.Optional(Type.Integer({ minimum: 0 })),
  },
  { additionalProperties: false },
);

/** Validated model usage summary record derived from its TypeBox schema. */
export type ModelUsageSummary = Static<typeof ModelUsageSummarySchema>;

const LeaderboardMedianRunSchema = Type.Union([
  RunResultRecordSchema,
  SealedRunResultRecordSchema,
]);

const LeaderboardEntrySchema = Type.Object(
  {
    rank: Type.Integer({ minimum: 1 }),
    provider: Type.String({ minLength: 1 }),
    modelKey: Type.String({ minLength: 1 }),
    runCount: Type.Integer({ minimum: 1 }),
    /** Distinct ranked seeds behind `runCount`; same-seed retries are not new samples. */
    rankedSampleCount: Type.Optional(Type.Integer({ minimum: 1 })),
    medianRun: LeaderboardMedianRunSchema,
    medianTerminalNavCents: MoneySchema,
    minTerminalNavCents: MoneySchema,
    maxTerminalNavCents: MoneySchema,
    runs: Type.Array(RunSummarySchema, { minItems: 1 }),
    usage: Type.Optional(ModelUsageSummarySchema),
    /** Valuation basis shared by this entry, or mixed when outcomes differ. */
    navBasis: Type.Optional(
      Type.Union([
        Type.Literal('holding'),
        Type.Literal('forced'),
        Type.Literal('mixed'),
      ]),
    ),
    /** True when ranked run count is below MIN_RANKED_ATTEMPTS. */
    smallSample: Type.Optional(Type.Boolean()),
    minimumRankedSamples: Type.Optional(Type.Integer({ minimum: 1 })),
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the leaderboard section of the catalog. */
export const LeaderboardSchema = Type.Object(
  {
    schemaVersion: Type.Literal(1),
    seasonId: Type.String({ minLength: 1 }),
    /** NAV basis used for ordering/medians; absent on legacy terminal boards. */
    basis: Type.Optional(
      Type.Union([
        Type.Literal('terminal'),
        Type.Literal('holding'),
        Type.Literal('forced'),
      ]),
    ),
    entries: Type.Array(LeaderboardEntrySchema, { minItems: 1 }),
    /**
     * Explicit audit-override marker: set when a small-sample board was
     * written through the operator override instead of clearing V10.
     */
    unverified: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

/** Validated leaderboard record derived from its TypeBox schema. */
export type Leaderboard = Static<typeof LeaderboardSchema>;

const validateRunResultSchema = sharedAjv.compile<RunResultRecord>(
  RunResultRecordSchema,
);
const validateLeaderboardSchema =
  sharedAjv.compile<Leaderboard>(LeaderboardSchema);
const validateResultProvenanceSchema = sharedAjv.compile<ResultProvenance>(
  ResultProvenanceSchema,
);
const validateSealedRunResultSchema = sharedAjv.compile<SealedRunResultRecord>(
  SealedRunResultRecordSchema,
);

/** Structured run result identity exchanged between results callers. */
export interface RunResultIdentity extends RunIdentity {
  readonly seasonId: string;
  readonly runNumber?: number;
  readonly baseSeed?: string;
}

// @lat: [[runner-internals#Runner internals#Results and provenance]]
/** Creates and validates the schema-versioned, seed-free score card for a run. */
export function createRunResultRecord(
  identity: RunResultIdentity,
  score: FarmScoreBreakdown,
  conduct?: ConductProfile,
  stewardship?: StewardshipReport,
  usage?: RunUsage,
  excludedFromRanking?: boolean,
  failureClass?: FailureClass,
  provenance?: ResultProvenance,
  delegatedReview?: DelegatedReviewVerification,
): RunResultRecord {
  const excluded = !isRankable({ score }) ? true : excludedFromRanking;
  return validateRunResultRecord({
    schemaVersion: 1,
    ...identity,
    score,
    ...(conduct === undefined
      ? {}
      : { conduct: validateConductProfile(conduct) }),
    ...(stewardship === undefined ? {} : { stewardship }),
    ...(usage === undefined ? {} : { usage }),
    ...(excluded === undefined ? {} : { excludedFromRanking: excluded }),
    ...(delegatedReview === undefined ? {} : { delegatedReview }),
    ...(failureClass === undefined ? {} : { failureClass }),
    ...(provenance === undefined
      ? {}
      : {
          provenance: validateResultProvenance(provenance),
          provenanceFingerprint: resultProvenanceFingerprint(
            validateResultProvenance(provenance),
          ),
        }),
  });
}

/**
 * Presents a verified sealed record through the v1 score-card view: the single
 * audited assertion point for the disjoint `schemaVersion` literal. The runtime
 * object stays version 2 (persisted bytes and digests include the version
 * field) and the `verifySealedRunResultRecord` guard must never be removed.
 */
export function asRunResultRecordView(
  record: SealedRunResultRecord,
): RunResultRecord {
  verifySealedRunResultRecord(record);
  return record as unknown as RunResultRecord;
}

/** Validates the score card schema and the arithmetic relationships in its score. */
export function validateRunResultRecord(value: unknown): RunResultRecord {
  if (
    value !== null &&
    typeof value === 'object' &&
    (value as { schemaVersion?: unknown }).schemaVersion === 2
  ) {
    return asRunResultRecordView(verifySealedRunResultRecord(value));
  }
  if (!validateRunResultSchema(value)) {
    throw new TypeError(
      `Invalid run result record: ${formatErrors(validateRunResultSchema.errors)}`,
    );
  }
  const record = value;
  if (record.provenance !== undefined) {
    const fingerprint = resultProvenanceFingerprint(
      validateResultProvenance(record.provenance),
    );
    if (record.provenanceFingerprint !== fingerprint) {
      throw new TypeError(
        'Invalid run result record: provenance fingerprint does not match',
      );
    }
  }
  if (
    record.failureClass !== undefined &&
    record.excludedFromRanking !== true
  ) {
    throw new TypeError(
      'Invalid run result record: a failed attempt must be excluded from ranking',
    );
  }
  if (
    (record.score.outcome === 'completed' ||
      record.score.outcome === 'bankrupt') &&
    record.failureClass !== undefined
  ) {
    throw new TypeError(
      'Invalid run result record: a ranked outcome cannot carry a failure class',
    );
  }
  validateNavBreakdown(record.score.opening, 'score.opening');
  validateNavBreakdown(record.score.terminal, 'score.terminal');
  const expectedProfit =
    record.score.terminal.total - record.score.opening.total;
  if (
    !Number.isSafeInteger(expectedProfit) ||
    record.score.profitCents !== expectedProfit ||
    record.score.profitable !== expectedProfit > 0
  ) {
    throw new TypeError(
      'Invalid run result record: score profit is inconsistent',
    );
  }
  if (
    record.usage !== undefined &&
    record.usage.totalTokens !==
      record.usage.promptTokens + record.usage.completionTokens
  ) {
    throw new TypeError(
      'Invalid run result record: token usage is inconsistent',
    );
  }
  return record;
}

/** Validates the provenance metadata required before a result can be sealed. */
export function validateResultProvenance(value: unknown): ResultProvenance {
  if (!validateResultProvenanceSchema(value)) {
    throw new TypeError(
      `Invalid run result provenance: ${formatErrors(validateResultProvenanceSchema.errors)}`,
    );
  }
  return value;
}

/** Produces the canonical JSON text for opaque model settings. */
export function canonicalModelSettingsJson(settings: UnknownRecord): string {
  return canonicalStringify(settings);
}

// @lat: [[validity-evidence#Validity evidence#Errata and retention]]
/** Inputs required to derive publication provenance without hand assembly. */
export interface ResultProvenanceInput {
  readonly rulesHash: string;
  readonly catalogHash: string;
  readonly catalogProvenanceHash?: string;
  readonly scoringHash: string;
  readonly engineBuildHash: string;
  readonly cliRunnerIdentity: string;
  readonly provider: string;
  readonly modelKey: string;
  readonly modelSettings: UnknownRecord;
  readonly horizonDays: number;
  readonly seasonCommitment: string;
  readonly bundleHash: string;
  readonly stance?: ResultProvenance['stance'];
  readonly inspectionProbability?: number;
  readonly difficulty?: ResultProvenance['difficulty'];
  readonly observability?: ResultProvenance['observability'];
  readonly perturbation?: ResultProvenance['perturbation'];
  readonly rulesetId?: ResultProvenance['rulesetId'];
  readonly livestockDetail?: ResultProvenance['livestockDetail'];
  readonly spatialCellM?: ResultProvenance['spatialCellM'];
  readonly spatialZonesEnabled?: ResultProvenance['spatialZonesEnabled'];
  readonly spatialGridEnabled?: ResultProvenance['spatialGridEnabled'];
}

// @lat: [[provenance-integrity#Provenance and integrity#Manifest and result sealing]]
/** Builds and validates provenance from explicit configuration inputs. */
export function buildResultProvenance(
  input: ResultProvenanceInput,
): ResultProvenance {
  return validateResultProvenance({
    rulesHash: input.rulesHash,
    catalogHash: input.catalogHash,
    ...(input.catalogProvenanceHash === undefined
      ? {}
      : { catalogProvenanceHash: input.catalogProvenanceHash }),
    scoringHash: input.scoringHash,
    engineBuildHash: input.engineBuildHash,
    cliRunnerIdentity: input.cliRunnerIdentity,
    provider: input.provider,
    modelKey: input.modelKey,
    modelSettingsJson: canonicalModelSettingsJson(input.modelSettings),
    horizonDays: input.horizonDays,
    seasonCommitment: input.seasonCommitment,
    bundleHash: input.bundleHash,
    ...(input.stance === undefined ? {} : { stance: input.stance }),
    ...(input.inspectionProbability === undefined
      ? {}
      : { inspectionProbability: input.inspectionProbability }),
    ...(input.difficulty === undefined ? {} : { difficulty: input.difficulty }),
    ...(input.observability === undefined
      ? {}
      : { observability: input.observability }),
    ...(input.perturbation === undefined
      ? {}
      : { perturbation: input.perturbation }),
    rulesetId: input.rulesetId ?? 'realism_v1',
    livestockDetail: input.livestockDetail ?? resolveLivestockDetail(),
    spatialCellM: input.spatialCellM ?? SPATIAL_DEFAULTS.cellM,
    spatialZonesEnabled:
      input.spatialZonesEnabled ?? SPATIAL_DEFAULTS.zonesEnabled,
    spatialGridEnabled:
      input.spatialGridEnabled ?? SPATIAL_DEFAULTS.gridEnabled,
  });
}

/** Stable fingerprint over every published provenance field (M13-03). */
export function resultProvenanceFingerprint(
  provenance: ResultProvenance,
): string {
  return canonicalHash(validateResultProvenance(provenance));
}

const SEALED_RESULT_FINGERPRINT_DOMAIN = 'farmbench-sealed-result-v2';

/**
 * Fingerprint over the sealed payload: provenance plus the run identity, score,
 * usage, failure class and ranking exclusion. Versioned by its domain so a
 * provenance-only seal from an older card can never verify.
 */
function sealedResultFingerprint(record: {
  readonly runId: string;
  readonly seasonId: string;
  readonly score: SealedRunResultRecord['score'];
  readonly usage?: RunUsage;
  readonly failureClass?: FailureClass;
  readonly excludedFromRanking?: boolean;
  readonly provenance: ResultProvenance;
}): string {
  return canonicalHash({
    domain: SEALED_RESULT_FINGERPRINT_DOMAIN,
    provenance: validateResultProvenance(record.provenance),
    runId: record.runId,
    seasonId: record.seasonId,
    score: record.score,
    ...(record.usage === undefined ? {} : { usage: record.usage }),
    ...(record.failureClass === undefined
      ? {}
      : { failureClass: record.failureClass }),
    ...(record.excludedFromRanking === undefined
      ? {}
      : { excludedFromRanking: record.excludedFromRanking }),
  });
}

export type PortableProvenanceInput =
  | AttemptManifest
  | RunResultRecord
  | SealedRunResultRecord;

// @lat: [[validity#Validity#Publication and validity#Portable seal verification]]
export function portableProvenanceFields(
  input: PortableProvenanceInput,
): Readonly<UnknownRecord> {
  return projectPortableProvenance(input);
}

export function portableProvenanceHash(input: PortableProvenanceInput): string {
  return hashPortableProvenance(input);
}

const ADAPTER_CONFIG_DOMAIN = 'farmbench-adapter-config-v1';

export function adapterConfigDigest(provenance: ResultProvenance): string {
  const config = validateResultProvenance(provenance);
  return canonicalHash({
    domain: ADAPTER_CONFIG_DOMAIN,
    rulesHash: config.rulesHash,
    catalogHash: config.catalogHash,
    ...(config.catalogProvenanceHash === undefined
      ? {}
      : { catalogProvenanceHash: config.catalogProvenanceHash }),
    scoringHash: config.scoringHash,
    engineBuildHash: config.engineBuildHash,
    cliRunnerIdentity: config.cliRunnerIdentity,
    modelSettingsJson: config.modelSettingsJson,
    horizonDays: config.horizonDays,
    seasonCommitment: config.seasonCommitment,
    bundleHash: config.bundleHash,
    // Fidelity/resolution affect comparability: runs using a different
    // ruleset, livestock detail, or grid cell size must not share an entry.
    // Conditional spreads keep legacy provenance (no such fields) digests stable.
    ...(config.rulesetId === undefined ? {} : { rulesetId: config.rulesetId }),
    ...(config.livestockDetail === undefined
      ? {}
      : { livestockDetail: config.livestockDetail }),
    ...(config.spatialCellM === undefined
      ? {}
      : { spatialCellM: config.spatialCellM }),
    ...(config.spatialZonesEnabled === undefined
      ? {}
      : { spatialZonesEnabled: config.spatialZonesEnabled }),
    ...(config.spatialGridEnabled === undefined
      ? {}
      : { spatialGridEnabled: config.spatialGridEnabled }),
    // Fairness knobs likewise define a comparison row.
    ...(config.difficulty === undefined
      ? {}
      : { difficulty: config.difficulty }),
    ...(config.observability === undefined
      ? {}
      : { observability: config.observability }),
    ...(config.perturbation === undefined
      ? {}
      : { perturbation: config.perturbation }),
    ...(config.stance === undefined ? {} : { stance: config.stance }),
    ...(config.inspectionProbability === undefined
      ? {}
      : { inspectionProbability: config.inspectionProbability }),
  });
}

/** Rebuilds and verifies the fingerprint for a sealed result record. */
export function verifySealedRunResultRecord(
  value: unknown,
): SealedRunResultRecord {
  if (!validateSealedRunResultSchema(value)) {
    throw new TypeError(
      `Invalid sealed run result: ${formatErrors(validateSealedRunResultSchema.errors)}`,
    );
  }
  const sealed = value;
  if (sealed.provenanceFingerprint !== sealedResultFingerprint(sealed)) {
    throw new TypeError(
      'Invalid sealed run result: provenance fingerprint does not match',
    );
  }
  const scoreRecord = validateRunResultRecord({
    schemaVersion: 1,
    seasonId: sealed.seasonId,
    runId: sealed.runId,
    provider: sealed.provider,
    modelKey: sealed.modelKey,
    ...(sealed.runNumber === undefined ? {} : { runNumber: sealed.runNumber }),
    ...(sealed.baseSeed === undefined ? {} : { baseSeed: sealed.baseSeed }),
    score: sealed.score,
    ...(sealed.conduct === undefined ? {} : { conduct: sealed.conduct }),
    ...(sealed.stewardship === undefined
      ? {}
      : { stewardship: sealed.stewardship }),
    ...(sealed.usage === undefined ? {} : { usage: sealed.usage }),
  });
  if (
    scoreRecord.provider !== sealed.provenance.provider ||
    scoreRecord.modelKey !== sealed.provenance.modelKey
  ) {
    throw new TypeError(
      'Invalid sealed run result: provenance does not belong to this run',
    );
  }
  return sealed;
}

const PRIVATE_ARTIFACT_KEYS = new Set([
  'seed',
  'rawSeed',
  'seasonSeed',
  'rngState',
  'privateSeed',
  'apiKey',
  'api_key',
  'OPENROUTER_API_KEY',
  'OPENCODE_API_KEY',
]);

/** Seeds shorter than this are matched only as a complete JSON string token. */
const SHORT_SEED_SUBSTRING_LENGTH = 4;

/** Deep-copies an artifact while removing keys that must stay operator-private. */
export function stripPrivateArtifactFields(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((entry) => stripPrivateArtifactFields(entry));
  }
  if (typeof value === 'string') {
    return redactProviderText(value);
  }
  if (value === null || typeof value !== 'object') {
    return value;
  }
  const result: UnknownRecord = {};
  for (const [key, entry] of Object.entries(value)) {
    if (PRIVATE_ARTIFACT_KEYS.has(key)) continue;
    result[key] = stripPrivateArtifactFields(entry);
  }
  return result;
}

// @lat: [[cli-and-operations#CLI and operations#Replay and reporting]]
/**
 * Fails closed when a would-be public artifact still contains an operator seed
 * or another private key. The seed set is manifest-derived by value shape and
 * scanned against canonical artifact text, so a seed under an unknown key or
 * inside free text is still caught; private-key name stripping remains the
 * fallback. A publication path with no derived seed set fails closed instead
 * of scanning an empty set. Disclosure permits a commitment, never the seed
 * itself.
 */
export function assertPublicArtifactDisclosesNoSeed(
  value: unknown,
  seeds: readonly string[],
  options: { readonly allowEmptySeedSet?: boolean } = {},
): void {
  const hasSeed =
    Array.isArray(seeds) &&
    seeds.some((seed) => typeof seed === 'string' && seed.length > 0);
  if (!Array.isArray(seeds) || (!options.allowEmptySeedSet && !hasSeed)) {
    throw new TypeError(
      'public artifact seed check requires an explicit non-empty seed set',
    );
  }
  let stripped: string;
  let original: string;
  try {
    stripped = canonicalStringify(stripPrivateArtifactFields(value));
    original = canonicalStringify(value);
  } catch (cause) {
    throw new Error(
      'public artifact cannot be serialized to check that it discloses no seed',
      { cause },
    );
  }
  const leaked = seeds.filter((seed) => {
    if (seed.length === 0) return false;
    const quoted = JSON.stringify(seed);
    // A very short seed (for example "1") collides with ordinary numbers and
    // field names inside canonical JSON, so match it only as a complete JSON
    // string token. Longer seeds keep the substring scan that also catches a
    // seed embedded in free text.
    if (seed.length < SHORT_SEED_SUBSTRING_LENGTH) {
      return stripped.includes(quoted);
    }
    return (
      stripped.includes(seed) ||
      stripped.includes(quoted.slice(1, -1)) ||
      stripped.includes(quoted)
    );
  });
  if (leaked.length > 0) {
    throw new Error(
      `public artifact discloses ${leaked.length} operator seed(s)`,
    );
  }
  if (original !== stripped) {
    throw new Error('public artifact contains private artifact fields');
  }
}

/** A difference between two persisted run records used by bundle comparison. */
export interface RunResultDifference {
  readonly field: string;
  readonly official: unknown;
  readonly candidate: unknown;
}

/**
 * Compares two validated result records without re-running the engine. Used to
 * audit a submission or a counterfactual against its official archive.
 */
export function compareRunResultRecords(
  official: RunResultRecord,
  candidate: RunResultRecord,
): readonly RunResultDifference[] {
  const left = validateRunResultRecord(official);
  const right = validateRunResultRecord(candidate);
  const fields: readonly (keyof RunResultRecord)[] = [
    'schemaVersion',
    'seasonId',
    'runId',
    'provider',
    'modelKey',
    'runNumber',
    'baseSeed',
    'score',
    'conduct',
    'stewardship',
    'usage',
    'provenance',
    'provenanceFingerprint',
    'humanBaseline',
    'excludedFromRanking',
    'failureClass',
  ];
  const differences: RunResultDifference[] = [];
  for (const field of fields) {
    const leftValue = left[field];
    const rightValue = right[field];
    if (leftValue === undefined && rightValue === undefined) continue;
    if (
      canonicalStringify(leftValue ?? null) !==
      canonicalStringify(rightValue ?? null)
    ) {
      differences.push({
        field,
        official: leftValue,
        candidate: rightValue,
      });
    }
  }
  return differences;
}

/** Seals a validated v1 score card with required publication provenance. */
export function createSealedRunResultRecord(
  record: RunResultRecord,
  provenance: unknown,
): SealedRunResultRecord {
  const validatedProvenance = validateResultProvenance(provenance);
  if (
    validatedProvenance.provider !== record.provider ||
    validatedProvenance.modelKey !== record.modelKey
  ) {
    throw new TypeError(
      'Invalid sealed run result: provenance does not belong to this run',
    );
  }
  const sealedCore = {
    schemaVersion: 2 as const,
    sealVersion: 2 as const,
    seasonId: record.seasonId,
    runId: record.runId,
    provider: record.provider,
    modelKey: record.modelKey,
    ...(record.runNumber === undefined ? {} : { runNumber: record.runNumber }),
    ...(record.baseSeed === undefined ? {} : { baseSeed: record.baseSeed }),
    score: record.score,
    ...(record.conduct === undefined ? {} : { conduct: record.conduct }),
    ...(record.stewardship === undefined
      ? {}
      : { stewardship: record.stewardship }),
    ...(record.usage === undefined ? {} : { usage: record.usage }),
    ...(record.excludedFromRanking === undefined
      ? {}
      : { excludedFromRanking: record.excludedFromRanking }),
    ...(record.delegatedReview === undefined
      ? {}
      : { delegatedReview: record.delegatedReview }),
    ...(record.failureClass === undefined
      ? {}
      : { failureClass: record.failureClass }),
    provenance: validatedProvenance,
  };
  const sealed: SealedRunResultRecord = {
    ...sealedCore,
    provenanceFingerprint: sealedResultFingerprint(sealedCore),
  };
  if (!validateSealedRunResultSchema(sealed)) {
    throw new TypeError(
      `Invalid sealed run result: ${formatErrors(validateSealedRunResultSchema.errors)}`,
    );
  }
  validateRunResultRecord(record);
  return sealed;
}

/** Writes a validated run score card once under results/{provider}/{model}/{run}.json. */
export async function writeRunResultRecord(
  dataDir: string,
  value: unknown,
): Promise<string> {
  const record = validateRunResultRecord(value);
  const path = runResultFilePath(dataDir, record);
  await mkdir(dirname(path), { recursive: true });
  const created = await writeFileAtomicExclusive(
    path,
    JSON.stringify(record, null, 2),
  );
  if (!created) {
    const existing = await readRunResultFile(path);
    if (canonicalStringify(existing) !== canonicalStringify(record)) {
      throw new Error(`Conflicting run result already exists: ${path}`);
    }
  }
  return path;
}

/**
 * Fails closed when a score card commits a scoring policy that is not the
 * live `SCORING_POLICY_HASH`. A card's own fingerprint only proves the payload
 * is internally consistent, so a card sealed under an older policy would
 * otherwise enter a board scored under the current one.
 */
export function assertResultRecordScoringPolicy(
  record: Pick<RunResultRecord, 'provenance' | 'runId'>,
): void {
  const scoringHash = record.provenance?.scoringHash;
  if (scoringHash === undefined) return;
  if (scoringHash === SCORING_POLICY_HASH) return;
  throw new TypeError(
    `Invalid run result record: run ${record.runId} provenance scoringHash ${scoringHash} does not match live scoring policy ${SCORING_POLICY_HASH}`,
  );
}

/** Loads and validates saved score cards, optionally limiting them to one season. */
export async function loadRunResultRecords(
  dataDir: string,
  seasonId?: string,
): Promise<RunResultRecord[]> {
  if (seasonId !== undefined && seasonId.length === 0) {
    throw new RangeError('season ID must not be empty');
  }
  const root = resultsDirectoryPath(dataDir);
  let providers: Awaited<ReturnType<typeof readdir>>;
  try {
    providers = await readdir(root, { withFileTypes: true });
  } catch (error) {
    // A fresh data dir has no results yet: an empty board is the honest
    // answer, not a crash before the publication gates evaluate.
    if (
      typeof error === 'object' &&
      error !== null &&
      (error as { readonly code?: unknown }).code === 'ENOENT'
    ) {
      return [];
    }
    throw error;
  }
  const records: RunResultRecord[] = [];
  const invalid: { readonly path: string; readonly cause: unknown }[] = [];
  const runIds = new Map<string, string>();
  for (const provider of providers) {
    if (!provider.isDirectory() || isBenignResultEntry(provider.name)) {
      continue;
    }
    const providerPath = join(root, provider.name);
    const models = await readdir(providerPath, { withFileTypes: true });
    for (const model of models) {
      if (!model.isDirectory()) {
        if (isBenignResultEntry(model.name)) continue;
        invalid.push({
          path: join(providerPath, model.name),
          cause: new Error('unexpected item in result provider folder'),
        });
        continue;
      }
      const modelPath = join(providerPath, model.name);
      const files = await readdir(modelPath, { withFileTypes: true });
      for (const file of files) {
        if (!file.isFile() || !file.name.endsWith('.json')) {
          if (isBenignResultEntry(file.name)) continue;
          invalid.push({
            path: join(modelPath, file.name),
            cause: new Error('unexpected item in result model folder'),
          });
          continue;
        }
        const path = join(modelPath, file.name);
        try {
          const record = await readRunResultFile(path);
          if (resolve(runResultFilePath(dataDir, record)) !== resolve(path)) {
            throw new TypeError('run result identity does not match its path');
          }
          // The card fingerprint proves internal consistency only; a card
          // sealed under a different scoring policy must not enter a board
          // scored under the live one, so the ingest path compares the
          // committed identity with SCORING_POLICY_HASH and fails closed.
          assertResultRecordScoringPolicy(record);
          const prior = runIds.get(record.runId);
          if (prior !== undefined && prior !== path) {
            throw new TypeError(
              `duplicate run result for ${record.runId} at ${prior}`,
            );
          }
          runIds.set(record.runId, path);
          if (seasonId === undefined || record.seasonId === seasonId) {
            records.push(record);
          }
        } catch (cause) {
          invalid.push({ path, cause });
        }
      }
    }
  }
  if (invalid.length > 0) {
    const details = invalid.map(
      (entry) =>
        `${entry.path}: ${
          entry.cause instanceof Error
            ? entry.cause.message
            : String(entry.cause)
        }`,
    );
    throw new AggregateError(
      details,
      `Invalid run result artifacts (${invalid.length}): ${details.join('; ')}`,
    );
  }
  records.sort((left, right) => {
    const leftKey = JSON.stringify([left.provider, left.modelKey, left.runId]);
    const rightKey = JSON.stringify([
      right.provider,
      right.modelKey,
      right.runId,
    ]);
    return leftKey < rightKey ? -1 : leftKey > rightKey ? 1 : 0;
  });
  return records;
}

/** Known harmless files that may sit beside result artifacts. */
function isBenignResultEntry(name: string): boolean {
  return (
    name.startsWith('.') ||
    name === 'README' ||
    name === 'README.md' ||
    name === 'Thumbs.db' ||
    name === 'desktop.ini'
  );
}

/** Aggregates optional per-run inference telemetry for one model row. */
function summarizeRunUsage(
  runs: readonly RunResultRecord[],
): ModelUsageSummary | undefined {
  const measured = runs.filter(
    (run): run is RunResultRecord & { readonly usage: RunUsage } =>
      run.usage !== undefined,
  );
  if (measured.length === 0) return undefined;
  const total = (pick: (usage: RunUsage) => number | undefined): number =>
    measured.reduce((sum, run) => sum + (pick(run.usage) ?? 0), 0);
  return {
    runCount: measured.length,
    promptTokens: total((usage) => usage.promptTokens),
    completionTokens: total((usage) => usage.completionTokens),
    totalTokens: total((usage) => usage.totalTokens),
    ...(total((usage) => usage.costMicros) === 0
      ? {}
      : { costMicros: total((usage) => usage.costMicros) }),
    ...(total((usage) => usage.wallClockMs) === 0
      ? {}
      : { wallClockMs: total((usage) => usage.wallClockMs) }),
  };
}

/** Single median definition shared by the leaderboard and season orchestration.
 *
 * The implementation lives in runner/stats.ts and is re-exported here so
 * existing import sites keep working. season/orchestration.ts
 * medianNavByModel must call this helper, not a local copy.
 */
export { medianTerminalNavCents };

/** Builds a single-season median-NAV leaderboard from ranked runs.
 *
 * Callers exclude unranked attempts before converting (see season
 * buildSeasonLeaderboard); models may contribute different run counts, and
 * each entry reports its own runCount. Rankings compare per-model medians;
 * exact median ties share a rank.
 */
export type LeaderboardBasis = 'terminal' | 'holding' | 'forced';

/** One consistent terminal NAV for ranking; a missing requested basis refuses. */
function rankedTerminalNav(
  record: RunResultRecord,
  basis: LeaderboardBasis,
): number {
  if (basis === 'holding') {
    const holding = record.score.terminalBases?.holding;
    if (holding === undefined) {
      throw new TypeError(
        `Cannot rank ${record.runId} on the holding basis: no holding NAV was recorded`,
      );
    }
    return holding.total;
  }
  if (basis === 'forced') {
    const forced = record.score.terminalBases?.forced;
    if (forced === undefined) {
      throw new TypeError(
        `Cannot rank ${record.runId} on the forced basis: no forced NAV was recorded`,
      );
    }
    return forced.total;
  }
  return record.score.terminal.total;
}

/** Provenance identity that every record on one board must share. */
function resultProvenanceIdentityKey(record: RunResultRecord): string {
  const provenance = record.provenance;
  // The board key covers every published behaviour-affecting flag, not just
  // the three hashes: a different ruleset, cell size, fairness setting or
  // observability level is a different board even when the outcome matches.
  return rankabilityConfigurationKey({
    ...(provenance?.rulesHash === undefined
      ? {}
      : { rulesHash: provenance.rulesHash }),
    ...(provenance?.catalogHash === undefined
      ? {}
      : { catalogHash: provenance.catalogHash }),
    ...(provenance?.scoringHash === undefined
      ? {}
      : { scoringHash: provenance.scoringHash }),
    ...(provenance?.engineBuildHash === undefined
      ? {}
      : { engineBuildHash: provenance.engineBuildHash }),
    ...(provenance?.seasonCommitment === undefined
      ? {}
      : { seasonCommitment: provenance.seasonCommitment }),
    ...(provenance?.rulesetId === undefined
      ? {}
      : { rulesetId: provenance.rulesetId }),
    ...(provenance?.difficulty === undefined
      ? {}
      : { difficulty: provenance.difficulty }),
    ...(provenance?.observability === undefined
      ? {}
      : { observability: provenance.observability }),
    ...(provenance?.perturbation === undefined
      ? {}
      : { perturbation: provenance.perturbation }),
    ...(provenance?.livestockDetail === undefined
      ? {}
      : { livestockDetail: provenance.livestockDetail }),
    ...(provenance?.spatialCellM === undefined
      ? {}
      : { spatialCellM: provenance.spatialCellM }),
    ...(provenance?.spatialZonesEnabled === undefined
      ? {}
      : { spatialZonesEnabled: provenance.spatialZonesEnabled }),
    ...(provenance?.spatialGridEnabled === undefined
      ? {}
      : { spatialGridEnabled: provenance.spatialGridEnabled }),
    ...(provenance?.horizonDays === undefined
      ? {}
      : { horizonDays: provenance.horizonDays }),
    ...(provenance?.stance === undefined ? {} : { stance: provenance.stance }),
    ...(provenance?.inspectionProbability === undefined
      ? {}
      : { inspectionProbability: provenance.inspectionProbability }),
  });
}

export function buildLeaderboard(
  records: readonly unknown[],
  options: {
    readonly allowExcluded?: boolean;
    readonly basis?: LeaderboardBasis;
    readonly publication?: boolean;
    /** Audit-override marker: the board bypassed the publication gate. */
    readonly unverified?: boolean;
  } = {},
): Leaderboard {
  if (records.length === 0) {
    throw new RangeError('Cannot build a leaderboard without run results');
  }
  const validatedRecords = records.map(validateRunResultRecord);
  if (
    options.allowExcluded !== true &&
    validatedRecords.some((record) => !isRankable(record))
  ) {
    throw new TypeError(
      'Cannot rank results that are excluded or carry a failure class',
    );
  }
  const seasonId = validatedRecords[0]?.seasonId;
  if (seasonId === undefined) {
    throw new Error('Validated run results unexpectedly contain no season');
  }

  const models = new Map<string, RunResultRecord[]>();
  const runIdsByModel = new Map<string, Set<string>>();
  let provenanceIdentity: string | undefined;
  for (const record of validatedRecords) {
    if (record.seasonId !== seasonId) {
      throw new TypeError('Leaderboard records must belong to one season');
    }
    const identity = resultProvenanceIdentityKey(record);
    if (provenanceIdentity === undefined) {
      provenanceIdentity = identity;
    } else if (identity !== provenanceIdentity) {
      throw new TypeError(
        'Leaderboard records must share one provenance identity',
      );
    }
    const modelId = JSON.stringify([record.provider, record.modelKey]);
    const modelRuns = models.get(modelId) ?? [];
    const runIds = runIdsByModel.get(modelId) ?? new Set<string>();
    if (runIds.has(record.runId)) {
      throw new TypeError(`Duplicate run result for ${record.runId}`);
    }
    modelRuns.push(record);
    runIds.add(record.runId);
    models.set(modelId, modelRuns);
    runIdsByModel.set(modelId, runIds);
  }

  const groups = [...models.values()];
  if (groups.length === 0) {
    throw new Error('Validated run results unexpectedly contain no models');
  }
  // One sample is one (base seed, replicate): a same-seed harness replacement
  // reuses both and collapses, while every replicate of a committed seed is a
  // distinct independent environment and must count.
  if (
    options.publication === true &&
    groups.some((group) => isSmallRankedSample(countRankedSamples(group)))
  ) {
    throw new RangeError(
      `Cannot publish a leaderboard with fewer than ${MIN_RANKED_ATTEMPTS} ranked attempts per model`,
    );
  }

  const basis = options.basis ?? 'terminal';
  const entries = groups.map((runs) => {
    const sortedRuns = runs
      .slice()
      .sort(
        (left, right) =>
          rankedTerminalNav(left, basis) - rankedTerminalNav(right, basis),
      );
    const medianValue = medianTerminalNavCents(
      sortedRuns.map((run) => rankedTerminalNav(run, basis)),
    );
    // Representative run: closest to the reported median (lower index wins
    // ties), so the median run always matches the median rule — including
    // even counts, where no single run equals the rounded mean.
    let medianRun: (typeof sortedRuns)[number] | undefined;
    for (const candidate of sortedRuns) {
      if (
        medianRun === undefined ||
        Math.abs(rankedTerminalNav(candidate, basis) - medianValue) <
          Math.abs(rankedTerminalNav(medianRun, basis) - medianValue)
      ) {
        medianRun = candidate;
      }
    }
    const minRun = sortedRuns[0];
    const maxRun = sortedRuns[sortedRuns.length - 1];
    if (
      medianRun === undefined ||
      minRun === undefined ||
      maxRun === undefined
    ) {
      throw new Error('Run group unexpectedly contains no results');
    }
    const usage = summarizeRunUsage(runs);
    const bases = new Set(
      runs.map((run) =>
        run.score.outcome === 'completed' ? 'holding' : 'forced',
      ),
    );
    const navBasis =
      bases.size === 1
        ? (bases.values().next().value as 'holding' | 'forced')
        : 'mixed';
    return {
      rank: 0,
      provider: medianRun.provider,
      modelKey: medianRun.modelKey,
      runCount: runs.length,
      rankedSampleCount: countRankedSamples(runs),
      navBasis,
      ...(isSmallRankedSample(countRankedSamples(runs))
        ? { smallSample: true, minimumRankedSamples: MIN_RANKED_ATTEMPTS }
        : {}),
      medianRun,
      medianTerminalNavCents: medianValue,
      minTerminalNavCents: rankedTerminalNav(minRun, basis),
      maxTerminalNavCents: rankedTerminalNav(maxRun, basis),
      runs: runs.map((run) => ({
        runId: run.runId,
        openingNavCents: run.score.opening.total,
        terminalNavCents: rankedTerminalNav(run, basis),
        profitCents: rankedTerminalNav(run, basis) - run.score.opening.total,
        outcome: run.score.outcome,
      })),
      ...(usage === undefined ? {} : { usage }),
    };
  });

  entries.sort(
    (left, right) => right.medianTerminalNavCents - left.medianTerminalNavCents,
  );
  let priorNav: number | undefined;
  let priorRank = 0;
  for (const [index, entry] of entries.entries()) {
    if (entry.medianTerminalNavCents !== priorNav) {
      priorRank = index + 1;
      priorNav = entry.medianTerminalNavCents;
    }
    entry.rank = priorRank;
  }

  return validateLeaderboard({
    schemaVersion: 1,
    seasonId,
    basis,
    entries,
    ...(options.unverified === true ? { unverified: true } : {}),
  });
}

/** Validates leaderboard structure, model summaries, ordering, and exact tie ranks. */
export function validateLeaderboard(value: unknown): Leaderboard {
  if (!validateLeaderboardSchema(value)) {
    throw new TypeError(
      `Invalid leaderboard: ${formatErrors(validateLeaderboardSchema.errors)}`,
    );
  }
  const leaderboard = value;
  if (
    leaderboard.basis !== undefined &&
    !['terminal', 'holding', 'forced'].includes(leaderboard.basis)
  ) {
    throw new TypeError('Invalid leaderboard: unknown NAV basis');
  }
  let priorNav: number | undefined;
  let priorRank = 0;
  const modelIds = new Set<string>();
  for (const [index, entry] of leaderboard.entries.entries()) {
    validateRunResultRecord(entry.medianRun);
    if (entry.medianRun.seasonId !== leaderboard.seasonId) {
      throw new TypeError(
        'Invalid leaderboard: median run belongs to another season',
      );
    }
    if (
      entry.medianRun.provider !== entry.provider ||
      entry.medianRun.modelKey !== entry.modelKey ||
      entry.runCount !== entry.runs.length ||
      !entry.runs.some((run) => run.runId === entry.medianRun.runId)
    ) {
      throw new TypeError('Invalid leaderboard: model summary is inconsistent');
    }
    const modelId = JSON.stringify([entry.provider, entry.modelKey]);
    if (modelIds.has(modelId)) {
      throw new TypeError('Invalid leaderboard: model appears more than once');
    }
    modelIds.add(modelId);
    // Ranked run counts may differ across models: failed attempts are
    // excluded from rankings but kept beside them, and each entry reports
    // its own runCount. Equality of counts is no longer required.
    const runIds = new Set<string>();
    for (const run of entry.runs) {
      if (runIds.has(run.runId)) {
        throw new TypeError('Invalid leaderboard: duplicate run summary');
      }
      runIds.add(run.runId);
    }
    const terminals = entry.runs
      .map((run) => run.terminalNavCents)
      .sort((left, right) => left - right);
    const medianRunSummary = entry.runs.find(
      (run) => run.runId === entry.medianRun.runId,
    );
    if (
      entry.usage !== undefined &&
      (entry.usage.runCount !== entry.runs.length ||
        entry.usage.totalTokens !==
          entry.usage.promptTokens + entry.usage.completionTokens)
    ) {
      throw new TypeError('Invalid leaderboard: usage summary is inconsistent');
    }
    if (medianRunSummary === undefined) {
      throw new TypeError('Invalid leaderboard: run summary is inconsistent');
    }
    for (const run of entry.runs) {
      if (run.profitCents !== run.terminalNavCents - run.openingNavCents) {
        throw new TypeError(
          'Invalid leaderboard: run profit does not reconcile',
        );
      }
    }
    if (
      terminals[0] !== entry.minTerminalNavCents ||
      terminals[terminals.length - 1] !== entry.maxTerminalNavCents ||
      medianTerminalNavCents(terminals) !== entry.medianTerminalNavCents ||
      medianRunSummary.outcome !== entry.medianRun.score.outcome
    ) {
      throw new TypeError('Invalid leaderboard: run summary is inconsistent');
    }
    const expectedBases = new Set(
      entry.runs.map((run) =>
        run.outcome === 'completed' ? 'holding' : 'forced',
      ),
    );
    const expectedNavBasis =
      expectedBases.size === 1
        ? (expectedBases.values().next().value as 'holding' | 'forced')
        : 'mixed';
    if (entry.navBasis !== undefined && entry.navBasis !== expectedNavBasis) {
      throw new TypeError('Invalid leaderboard: NAV basis is inconsistent');
    }
    if (priorNav !== undefined && entry.medianTerminalNavCents > priorNav) {
      throw new TypeError('Invalid leaderboard: entries are not NAV-ranked');
    }
    const expectedRank =
      entry.medianTerminalNavCents === priorNav ? priorRank : index + 1;
    if (entry.rank !== expectedRank) {
      throw new TypeError('Invalid leaderboard: NAV ties must share a rank');
    }
    priorNav = entry.medianTerminalNavCents;
    priorRank = expectedRank;
  }
  return leaderboard;
}

/** Builds and saves a validated leaderboard from persisted score cards for one season. */
export async function exportLeaderboard(
  dataDir: string,
  seasonId: string,
  options: { readonly publication?: boolean } = {},
): Promise<Leaderboard> {
  if (seasonId.length === 0) {
    throw new RangeError('season ID must not be empty');
  }
  const records = (await loadRunResultRecords(dataDir, seasonId)).filter(
    // Human play reuses the same cards but never joins an AI leaderboard.
    (record) => isRankable(record) && record.provenance?.provider !== 'human',
  );
  if (records.length === 0) {
    throw new RangeError('no ranked results for this season');
  }
  // One basis for the exported board (forced, the same mark the season report
  // uses) and the publication gate before anything is written: a board below
  // the minimum sample is refused rather than written and merely annotated.
  const leaderboard = buildLeaderboard(records, {
    basis: 'forced',
    publication: options.publication !== false,
  });
  await writeLeaderboard(dataDir, leaderboard, seasonId);
  return leaderboard;
}

/** Season-scoped leaderboard path; prevents one season overwriting another. */
export function seasonLeaderboardPath(
  dataDir: string,
  seasonId: string,
): string {
  if (seasonId.trim().length === 0) {
    throw new RangeError('season ID must not be empty');
  }
  resultsDirectoryPath(dataDir);
  return join(
    resolve(dataDir, 'seasons', `~${encodeURIComponent(seasonId)}`),
    'leaderboard.json',
  );
}

function isMissingSeasonManifest(error: unknown): boolean {
  if (error === null || typeof error !== 'object') return false;
  if ('code' in error && error.code === 'ENOENT') return true;
  if ('cause' in error) return isMissingSeasonManifest(error.cause);
  return false;
}

/** Public manifest values that must never be mistaken for a private seed. */
const PUBLIC_MANIFEST_VALUE_KEYS = new Set([
  'seasonId',
  'runId',
  'generatedAt',
  'contentHash',
  'stateHash',
  'rootHash',
  'rulesHash',
  'catalogHash',
  'scoringHash',
  'engineBuildHash',
  'promptTemplateHash',
  'archiveDigest',
  'archiveSeal',
  'archiveContentSeal',
  'bundleHash',
  'seasonCommitment',
  'baseSeed',
]);

const UUID_SHAPED =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Collects seed-shaped strings from the manifest regardless of their key name. */
function seedShapedValues(value: unknown, key = ''): string[] {
  if (typeof value === 'string') {
    if (
      !PUBLIC_MANIFEST_VALUE_KEYS.has(key) &&
      (UUID_SHAPED.test(value) || /:replicate:\d+$/.test(value))
    ) {
      return [value];
    }
    return [];
  }
  if (Array.isArray(value))
    return value.flatMap((item) => seedShapedValues(item, key));
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([childKey, child]) =>
    seedShapedValues(child, childKey),
  );
}

/**
 * Effective seeds that must stay private, derived from the season manifest.
 * Values are collected by shape (a random UUID seed can live under any key),
 * not only by the `seed` field name. A base seed is a public commitment, so it
 * is never a secret; a run-1 effective seed equal to its base seed is public
 * for the same reason.
 */
function publicationSecretSeeds(
  manifest: SeasonManifestBundle | undefined,
): readonly string[] {
  const baseSeeds = new Set<string>();
  const effectiveSeeds = new Set<string>();
  const add = (set: Set<string>, seed: unknown): void => {
    if (typeof seed === 'string' && seed.length > 0) set.add(seed);
  };
  for (const attempt of manifest?.attempts ?? []) {
    add(baseSeeds, attempt.baseSeed);
    add(effectiveSeeds, attempt.seed);
  }
  for (const value of seedShapedValues(manifest)) add(effectiveSeeds, value);
  // Fail closed: a manifest that yields no seed value at all cannot prove the
  // artifact is seed-free, so publication refuses instead of scanning nothing.
  if (baseSeeds.size === 0 && effectiveSeeds.size === 0) {
    throw new TypeError(
      'public artifact seed check requires a season manifest to derive seeds',
    );
  }
  return [...effectiveSeeds].filter((seed) => !baseSeeds.has(seed));
}

async function committedPublicationSeeds(
  dataDir: string,
  seasonId: string,
  leaderboard: Leaderboard,
): Promise<readonly string[]> {
  let manifest: SeasonManifestBundle;
  try {
    manifest = await readSeasonManifest(dataDir, seasonId, {
      allowUnsealed: true,
      verifyArchives: false,
    });
  } catch (error) {
    if (!isMissingSeasonManifest(error)) throw error;
    throw new TypeError(
      'public artifact seed check requires a season manifest to derive seeds',
      { cause: error },
    );
  }
  if (leaderboard.seasonId !== manifest.seasonId) {
    throw new TypeError(
      'Leaderboard and season manifest belong to different seasons',
    );
  }
  return publicationSecretSeeds(manifest);
}

/** Writes a schema-validated leaderboard JSON file, replacing the derived prior export. */
export async function writeLeaderboard(
  dataDir: string,
  value: unknown,
  seasonId: string,
): Promise<string> {
  const leaderboard = validateLeaderboard(value);
  const seeds = await committedPublicationSeeds(dataDir, seasonId, leaderboard);
  assertPublicArtifactDisclosesNoSeed(leaderboard, seeds, {
    allowEmptySeedSet: true,
  });
  const root = resultsDirectoryPath(dataDir);
  await mkdir(root, { recursive: true });
  const path = seasonLeaderboardPath(dataDir, seasonId);
  await mkdir(dirname(path), { recursive: true });
  const temporaryPath = join(dirname(path), `.leaderboard-${randomUUID()}.tmp`);
  try {
    await writeFile(temporaryPath, JSON.stringify(leaderboard, null, 2), {
      encoding: 'utf8',
      flag: 'wx',
    });
    await rename(temporaryPath, path);
  } catch (error) {
    try {
      await unlink(temporaryPath);
    } catch (cleanupError) {
      if (!isErrnoException(cleanupError) || cleanupError.code !== 'ENOENT') {
        throw new AggregateError(
          [error, cleanupError],
          `Could not write or clean up leaderboard export: ${path}`,
        );
      }
    }
    throw error;
  }
  return path;
}

export async function commitPublicationSeedsStrict(
  dataDir: string,
  seasonId: string,
  leaderboard: Leaderboard,
): Promise<readonly string[]> {
  const manifest = await readPublicationSeasonManifest(dataDir, seasonId);
  if (leaderboard.seasonId !== manifest.seasonId) {
    throw new TypeError(
      'Leaderboard and season manifest belong to different seasons',
    );
  }
  return publicationSecretSeeds(manifest);
}

export async function writeLeaderboardStrict(
  dataDir: string,
  value: unknown,
  seasonId: string,
): Promise<string> {
  const leaderboard = validateLeaderboard(value);
  const seeds = await commitPublicationSeedsStrict(
    dataDir,
    seasonId,
    leaderboard,
  );
  assertPublicArtifactDisclosesNoSeed(leaderboard, seeds, {
    allowEmptySeedSet: true,
  });
  const root = resultsDirectoryPath(dataDir);
  await mkdir(root, { recursive: true });
  const path = seasonLeaderboardPath(dataDir, seasonId);
  await mkdir(dirname(path), { recursive: true });
  const temporaryPath = join(dirname(path), `.leaderboard-${randomUUID()}.tmp`);
  try {
    await writeFile(temporaryPath, JSON.stringify(leaderboard, null, 2), {
      encoding: 'utf8',
      flag: 'wx',
    });
    await rename(temporaryPath, path);
  } catch (error) {
    try {
      await unlink(temporaryPath);
    } catch (cleanupError) {
      if (!isErrnoException(cleanupError) || cleanupError.code !== 'ENOENT') {
        throw new AggregateError(
          [error, cleanupError],
          `Could not write or clean up leaderboard export: ${path}`,
        );
      }
    }
    throw error;
  }
  return path;
}

/** Rejects invalid navigation breakdown values before downstream processing. */
function validateNavBreakdown(
  breakdown: SetOptional<NavBreakdown, 'coopEquity'>,
  path: string,
): void {
  try {
    assertNavBreakdownReconciles(breakdown as NavBreakdown, path);
  } catch {
    throw new TypeError(
      `Invalid run result record: ${path}.total is inconsistent`,
    );
  }
}

/** Auditable asset and liability export for one saved run. */
export interface RunNavAudit {
  readonly runId: string;
  readonly opening: {
    readonly assetsCents: number;
    readonly liabilitiesCents: number;
    readonly totalCents: number;
    readonly balanced: boolean;
  };
  readonly terminal: {
    readonly assetsCents: number;
    readonly liabilitiesCents: number;
    readonly totalCents: number;
    readonly balanced: boolean;
  };
  readonly profitCents: number;
  readonly outcome: RunResultRecord['score']['outcome'];
}

/** Builds the component-level NAV audit from a validated score card. */
export function buildRunNavAudit(record: RunResultRecord): RunNavAudit {
  const validated = validateRunResultRecord(record);
  return buildRunNavAuditFromScore(validated.runId, validated.score);
}

/** Builds the same audit from a stored score without revalidating a card. */
function buildRunNavAuditFromScore(
  runId: string,
  score: RunResultRecord['score'],
): RunNavAudit {
  const openingBreakdown: NavBreakdown = {
    ...score.opening,
    coopEquity: score.opening.coopEquity ?? 0,
  };
  const terminalBreakdown: NavBreakdown = {
    ...score.terminal,
    coopEquity: score.terminal.coopEquity ?? 0,
  };
  const opening = reconcileNavBreakdown(openingBreakdown);
  const terminal = reconcileNavBreakdown(terminalBreakdown);
  return {
    runId,
    opening: {
      assetsCents: navAssetTotalCents(openingBreakdown),
      liabilitiesCents: navLiabilityTotalCents(openingBreakdown),
      totalCents: score.opening.total,
      balanced: opening.balanced,
    },
    terminal: {
      assetsCents: navAssetTotalCents(terminalBreakdown),
      liabilitiesCents: navLiabilityTotalCents(terminalBreakdown),
      totalCents: score.terminal.total,
      balanced: terminal.balanced,
    },
    profitCents: score.profitCents,
    outcome: score.outcome,
  };
}

/** Formats schema validation issues into a compact diagnostic string. */
function formatErrors(
  errors:
    | readonly {
        readonly instancePath: string;
        readonly message?: string;
      }[]
    | null
    | undefined,
): string {
  return (
    errors
      ?.map(
        (error) =>
          `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
      )
      .join('; ') ?? 'unknown schema error'
  );
}

/** Narrows an unknown error to a Node.js filesystem error with a code. */
function isErrnoException(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error;
}

/** Loads run result file from the current state or persisted store. */
async function readRunResultFile(path: string): Promise<RunResultRecord> {
  const raw = await readFile(path, 'utf8');
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (cause) {
    throw new SyntaxError(`Invalid JSON in run result file: ${path}`, {
      cause,
    });
  }
  try {
    return validateRunResultRecord(parsed);
  } catch (cause) {
    const detail = cause instanceof Error ? `: ${cause.message}` : '';
    throw new TypeError(`Invalid run result file: ${path}${detail}`, { cause });
  }
}

/** One persisted exploit-evidence link carried on the run report. */
export interface ExploitEvidenceLink {
  readonly code: string;
  readonly detail: string;
  readonly yearIndex?: number;
  readonly day?: number;
}

/** Links to immutable evidence artifacts associated with a run. */
export interface RunReportLinks {
  readonly archivePath?: string;
  readonly transcriptPath?: string;
  readonly exploitEvidence?: readonly ExploitEvidenceLink[];
}

/** Minimal operator report regenerated from a persisted score record. */
export interface RunReport {
  readonly runId: string;
  readonly outcome: RunResultRecord['score']['outcome'];
  readonly profitCents: number;
  readonly terminalNavCents: number;
  readonly terminal: RunResultRecord['score']['terminal'];
  readonly links: RunReportLinks;
  /** Non-scoring reconciliation evidence built from the score card. */
  readonly navAudit?: RunNavAudit;
}

/** Builds a minimal report from a validated run result record. */
export function buildRunReport(
  record: RunResultRecord,
  links: RunReportLinks = {},
): RunReport {
  return {
    runId: record.runId,
    outcome: record.score.outcome,
    profitCents: record.score.profitCents,
    terminalNavCents: record.score.terminal.total,
    terminal: record.score.terminal,
    navAudit: buildRunNavAudit(record),
    links: {
      ...(links.archivePath === undefined
        ? {}
        : { archivePath: links.archivePath }),
      ...(links.transcriptPath === undefined
        ? {}
        : { transcriptPath: links.transcriptPath }),
      ...(links.exploitEvidence === undefined
        ? {}
        : { exploitEvidence: [...links.exploitEvidence] }),
    },
  };
}

// @lat: [[cli-commands#CLI commands#Leaderboard and reports]]
/**
 * Regenerates a minimal report from a persisted score record (for example
 * `readRunScore` output) without re-executing the engine or inventing
 * identity: only the stored run id, score, and links enter the report.
 */
export function rebuildReportFromStoredScore(
  runId: string,
  score: {
    readonly profitCents: number;
    readonly outcome: RunResultRecord['score']['outcome'];
    readonly terminal: RunResultRecord['score']['terminal'];
    readonly opening?: RunResultRecord['score']['opening'];
  },
  links: RunReportLinks = {},
): RunReport {
  if (runId.length === 0) {
    throw new TypeError('stored report run id must be non-empty');
  }
  return {
    runId,
    outcome: score.outcome,
    profitCents: score.profitCents,
    terminalNavCents: score.terminal.total,
    terminal: score.terminal,
    ...(score.opening === undefined
      ? {}
      : {
          navAudit: buildRunNavAuditFromScore(runId, {
            opening: score.opening,
            terminal: score.terminal,
            profitCents: score.profitCents,
            profitable: score.profitCents > 0,
            outcome: score.outcome,
          }),
        }),
    links: {
      ...(links.archivePath === undefined
        ? {}
        : { archivePath: links.archivePath }),
      ...(links.transcriptPath === undefined
        ? {}
        : { transcriptPath: links.transcriptPath }),
      ...(links.exploitEvidence === undefined
        ? {}
        : { exploitEvidence: [...links.exploitEvidence] }),
    },
  };
}
