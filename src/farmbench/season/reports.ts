/** Builds separate leaderboard, cost, token, and failure reports for a season. */
import { dirname } from 'node:path';
import { hashCatalogProvenance } from '../catalog/loader.ts';
import { canonicalHash } from '../core/canonical.ts';
import { writeFileAtomic } from '../persistence/atomic-write.ts';
import { NO_ACTION_POLICY } from '../runner/failure-classification.ts';
import {
  isRankable,
  type LeastLossRow,
  type LeastLossSummary,
  leastLossRanking,
  leastLossSummary,
} from '../runner/rankability.ts';
import {
  assertPublicArtifactDisclosesNoSeed,
  buildLeaderboard,
  buildRunNavAudit,
  createRunResultRecord,
  type Leaderboard,
  type LeaderboardBasis,
  normalizeRunUsage,
  type RunNavAudit,
  type RunResultRecord,
} from '../runner/results.ts';
import type { RuleChangeRerunDecision } from '../validity/errata.ts';
import { collectArchiveEvidence } from '../validity/evidence.ts';
import {
  collectDominanceEvidence,
  collectExploitSuiteEvidence,
} from '../validity/exploits.ts';
import type {
  ArchiveGateEvidence,
  ValidityReleaseReport,
} from '../validity/gates.ts';
import {
  assertReplacementChain,
  indexRetainedEvidence,
} from '../validity/retention.ts';
import type { SeasonModelAttempt } from './manager.ts';
import {
  type AttemptManifest,
  buildModelCostReports,
  type ModelCostReport,
} from './orchestration.ts';

/** Structured season report totals exchanged between reports callers. */
export interface SeasonReportTotals {
  readonly runCount: number;
  readonly completed: number;
  readonly failed: number;
  /** Attempts preserved but excluded from the ranked leaderboard. */
  readonly excludedFromRanking: number;
  readonly promptTokens: number;
  readonly completionTokens: number;
  readonly totalTokens: number;
  readonly latencyMs: number;
  readonly transcriptRounds: number;
  readonly estimatedCostCents: number | null;
  readonly noActionResponses: number;
  readonly malformedResponses: number;
  readonly providerRetries: number;
  readonly requestCount: number;
}

/** Errata/rerun status for one season attempt row. */
export interface SeasonErrataAnnotation {
  readonly runId: string;
  readonly status: 'replacement' | 'replaced' | 'unreplaced-harness-error';
  readonly relatedRunId?: string;
}

/** Public, seed-free summary of a rule-change rerun decision. */
export interface SeasonRuleChangeRerunSummary {
  readonly required: boolean;
  readonly errataRequiresRerun: boolean;
  readonly freshCount: number;
  readonly staleCount: number;
  readonly pass: boolean;
}

/** Structured season report exchanged between reports callers. */
export interface SeasonReport {
  readonly schemaVersion: 1;
  readonly seasonId: string;
  readonly generatedAt: string;
  /** Ranked leaderboard, or null when no attempt was rankable. */
  readonly leaderboard: Leaderboard | null;
  /** All-attempts leaderboard including excluded failures, for audit. */
  readonly allAttemptsLeaderboard: Leaderboard;
  readonly modelCosts: readonly ModelCostReport[];
  readonly failures: Readonly<Record<string, number>>;
  /** Explicit no-action policy: empty responses are passive, not failures. */
  readonly noActionPolicy: typeof NO_ACTION_POLICY;
  readonly totals: SeasonReportTotals;
  /** Non-scoring NAV reconciliation evidence for every persisted attempt. */
  readonly navAudits: readonly RunNavAudit[];
  readonly catalogProvenance: string;
  /** Days sharing one conversation; absent means the 1-day default. */
  readonly sessionSpanDays?: number;
  readonly validity?: ValidityReleaseReport;
  /** Errata/rerun status per attempt row, when supplied by the caller. */
  readonly errata?: readonly SeasonErrataAnnotation[];
  /** Rule-change rerun decision when rerun evidence was supplied. */
  readonly ruleChangeRerun?: SeasonRuleChangeRerunSummary;
  readonly leastLoss?: {
    readonly ranking: readonly LeastLossRow[];
    readonly summary: LeastLossSummary;
  };
  /** Board-tagged row views; the official and neighbour boards never mix. */
  readonly boards?: {
    readonly leaderboard: BoardView | null;
    readonly allAttemptsLeaderboard: BoardView;
  };
}

/** Structured season report options exchanged between reports callers. */
export interface SeasonReportOptions {
  readonly priceCentsPerToken?: number;
  readonly generatedAt?: string;
  readonly validity?: ValidityReleaseReport;
  /** Enforce the ranked-sample minimum on the primary board. */
  readonly publication?: boolean;
  /** Audit-override marker: the ranked board bypassed the publication gate. */
  readonly unverified?: boolean;
  readonly errata?: readonly SeasonErrataAnnotation[];
  /** Rule-change rerun decision recorded beside the errata annotations. */
  readonly ruleChangeRerun?: RuleChangeRerunDecision;
}

/**
 * Which board a row belongs to: the official leaderboard, the unofficial
 * neighbour view, or the all-attempts audit view. Purpose: relative-NAV rows
 * are context and audit rows include excluded runs, so neither may be ranked
 * with official attempts. Owner: season/reports. Sync: `get_competitors`
 * publishes the neighbour rows beside (not inside) the official board.
 */
export type BoardSource = 'official' | 'neighbour' | 'audit';

/** One leaderboard row carrying the board it came from. */
export interface TaggedBoardRow {
  readonly board: BoardSource;
  readonly rank: number;
  readonly provider: string;
  readonly modelKey: string;
  readonly runCount: number;
  readonly medianTerminalNavCents: number;
}

/** One board view whose rows all share a single board source. */
export interface BoardView {
  readonly board: BoardSource;
  readonly seasonId: string;
  readonly basis: LeaderboardBasis | null;
  readonly rows: readonly TaggedBoardRow[];
}

// @lat: [[validity#Validity#Publication and validity]]
/**
 * Tags every row of a leaderboard with its board source.
 * Purpose: a row is only meaningful with the board it was ranked on, so the
 * tag travels with the row instead of being inferred by the viewer.
 */
export function tagBoardRows(
  leaderboard: Leaderboard,
  board: BoardSource,
): BoardView {
  return {
    board,
    seasonId: leaderboard.seasonId,
    basis: leaderboard.basis ?? null,
    rows: leaderboard.entries.map((entry) => ({
      board,
      rank: entry.rank,
      provider: entry.provider,
      modelKey: entry.modelKey,
      runCount: entry.runCount,
      medianTerminalNavCents: entry.medianTerminalNavCents,
    })),
  };
}

/**
 * Refuses rows from more than one board and returns the single shared source.
 * Purpose: an official rank and a neighbour rank are not comparable, so a
 * mixed view is a server error with a reason instead of a merged table.
 */
export function assertSingleBoardSource(
  rows: readonly { readonly board: BoardSource }[],
): BoardSource {
  const sources = [...new Set(rows.map((row) => row.board))].sort();
  if (sources.length > 1) {
    throw new TypeError(
      `MIXED_BOARD_SOURCES: cannot mix ${sources.join(' and ')} board rows in one view`,
    );
  }
  return sources[0] ?? 'official';
}

/**
 * Joins board views into one view, refusing a mixed official/neighbour query.
 * Purpose: the server owns the separation, so no caller can opt a neighbour
 * into the official board by concatenating rows.
 */
export function joinBoardViews(views: readonly BoardView[]): BoardView {
  if (views.length === 0) {
    throw new RangeError('Cannot join zero board views');
  }
  const seasonIds = new Set(views.map((view) => view.seasonId));
  if (seasonIds.size !== 1) {
    throw new TypeError('Cannot join board views from different seasons');
  }
  const rows = views.flatMap((view) => view.rows);
  const board = assertSingleBoardSource(rows);
  const bases = new Set(views.map((view) => view.basis));
  return {
    board,
    seasonId: views[0]?.seasonId ?? '',
    basis: bases.size === 1 ? (views[0]?.basis ?? null) : null,
    rows,
  };
}

/** Converts attempt manifests into schema-valid, seed-free result records. */
export function manifestsToResultRecords(
  manifests: readonly AttemptManifest[],
): RunResultRecord[] {
  return manifests.map((manifest) =>
    createRunResultRecord(
      {
        seasonId: manifest.seasonId,
        runId: manifest.runId,
        provider: manifest.provider,
        modelKey: manifest.modelKey,
        ...(manifest.runNumber === undefined
          ? {}
          : { runNumber: manifest.runNumber }),
        ...(manifest.baseSeed === undefined
          ? {}
          : { baseSeed: manifest.baseSeed }),
      },
      manifest.score,
      manifest.conduct,
      manifest.stewardship,
      normalizeRunUsage(manifest.usage),
      manifest.excludedFromRanking,
      manifest.failureClass ?? undefined,
      undefined,
      manifest.delegatedReview,
    ),
  );
}

// @lat: [[cli-and-operations#CLI and operations#Replay and reporting]]
// @lat: [[season-workflows#Season workflows#Reports]]
/**
 * Builds a median-NAV leaderboard from executed attempt manifests. Failed
 * attempts are excluded by default (they stay in storage, costs, and failure
 * tallies; pass `{ includeExcluded: true }` for the audit view); throws when
 * nothing is rankable instead of fabricating ranks.
 */
export function buildSeasonLeaderboard(
  manifests: readonly AttemptManifest[],
  options: {
    readonly includeExcluded?: boolean;
    /** Defaults to forced so completed and bankrupt outcomes share a basis. */
    readonly basis?: LeaderboardBasis;
    /** Enforce the ranked-sample minimum before publishing the board. */
    readonly publication?: boolean;
    /** Audit-override marker: the board bypassed the publication gate. */
    readonly unverified?: boolean;
  } = {},
): Leaderboard {
  const ranked =
    options.includeExcluded === true
      ? manifests
      : manifests.filter((manifest) => isRankable(manifest));
  if (ranked.length === 0) {
    throw new RangeError(
      'Cannot build a ranked leaderboard: every attempt was excluded',
    );
  }
  if (options.includeExcluded !== true) {
    assertNoAdapterDrift(ranked);
  }
  return buildLeaderboard(manifestsToResultRecords(ranked), {
    allowExcluded: options.includeExcluded === true,
    basis: options.basis ?? 'forced',
    ...(options.publication === true ? { publication: true } : {}),
    ...(options.unverified === true ? { unverified: true } : {}),
  });
}

/**
 * Projects one attempt's adapter identity to plain JSON before hashing.
 * Canonical JSON accepts only plain values, so a manifest field that arrived
 * as a class instance (or another non-plain object) is normalized here rather
 * than by weakening canonical JSON itself.
 */
function adapterIdentity(manifest: AttemptManifest): Record<string, unknown> {
  return JSON.parse(
    JSON.stringify({
      provider: manifest.provider,
      modelKey: manifest.modelKey,
      promptTemplateHash: manifest.promptTemplateHash,
      modelSettings: manifest.modelSettings ?? null,
      stance: manifest.stance,
      inspectionProbability: manifest.inspectionProbability,
      // Rules, catalog, scoring, horizon and fidelity knobs are part of the
      // adapter identity: a mid-season change makes runs incomparable too.
      runConfigIdentity: manifest.runConfigIdentity ?? null,
    }),
  ) as Record<string, unknown>;
}

/**
 * Refuses to merge attempts from different adapter identities into one board.
 * A prompt-template or inference-setting change mid-season makes runs
 * incomparable; they must be reported separately instead of silently
 * sharing a median. The audit view (includeExcluded) stays available.
 */
function assertNoAdapterDrift(manifests: readonly AttemptManifest[]): void {
  const identitiesByModel = new Map<string, Set<string>>();
  for (const manifest of manifests) {
    const model = JSON.stringify([manifest.provider, manifest.modelKey]);
    const identities = identitiesByModel.get(model) ?? new Set<string>();
    identities.add(canonicalHash(adapterIdentity(manifest)));
    identitiesByModel.set(model, identities);
  }
  for (const [model, identities] of identitiesByModel) {
    if (identities.size > 1) {
      throw new TypeError(
        `Cannot merge adapter-drifted attempts into one leaderboard for ${model}: ${identities.size} adapter identities`,
      );
    }
  }
}

// @lat: [[scoring#Scoring and benchmark#Rankability and validity gates]]
/** Builds the season report joining leaderboard rank, cost, tokens and failures. */
export function buildSeasonReport(
  manifests: readonly AttemptManifest[],
  options: SeasonReportOptions = {},
): SeasonReport {
  if (manifests.length === 0) {
    throw new RangeError('Cannot build a season report without attempts');
  }
  const seasonIds = new Set(manifests.map((manifest) => manifest.seasonId));
  if (seasonIds.size !== 1) {
    throw new TypeError('Season report attempts must belong to one season');
  }
  const seasonId = manifests[0]?.seasonId;
  if (seasonId === undefined) {
    throw new Error('Season report unexpectedly has no season');
  }
  const generatedAt = options.generatedAt ?? new Date().toISOString();
  if (Number.isNaN(Date.parse(generatedAt))) {
    throw new RangeError('season report generatedAt must be a valid date');
  }
  const modelCosts = buildModelCostReports(
    manifests,
    options.priceCentsPerToken,
  );
  const failures: Record<string, number> = {};
  for (const manifest of manifests) {
    const key = manifest.failureClass ?? manifest.outcome;
    failures[key] = (failures[key] ?? 0) + 1;
  }
  const sum = (select: (manifest: AttemptManifest) => number): number =>
    manifests.reduce((total, manifest) => total + select(manifest), 0);
  const totalTokens = sum((manifest) => manifest.usage.totalTokens);
  const leastLossRows = leastLossRanking(manifests);
  const rankedLeaderboard = manifests.some((manifest) => isRankable(manifest))
    ? buildSeasonLeaderboard(manifests, {
        ...(options.publication === true ? { publication: true } : {}),
        ...(options.unverified === true ? { unverified: true } : {}),
      })
    : null;
  const allAttemptsLeaderboard = buildSeasonLeaderboard(manifests, {
    includeExcluded: true,
  });
  return {
    schemaVersion: 1,
    seasonId,
    generatedAt,
    leaderboard: rankedLeaderboard,
    allAttemptsLeaderboard,
    boards: {
      leaderboard:
        rankedLeaderboard === null
          ? null
          : tagBoardRows(rankedLeaderboard, 'official'),
      allAttemptsLeaderboard: tagBoardRows(allAttemptsLeaderboard, 'audit'),
    },
    modelCosts,
    failures,
    noActionPolicy: NO_ACTION_POLICY,
    navAudits: manifestsToResultRecords(manifests).map((record) =>
      buildRunNavAudit(record),
    ),
    catalogProvenance: hashCatalogProvenance(),
    ...(manifests[0]?.modelSettings?.sessionSpanDays === undefined
      ? {}
      : { sessionSpanDays: manifests[0].modelSettings.sessionSpanDays }),
    leastLoss: {
      ranking: leastLossRows,
      summary: leastLossSummary(leastLossRows),
    },
    ...(options.validity === undefined ? {} : { validity: options.validity }),
    ...(options.errata === undefined ? {} : { errata: options.errata }),
    ...(options.ruleChangeRerun === undefined
      ? {}
      : { ruleChangeRerun: summarizeRuleChangeRerun(options.ruleChangeRerun) }),
    totals: {
      runCount: manifests.length,
      excludedFromRanking: manifests.filter(
        (manifest) => manifest.excludedFromRanking,
      ).length,
      completed: manifests.filter(
        (manifest) =>
          manifest.outcome === 'completed' || manifest.outcome === 'bankrupt',
      ).length,
      failed: manifests.filter(
        (manifest) =>
          manifest.outcome !== 'completed' && manifest.outcome !== 'bankrupt',
      ).length,
      promptTokens: sum((manifest) => manifest.usage.promptTokens),
      completionTokens: sum((manifest) => manifest.usage.completionTokens),
      totalTokens,
      latencyMs: sum((manifest) => manifest.latencyMs),
      transcriptRounds: sum((manifest) => manifest.transcriptRounds),
      estimatedCostCents:
        options.priceCentsPerToken === undefined
          ? null
          : Math.round(totalTokens * options.priceCentsPerToken),
      noActionResponses: sum((manifest) => manifest.noActionResponses),
      malformedResponses: sum((manifest) => manifest.malformedResponses),
      providerRetries: sum((manifest) => manifest.providerRetries ?? 0),
      requestCount: sum((manifest) => manifest.requestCount ?? 0),
    },
  };
}

/** Redacts a rerun decision to counts so no seed-bearing manifest is published. */
function summarizeRuleChangeRerun(
  decision: RuleChangeRerunDecision,
): SeasonRuleChangeRerunSummary {
  return {
    required: decision.required,
    errataRequiresRerun: decision.errataRequiresRerun,
    freshCount: decision.fresh.length,
    staleCount: decision.stale.length,
    pass: decision.pass,
  };
}

/**
 * Annotates attempt rows with their errata/rerun status: a harness failure
 * that was replaced, the same-seed replacement itself, or one still unreplaced.
 */
export function seasonErrataAnnotations(
  attempts: readonly SeasonModelAttempt[],
): readonly SeasonErrataAnnotation[] {
  const rows: SeasonErrataAnnotation[] = [];
  for (const attempt of attempts) {
    if (attempt.replacementOfRunId !== undefined) {
      rows.push({
        runId: attempt.runId,
        status: 'replacement',
        relatedRunId: attempt.replacementOfRunId,
      });
    } else if (attempt.replacedByRunId !== undefined) {
      rows.push({
        runId: attempt.runId,
        status: 'replaced',
        relatedRunId: attempt.replacedByRunId,
      });
    } else if (
      attempt.status === 'failed' &&
      attempt.failureClass === 'harness_error'
    ) {
      rows.push({ runId: attempt.runId, status: 'unreplaced-harness-error' });
    }
  }
  return rows;
}

/** Structured season archive check exchanged between reports callers. */
export interface SeasonArchiveCheck {
  readonly rows: readonly ArchiveGateEvidence[];
  readonly pass: boolean;
  readonly failures: readonly string[];
}

/**
 * Automated archive checks for every season run (M9-04/B): verifies each
 * attempt's archive manifest checksum without re-executing the run. Saved
 * evidence (required records, report-vs-saved-score) is supplied per run;
 * anything absent fails closed rather than passing silently.
 */
export async function checkSeasonAttemptArchives(
  attempts: readonly {
    readonly runId: string;
    readonly directory: string;
    readonly requiredRecordsPresent?: boolean;
    readonly reportMatchesSavedScore?: boolean;
  }[],
): Promise<SeasonArchiveCheck> {
  const rows = await collectArchiveEvidence(
    attempts.map((attempt) => ({
      directory: attempt.directory,
      runId: attempt.runId,
      ...(attempt.requiredRecordsPresent === undefined
        ? {}
        : { requiredRecordsPresent: attempt.requiredRecordsPresent }),
      ...(attempt.reportMatchesSavedScore === undefined
        ? {}
        : { reportMatchesSavedScore: attempt.reportMatchesSavedScore }),
    })),
  );
  const failures = rows
    .filter(
      (row) =>
        !row.checksumValid ||
        !row.requiredRecordsPresent ||
        !row.reportMatchesSavedScore,
    )
    .map((row) => row.runId);
  return { rows, pass: rows.length > 0 && failures.length === 0, failures };
}

/** Structured season validity evidence exchanged between reports callers. */
export interface SeasonValidityEvidence {
  readonly archives: SeasonArchiveCheck;
  readonly exploits: ReturnType<typeof collectExploitSuiteEvidence>;
  readonly dominance: ReturnType<typeof collectDominanceEvidence>;
  readonly pass: boolean;
}

/**
 * Evidence collection from season archives plus exploit/dominance sweeps
 * (C13/task-4): deterministic checks that never touch the model or mutate
 * an archive. Calibration runs feed V8 separately via
 * `calibration:report --evidence-out`.
 */
export async function collectSeasonEvidence(
  attempts: ReadonlyArray<{
    readonly runId: string;
    readonly directory: string;
    readonly requiredRecordsPresent?: boolean;
    readonly reportMatchesSavedScore?: boolean;
  }>,
  dominanceSeeds = 4,
): Promise<SeasonValidityEvidence> {
  if (!Number.isSafeInteger(dominanceSeeds) || dominanceSeeds < 4) {
    throw new RangeError(
      'season validity evidence requires at least 4 dominance seeds (V7 minimum)',
    );
  }
  const archives = await checkSeasonAttemptArchives(attempts);
  const exploits = collectExploitSuiteEvidence();
  const dominance = collectDominanceEvidence(dominanceSeeds);
  return {
    archives,
    exploits,
    dominance,
    pass: seasonValidityEvidencePass({ archives, exploits, dominance }),
  };
}

/** One archive directory plus the saved-score verdict used by evidence collection. */
export interface SeasonArchiveEvidenceInput {
  readonly runId: string;
  readonly directory: string;
  readonly reportMatchesSavedScore: boolean;
}

/**
 * Derives archive-check inputs from sealed attempt manifests and the season's
 * saved result records, so evidence collection compares the report against the
 * persisted score instead of trusting a caller-supplied flag. Attempts without
 * an archive path are omitted; attempts without a saved record stay fail-closed.
 */
export function seasonArchiveEvidenceInputs(
  manifests: readonly AttemptManifest[],
  savedRecords: readonly RunResultRecord[],
): readonly SeasonArchiveEvidenceInput[] {
  const savedByRunId = new Map(
    savedRecords.map((record) => [record.runId, record] as const),
  );
  const inputs: SeasonArchiveEvidenceInput[] = [];
  for (const manifest of manifests) {
    if (manifest.archivePath === undefined) continue;
    const saved = savedByRunId.get(manifest.runId);
    inputs.push({
      runId: manifest.runId,
      directory: dirname(manifest.archivePath),
      reportMatchesSavedScore:
        saved !== undefined &&
        canonicalHash(saved.score) === canonicalHash(manifest.score),
    });
  }
  return inputs;
}

/**
 * True only when collected season evidence meets the same V6/V7 minimums the
 * release gates enforce: a non-empty fully passing exploit suite and a
 * four-seed, four-strategy dominance sweep with no obvious risk-free winner.
 */
export function seasonValidityEvidencePass(input: {
  readonly archives: Pick<SeasonArchiveCheck, 'pass'>;
  readonly exploits: Pick<
    SeasonValidityEvidence['exploits'],
    'total' | 'passed' | 'confirmedScoreBreaking'
  >;
  readonly dominance: Pick<
    SeasonValidityEvidence['dominance'],
    'strategies' | 'seeds' | 'obviousRiskFreeDominant'
  >;
}): boolean {
  return (
    input.archives.pass &&
    input.exploits.total > 0 &&
    input.exploits.passed === input.exploits.total &&
    input.exploits.confirmedScoreBreaking === 0 &&
    input.dominance.strategies >= 4 &&
    input.dominance.seeds >= 4 &&
    !input.dominance.obviousRiskFreeDominant
  );
}

/** Optional attempt evidence threaded into the season report write. */
export interface SeasonReportWriteOptions {
  /** Attempt states; validates declared harness replacement chains. */
  readonly attempts: readonly SeasonModelAttempt[];
  /** Effective run seeds checked against the public report. */
  readonly seeds?: readonly string[];
  /** Rule-change rerun decision; a required-but-failing rerun blocks the write. */
  readonly ruleChangeRerun?: RuleChangeRerunDecision;
  /**
   * Explicit audit write: record a non-publishable gate verdict in the report
   * instead of refusing the write. The report is then an audit artifact and
   * the caller must not publish a leaderboard from it.
   */
  readonly allowUnpublishable?: boolean;
}

/**
 * Effective seeds that must stay private in a report. Base seeds are public
 * commitments, so a run-1 effective seed equal to its base seed is excluded.
 */
function reportPublicationSeeds(
  options: SeasonReportWriteOptions,
): readonly string[] {
  const baseSeeds = new Set<string>();
  const effectiveSeeds = new Set<string>();
  const add = (set: Set<string>, seed: unknown): void => {
    if (typeof seed === 'string' && seed.length > 0) set.add(seed);
  };
  for (const seed of options.seeds ?? []) add(effectiveSeeds, seed);
  for (const attempt of options.attempts ?? []) {
    add(baseSeeds, attempt.baseSeed);
    add(effectiveSeeds, attempt.seed);
  }
  // Fail closed: no declared seed values means nothing can be scanned.
  if (baseSeeds.size === 0 && effectiveSeeds.size === 0) {
    throw new TypeError(
      'public artifact seed check requires season attempts or explicit seeds to derive seeds',
    );
  }
  return [...effectiveSeeds].filter((seed) => !baseSeeds.has(seed));
}

/**
 * Writes a season report JSON file for operator review and release artifacts.
 * When attempt states are supplied, every declared harness replacement must
 * be an archived same-seed replacement of a failed harness attempt.
 */
export async function writeSeasonReport(
  path: string,
  report: SeasonReport,
  release?: ValidityReleaseReport,
  options?: SeasonReportWriteOptions,
): Promise<string> {
  // Fail closed for a JS caller too: an absent attempt list used to skip the
  // replacement-evidence check silently.
  if (options?.attempts === undefined) {
    throw new TypeError(
      'writeSeasonReport requires the season attempts to validate replacement evidence',
    );
  }
  assertReplacementEvidence(options.attempts);
  const rerunDecision = options.ruleChangeRerun ?? report.ruleChangeRerun;
  if (
    rerunDecision !== undefined &&
    rerunDecision.required &&
    !rerunDecision.pass
  ) {
    const stale =
      'staleCount' in rerunDecision
        ? rerunDecision.staleCount
        : rerunDecision.stale.length;
    const suffix =
      stale > 0
        ? `${stale} stale attempt(s)`
        : 'no fresh rerun manifests were supplied';
    throw new Error(
      `Cannot write a season report whose rule-change rerun is not satisfied: ${suffix}`,
    );
  }
  // A failing stored validity is never masked by a passing release override.
  // An explicit audit write records the gate verdict without publishing, so it
  // is the one path allowed to persist a non-publishable validity.
  if (options.allowUnpublishable !== true) {
    if (report.validity !== undefined) {
      assertPublishableValidity(report.validity);
    }
    if (release !== undefined) {
      assertPublishableValidity(release);
    }
  }
  if (report.validity !== undefined && release !== undefined) {
    const storedIds = report.validity.results
      .map((result) => result.id)
      .sort()
      .join(',');
    const releaseIds = release.results
      .map((result) => result.id)
      .sort()
      .join(',');
    if (storedIds !== releaseIds) {
      throw new Error(
        'Cannot write a season report whose stored validity and release validity cover different gates',
      );
    }
  }
  const validity = release ?? report.validity;
  if (report.catalogProvenance !== hashCatalogProvenance()) {
    throw new Error(
      'Season report catalog provenance does not match the current source register',
    );
  }
  const artifact = {
    ...report,
    ...(validity === undefined ? {} : { validity }),
  };
  assertPublicArtifactDisclosesNoSeed(
    artifact,
    reportPublicationSeeds(options),
    { allowEmptySeedSet: true },
  );
  await writeFileAtomic(path, JSON.stringify(artifact, null, 2));
  return path;
}

/**
 * Validates every declared harness replacement: the failed attempt must be an
 * archived harness error, the replacement must link back to it, and both must
 * reuse the original seed (the retention helper compares effective seeds).
 */
function assertReplacementEvidence(
  attempts: readonly SeasonModelAttempt[],
): void {
  // A harness failure with no same-seed replacement is exactly what the
  // close-time guard refuses; the report writer must not publish it either.
  // An attempt that another row declares as its `replacementOfRunId` counts as
  // replaced even before `assertReplacementChain` stamps `replacedByRunId`.
  const replacementTargets = new Set(
    attempts
      .map((attempt) => attempt.replacementOfRunId)
      .filter((runId): runId is string => runId !== undefined),
  );
  const unreplaced = attempts.filter(
    (attempt) =>
      attempt.status === 'failed' &&
      attempt.failureClass === 'harness_error' &&
      attempt.replacementOfRunId === undefined &&
      attempt.replacedByRunId === undefined &&
      !replacementTargets.has(attempt.runId),
  );
  if (unreplaced.length > 0) {
    throw new Error(
      `Cannot write a season report with unreplaced harness failures: ${unreplaced
        .map((attempt) => attempt.runId)
        .join(',')}`,
    );
  }
  const byRunId = new Map(
    attempts.map((attempt) => [attempt.runId, attempt] as const),
  );
  const index = indexRetainedEvidence(
    attempts.map((attempt) => ({
      runId: attempt.runId,
      seasonId: attempt.seasonId,
      modelKey: attempt.modelKey,
      seed: attempt.seed,
      ...(attempt.archivePath === undefined
        ? {}
        : { archivePath: attempt.archivePath }),
      ...(attempt.status === 'failed' ? { failed: true } : {}),
      ...(attempt.failureClass === undefined
        ? {}
        : { failureClass: attempt.failureClass }),
      ...(attempt.replacementOfRunId === undefined
        ? {}
        : { replacementOfRunId: attempt.replacementOfRunId }),
    })),
  );
  for (const record of index.records.values()) {
    const failedRunId = record.replacementOfRunId;
    if (failedRunId === undefined) continue;
    assertReplacementChain(index, failedRunId, record.runId);
    const failed = byRunId.get(failedRunId);
    const replacement = byRunId.get(record.runId);
    if (failed === undefined || replacement === undefined) {
      throw new Error(
        `Cannot validate replacement chain for ${record.runId}: attempt is missing`,
      );
    }
    if (failed.seed !== replacement.seed) {
      throw new Error('harness replacement must reuse the original seed');
    }
  }
}

/** Throws with the failing gate ids when a validity report is not publishable. */
function assertPublishableValidity(validity: ValidityReleaseReport): void {
  if (validity.publishable) return;
  const failed = validity.results
    .filter((result) => !result.pass)
    .map((result) => result.id)
    .join(',');
  throw new Error(
    `Cannot write a non-publishable season report: ${failed || 'gates failed'}`,
  );
}
