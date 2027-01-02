import { type Static, type TSchema, Type } from '@sinclair/typebox';
import type { UnknownRecord } from 'type-fest';
import {
  JOB_DAYS_MAX,
  JOB_RUNS_MAX,
  JOB_SEASON_MODELS_MAX,
  JOB_SEASON_SEEDS_MAX,
  JOB_YEARS_MAX,
  SESSION_SPAN_DAYS,
} from '../../../farmbench/providers/job-limits.ts';
import { PROVIDER_IDS, type ProviderId } from './benchmark.ts';

export type { ProviderId };

// @lat: [[public-api#Public API and runtime#Versioning]]
export const SCHEMA_VERSION = 1 as const;

export const API_ERROR_CODES = [
  'BAD_REQUEST',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'RUN_BUSY',
  'RUN_INVALID',
  'STORE_SCHEMA',
  'JOB_LIMIT',
  'SESSION_LIMIT',
  'TURN_INVALID',
  'TURN_CONFLICT',
  'PAYLOAD_TOO_LARGE',
  'UNSUPPORTED_MEDIA_TYPE',
  'INTERNAL',
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export interface ApiSuccessEnvelope<T> {
  readonly kind: 'api_ok';
  readonly schemaVersion: typeof SCHEMA_VERSION;
  readonly requestId: string;
  readonly data: T;
}

export interface ApiErrorEnvelope {
  readonly kind: 'api_error';
  readonly schemaVersion: typeof SCHEMA_VERSION;
  readonly requestId: string;
  readonly code: ApiErrorCode;
  readonly message: string;
  readonly details?: UnknownRecord;
}

export type ApiResponse<T> = ApiSuccessEnvelope<T> | ApiErrorEnvelope;

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
export type SeedMode = 'random' | 'fixed';
// @lat: [[simulation#Simulation core#Phase clock]]
export type Phase = 'morning' | 'afternoon' | 'evening' | 'night';
// @lat: [[scoring#Scoring and benchmark#NAV and outcomes]]
export type FarmOutcome =
  | 'completed'
  | 'bankrupt'
  | 'agent_failure'
  | 'provider_failure'
  | 'interrupted';
export type AutonomyMode = 'manual' | 'advisor' | 'copilot';
export type AutonomyLabel =
  | 'ai'
  | 'ai-assisted'
  | 'human'
  | 'human-advisor'
  | 'hybrid';
export type ObservabilityLevel = 'full' | 'noisy' | 'delayed' | 'missing';
export type PerturbationProfileId =
  | 'baseline'
  | 'reworded'
  | 'renamed'
  | 'reordered'
  | 'units';

export interface HealthView {
  readonly status: 'ok';
  readonly uptimeMs: number;
  readonly version: string;
  readonly protocolVersion: number;
  readonly jobs: { readonly running: number; readonly queued: number };
  readonly sessions: number;
  readonly sseClients: number;
  readonly memory: {
    readonly rssBytes: number;
    readonly heapUsedBytes: number;
  };
}

/** Operator authentication state; never carries a token or session id. */
export interface AuthSessionView {
  readonly authenticated: boolean;
  readonly tokenRequired: boolean;
  readonly idleTimeoutSeconds?: number;
}

/** Browser-safe credential state for one provider; never carries the key. */
export interface ProviderKeyView {
  readonly configured: boolean;
  readonly masked: string | null;
  readonly source: 'environment' | 'dashboard' | null;
}

/** Credential state for every provider managed from the dashboard. */
export interface ProviderKeysView {
  readonly openrouter: ProviderKeyView;
  readonly opencode: ProviderKeyView;
}

/** Editable server connection settings and where each value came from. */
export interface ServerSettingsView {
  readonly ollamaBaseUrl: string;
  readonly ollamaBaseUrlSource: 'environment' | 'dashboard' | 'default';
  readonly ollamaContextTokens: number | null;
  readonly ollamaContextTokensSource: 'environment' | 'dashboard' | 'default';
}

export interface ConfigView {
  readonly dataDir: string;
  readonly seedMode: SeedMode;
  readonly logLevel: LogLevel;
  readonly providerKeys: ProviderKeysView;
  readonly ollamaBaseUrl: string;
  readonly ollamaBaseUrlSource?: ServerSettingsView['ollamaBaseUrlSource'];
  readonly ollamaContextTokens?: number | null;
  readonly ollamaContextTokensSource?: ServerSettingsView['ollamaContextTokensSource'];
  readonly opencodeBaseUrl: string;
  readonly maxParallelRuns: number;
  readonly observability: ObservabilityLevel | null;
  readonly perturbation: PerturbationProfileId | null;
  readonly stance: string | null;
  readonly validateAlways: boolean;
  readonly version: string;
}

/** One model advertised by a provider, with its capability metadata. */
export interface ProviderModelView {
  readonly id: string;
  readonly contextTokens: number;
  readonly supportsTools: boolean;
}

/** Provider catalog for the AI cockpit model picker. */
export interface ProviderModelsView {
  readonly provider: string;
  readonly preflight: { readonly ok: boolean; readonly message: string };
  readonly models: readonly ProviderModelView[];
  readonly fetchedAt: string;
  /** True when served from the server's short-lived catalog cache. */
  readonly cached: boolean;
  /** Redacted discovery failure; the model list is empty when present. */
  readonly error?: string;
}

export interface CatalogToolView {
  readonly name: string;
  readonly domain: string;
  readonly action: string;
  readonly phase: string;
  readonly description: string;
  readonly readOnly: boolean;
  readonly acceptsDryRun: boolean;
}

export interface CatalogDomainView {
  readonly domain: string;
  readonly tools: number;
}

export interface CatalogView {
  readonly counts: {
    readonly tools: number;
    readonly domains: number;
    readonly crops: number;
    readonly animals: number;
    readonly products: number;
    readonly machines: number;
    readonly parcels: number;
  };
  readonly contentHash: string;
  readonly domains: readonly CatalogDomainView[];
  readonly tools: readonly CatalogToolView[];
}

export interface RunListItem {
  readonly runRef: string;
  readonly provider: string;
  readonly modelKey: string;
  readonly runId: string;
  readonly seasonId?: string;
  readonly outcome?: FarmOutcome;
  readonly failureClass?: string;
  readonly navCents?: number;
  readonly navBasis?: 'holding' | 'forced';
  readonly profitable?: boolean;
  readonly createdAt?: string;
  readonly status?: 'running' | 'completed' | 'failed';
  readonly hasResultCard: boolean;
  readonly hasManifest: boolean;
  readonly hasArchive: boolean;
  /** Run mode (ruleset) read from the run manifest, when one exists. */
  readonly mode?: string;
  /** Who drove the run: an AI provider or a human operator. */
  readonly autonomy?: 'ai' | 'human';
  /** Base seed the run was created with, when run metadata publishes it. */
  readonly seed?: string;
  /** True when the run result is eligible for the leaderboard. */
  readonly boardEligible?: boolean;
}

export type NavBreakdownView = Record<string, number>;

export interface FarmScoreView {
  readonly outcome: FarmOutcome;
  readonly profitable: boolean;
  readonly profitCents: number;
  readonly opening: NavBreakdownView;
  readonly terminal: NavBreakdownView;
}

export interface RunManifestView {
  readonly runId: string;
  readonly stateHash: string;
  readonly catalogHash: string;
  readonly createdAt: string;
  readonly rulesetId?: string;
  readonly difficulty?: string;
  readonly observabilityLevel?: string;
  readonly perturbationProfile?: string;
  /**
   * Every interface perturbation the runner can apply, so a picker can show
   * each profile's description and area unit instead of a bare id.
   */
  readonly perturbationProfiles?: readonly PerturbationProfileView[];
}

/** One named interface perturbation as the run manifest publishes it. */
export interface PerturbationProfileView {
  readonly id: string;
  readonly description: string;
  readonly areaUnit: 'acres' | 'hectares';
}

export interface RunsPage {
  readonly items: readonly RunListItem[];
  readonly total: number;
}

// @lat: [[web-client#Web client#Islands and pages#Run detail screen]]
export interface RunDetail {
  readonly item: RunListItem;
  readonly manifest?: RunManifestView;
  readonly score?: FarmScoreView;
  readonly gridStatus?: {
    readonly fields: number;
    readonly records: number;
  };
  readonly snapshotCount: number;
  readonly latest?: {
    readonly tick: number;
    readonly day: number;
    readonly phase: string;
    readonly stateHash: string;
  };
}

export interface ReplayFrameView {
  readonly index: number;
  readonly tick: number;
  readonly day: number;
  readonly phase: string;
  readonly stateHash?: string;
  /** Present when the stored snapshot has no state hash to publish. */
  readonly hashUnavailableReason?: string;
}

export interface ReplayPage {
  readonly frames: readonly ReplayFrameView[];
  readonly total: number;
  readonly hasMore: boolean;
}

export interface ReplayStateView {
  readonly tick: number;
  readonly day: number;
  readonly phase: string;
  readonly stateHash: string;
  readonly cashCents: number;
  readonly debtCents: number;
  readonly navCents: number;
  readonly observation: unknown;
  readonly ledger: readonly unknown[];
  readonly events: readonly unknown[];
}

export interface FrameDiffSection {
  readonly section: string;
  readonly changed: boolean;
  readonly summary: string;
}

export interface FrameDiffView {
  readonly fromTick: number;
  readonly toTick: number;
  readonly fromHash: string;
  readonly toHash: string;
  readonly sections: readonly FrameDiffSection[];
}

export interface TimelineEntryView {
  readonly seq: number;
  readonly kind: 'day_log' | 'event';
  readonly tick: number;
  readonly day?: number;
  readonly phase?: string;
  readonly summary: string;
}

export interface TimelineView {
  readonly entries: readonly TimelineEntryView[];
  readonly diagnostics: readonly string[];
}

export interface ValidityGateRowView {
  readonly id: string;
  readonly label: string;
  readonly state:
    | 'pass'
    | 'fail'
    | 'missing-verifier'
    | 'self-attested'
    | 'not-reported'
    | 'not-evaluated';
  readonly detail?: string;
  /** What independently checked the row: run store, archive, season policy… */
  readonly verifierClass?: string;
  /** The evidence the verifier read, in its own words. */
  readonly evidence?: string;
  /** Artifact the evidence came from, e.g. manifest.json or archive.json. */
  readonly artifactRef?: string;
}

/** One row of the V9 tool-boundary summary. */
export interface ValiditySecurityRowView {
  readonly id: string;
  readonly label: string;
  readonly state:
    | 'pass'
    | 'fail'
    | 'not-evaluated'
    | 'not-scanned'
    | 'unavailable';
  readonly detail: string;
  /** Where the row's value came from: a measurement, scan, check or default. */
  readonly source: string;
}

/**
 * V9 tool-boundary summary beside the run-artifact rows. It reports only what
 * was measured or stored: a scan that did not run is `not-scanned`, never
 * clean, and a secret hit carries a count - never the matched value.
 */
export interface ValiditySecurityView {
  readonly rows: readonly ValiditySecurityRowView[];
  readonly declaredTools: number | null;
  readonly exposedTools: number | null;
  readonly undeclaredTools: readonly string[];
  readonly missingTools: readonly string[];
  readonly secretScan: 'clean' | 'hit' | 'not-scanned';
  readonly secretHitCount: number;
  readonly verdict: 'pass' | 'fail' | 'not-evaluated';
  readonly note: string;
}

/** One supplied-versus-recomputed baseline field: NAV or finalHash. */
export interface BaselineFieldView {
  readonly field: 'nav' | 'finalHash';
  readonly unit: 'cents' | 'hash';
  /** The committed claim; never authority. */
  readonly suppliedNavCents?: number;
  readonly suppliedHash?: string;
  /** Present only when a rerun artifact exists; absent means not recomputed. */
  readonly recomputedNavCents?: number;
  readonly recomputedHash?: string;
  readonly deltaCents?: number;
  readonly state: 'match' | 'mismatch' | 'not-recomputed';
  readonly detail: string;
}

/** One baseline row: committed seed digest plus its supplied claim state. */
export interface BaselineRowView {
  readonly id: string;
  readonly driverId: string;
  /** One-way digest of the committed seed; the seed itself is never sent. */
  readonly seedDigest: string;
  readonly suppliedOutcome?: string;
  readonly recomputedOutcome?: string;
  readonly state: 'verified' | 'mismatch' | 'not-recomputed';
  readonly fields: readonly BaselineFieldView[];
}

/**
 * State of the baseline rerun artifact. The strict recompute is a CLI
 * operation whose output is not persisted with a run, so the state is
 * `not-reported` - never a match.
 */
export interface BaselineRerunView {
  readonly state: 'not-reported';
  readonly command: string;
  readonly reason: string;
}

/**
 * Committed baseline evidence with its trust level made explicit. The gate is
 * `fail-closed` only when the strict rerun decided it; a gate that accepted
 * supplied values is `advisory` and is never rendered as passing.
 */
export interface BaselineEvidenceView {
  readonly gate: 'fail-closed' | 'advisory';
  readonly gateLabel: string;
  readonly state: 'verified' | 'mismatch' | 'not-recomputed';
  readonly seedDigestScheme: string;
  /** Recomputed seed-digest verdict; `verified` when every digest matches. */
  readonly digestCheck: 'verified' | 'mismatch';
  /** Canonical content digest of the committed baseline input. */
  readonly artifactDigest: string;
  readonly artifactPath: string;
  readonly rows: readonly BaselineRowView[];
  readonly rerun: BaselineRerunView;
  readonly note: string;
}

/** One evidence section: present and passing are separate facts. */
export interface ValiditySectionRowView {
  readonly gateId: string;
  readonly name: string;
  readonly required: boolean;
  readonly present: boolean;
  readonly passing: boolean;
  /** Where the section came from: a stored release report, or nothing. */
  readonly source: 'release report' | 'not stored';
  readonly state: 'pass' | 'fail' | 'missing' | 'not-evaluated';
}

/**
 * Section checklist and missing-id report projected from the release report
 * attached to the run, plus how the release workflow consumes completeness.
 */
export interface ValidityCompletenessView {
  readonly rows: readonly ValiditySectionRowView[];
  readonly requiredIds: readonly string[];
  readonly presentCount: number;
  readonly passingCount: number;
  readonly missingIds: readonly string[];
  readonly failingIds: readonly string[];
  readonly complete: boolean;
  readonly wiring: {
    readonly releaseConsults: boolean;
    readonly step: string;
    readonly detail: string;
  };
  readonly note: string;
}

export interface ValiditySummaryView {
  readonly rows: readonly ValidityGateRowView[];
  readonly releaseReady: boolean;
  readonly note?: string;
  readonly security?: ValiditySecurityView;
  readonly baselines?: BaselineEvidenceView;
  readonly completeness?: ValidityCompletenessView;
}

/**
 * Release panel projection. The V1-V13 gate rows are the publication gates;
 * a gate whose evidence is not attached to this run is `not-evaluated` with a
 * reason, never hidden and never guessed.
 */
export interface ValidityReleaseView {
  readonly publishable: boolean;
  readonly reason: string;
  readonly gates: readonly ValidityGateRowView[];
  readonly missingGateIds: readonly string[];
  readonly summary: ValiditySummaryView;
  readonly note: string;
}

/** One verdict on a lens row: flag, sign, hash or claim. */
export interface LensVerdictView {
  readonly id: 'flag' | 'sign' | 'hash' | 'claim';
  readonly label: string;
  readonly recorded: string;
  readonly recomputed?: string;
  readonly state: 'match' | 'mismatch' | 'unsupported' | 'not-replayed';
  readonly detail: string;
}

/** One published lens counterfactual with its four verdicts. */
export interface LensCardView {
  readonly lens: string;
  readonly seed: string;
  readonly metric: string;
  readonly deltaCents: number;
  readonly carefulHash: string;
  readonly controlHash: string;
  readonly pass: boolean;
  /**
   * Recorded profitability of this lens seed from the artifact's season
   * attempts. Absent when the artifact has no attempt for the seed, in which
   * case the card says not reported rather than assuming a loss.
   */
  readonly seedProfitable?: boolean;
  readonly proxy?: boolean;
  /** Stable short id of the arm pair; lenses with identical arms share it. */
  readonly pairId: string;
  /** Other lens ids that recorded exactly the same two terminal hashes. */
  readonly duplicateLensIds?: readonly string[];
  readonly verdicts: readonly LensVerdictView[];
}

/** One terminal-hash pair and every lens that recorded it. */
export interface LensArtifactPairView {
  readonly pairId: string;
  readonly carefulHash: string;
  readonly controlHash: string;
  readonly lensIds: readonly string[];
  readonly deltaCents: number;
  readonly metric: string;
  /** False when two lenses recorded the same arms with different deltas. */
  readonly consistentDelta: boolean;
}

/** One seed the artifact grades, with its profitability disclosed. */
export interface LensSeedView {
  readonly seed: string;
  readonly label: string;
  readonly profitable: boolean;
  readonly profitCents?: number;
  readonly finalHash?: string;
  /** True only when the artifact marks the seed profitable. */
  readonly graded: boolean;
  readonly reason?: string;
}

/** Reconciliation totals for the committed lens artifact. */
export interface LensEvidenceSummaryView {
  readonly lenses: number;
  readonly uniquePairs: number;
  readonly duplicateLenses: number;
  readonly passCount: number;
  readonly metrics: readonly {
    readonly metric: string;
    readonly count: number;
  }[];
  readonly proxyCount: number;
}

/** The committed lens artifact reconciled for the Evidence desk. */
export interface LensEvidenceView {
  readonly artifactPath: string;
  readonly generated: {
    readonly kind: string;
    readonly schemaVersion: number;
    readonly days: number;
    readonly seeds: readonly string[];
  };
  /** The one seed every lens row used; `mixed` when they disagree. */
  readonly publishedSeed: string;
  /**
   * Fixture seeds are public committed identifiers in `docs/reference`, not
   * run seeds, so they are shown raw and are never redacted like run seeds.
   */
  readonly seedPolicy: 'fixture-public';
  readonly seeds: readonly LensSeedView[];
  readonly entries: readonly LensCardView[];
  readonly pairs: readonly LensArtifactPairView[];
  readonly summary: LensEvidenceSummaryView;
  readonly unpublished: readonly UnpublishedFieldView[];
}

/** One catalog constant in the provenance register projection. */
export interface CatalogProvenanceConstantView {
  readonly id: string;
  readonly tag: 'sourced' | 'decision' | 'provisional' | 'untagged';
  readonly domain: string | null;
  readonly unit: string | null;
  readonly value: string | null;
  readonly registerEntry: string | null;
  readonly testId: string | null;
  readonly decision: 'accept' | 'reject' | null;
  readonly decisionExpiresOn: string | null;
}

/**
 * Catalog provenance register on the evidence surface. The hash is the
 * loader's provenance hash, shown rather than recomputed; `standing` is
 * advisory because the register is evidence beside the publication gates.
 */
export interface CatalogProvenanceView {
  readonly provenanceHash: string;
  readonly counts: {
    readonly total: number;
    readonly sourced: number;
    readonly decision: number;
    readonly provisional: number;
    readonly untagged: number;
  };
  readonly coverage: {
    readonly required: number;
    readonly covered: number;
    readonly coveragePct: number;
    readonly missing: readonly string[];
  };
  readonly provisionalGapTotal: number;
  readonly provisionalGaps: readonly string[];
  readonly uncoveredLowConfidence: readonly string[];
  readonly retrievalBacked: readonly string[];
  readonly constants: readonly CatalogProvenanceConstantView[];
  readonly truncated: number;
  readonly standing: 'advisory';
}

export interface RunReportView {
  readonly item: RunListItem;
  readonly manifest?: RunManifestView;
  readonly score?: FarmScoreView;
  readonly provenance?: Record<string, string | number | boolean>;
  readonly validity?: ValiditySummaryView;
  readonly catalogProvenance?: CatalogProvenanceView;
  /** Wall-clock performance guardrails published with the run report. */
  readonly performanceBudgets?: readonly {
    readonly label: string;
    readonly maxMs: number;
    readonly description: string;
    readonly provisional?: boolean;
  }[];
}

/** One bounded before/after reading attached to a transcript entry. */
export interface TranscriptDeltaView {
  readonly key: string;
  readonly label: string;
  readonly before?: number;
  readonly after?: number;
  /** Signed change (after - before), present when both readings exist. */
  readonly delta?: number;
  readonly unit?: string;
}

export interface TranscriptEntryView {
  readonly seq: number;
  readonly tick: number;
  readonly phase: string;
  readonly round: number;
  readonly toolCalls: readonly string[];
  readonly errorCode: string | null;
  /** State scalars the call moved (cash, herd head, inventory lots, ...). */
  readonly deltas?: readonly TranscriptDeltaView[];
}

/** One recorded provider turn's bounded prompt-budget disclosure. */
export interface PromptBudgetTurnView {
  readonly day: number;
  readonly phase: string;
  readonly round: number;
  /** Final assembled prompt size in characters. */
  readonly promptChars: number;
  readonly contextSource?: string;
  readonly contextTokens?: number | null;
  readonly contextDegraded?: boolean;
  /** Usable observation budget the prompt was assembled against. */
  readonly budgetChars?: number;
  /** Prompt-only budget after tool schemas and output reserve. */
  readonly maxPromptChars?: number;
  readonly toolSchemaChars?: number;
  readonly outputReserveChars?: number;
  /** True when the prompt was cut to the usable floor with a marker. */
  readonly truncated?: boolean;
  /** Characters removed by the final floor cut, when one was applied. */
  readonly charsCut?: number;
  /** Prompt length before the final floor cut, when one was applied. */
  readonly preTrimChars?: number;
  /** Hash of the exact prompt text the turn sent. */
  readonly promptContentHash?: string;
  /** Trim steps applied, in engine order. */
  readonly trimmedSections?: readonly string[];
  readonly alertsDropped?: number;
  readonly criticalAlertsDropped?: number;
  readonly droppedCriticalAlertIds?: readonly string[];
  readonly droppedCriticalAlertIdsTotal?: number;
  readonly droppedDeadlineAlertIds?: readonly string[];
  readonly droppedDeadlineAlertIdsTotal?: number;
  readonly droppedDeadlineIds?: readonly string[];
  readonly droppedDeadlineIdsTotal?: number;
  readonly droppedCriticalEnablingTools?: readonly string[];
  readonly droppedCriticalEnablingToolsTotal?: number;
  /** Critical alerts withheld by a reduced observability level. */
  readonly unobservableCriticalAlerts?: readonly {
    readonly id: string;
    readonly severity?: string;
    readonly enablingTool: string | null;
    readonly deadlineDay: number | null;
    readonly presentInPrompt: false;
  }[];
  /** Old rounds folded or dropped from the conversation after trimming. */
  readonly collapsedRounds?: number;
}

/** Delegate-the-Day prompt-budget review over a run's recorded turns. */
export interface PromptBudgetView {
  /** Budget source named by the turns: explicit, model-derived, default or fallback. */
  readonly source: string;
  readonly contextTokens: number | null;
  /** True when discovery failed and the window fell back to a smaller budget. */
  readonly degraded: boolean;
  /** Usable observation budget of the latest turn, when disclosed. */
  readonly budgetChars?: number;
  readonly totalTurns: number;
  /** Largest final prompt size across the recorded turns. */
  readonly largestPromptChars: number;
  /** Turns whose prompt was trimmed, truncated or lost alerts. */
  readonly trimmedTurns: number;
  readonly truncatedTurns: number;
  /** Bounded rows for the trimmed turns, oldest first. */
  readonly turns: readonly PromptBudgetTurnView[];
}

export interface TranscriptView {
  readonly entries: readonly TranscriptEntryView[];
  readonly total: number;
  readonly providerTurnCount: number;
  /** Budget disclosure read from the recorded provider turns. */
  readonly promptBudget?: PromptBudgetView;
}

export interface SeasonAttemptView {
  readonly runId: string;
  readonly provider: string;
  readonly modelKey: string;
  readonly outcome: FarmOutcome;
  readonly failureClass: string | null;
  readonly navCents: number;
  readonly navBasis: string;
  readonly excludedFromRanking: boolean;
  readonly stateHash: string;
  readonly simulatedDays?: number;
  /** Days sharing one conversation; 1 is the per-day default. */
  readonly sessionSpanDays?: number;
}

export interface SeasonListItem {
  readonly seasonId: string;
  readonly attempts: number;
  readonly models: readonly string[];
  readonly rankable: number;
  readonly failures: number;
  readonly generatedAt: string;
  readonly sealStatus: 'sealed' | 'legacyUnsealed';
}

export interface SeasonDetail extends SeasonListItem {
  readonly attemptsList: readonly SeasonAttemptView[];
}

export interface LeaderboardEntryView {
  readonly rank: number;
  readonly provider: string;
  readonly modelKey: string;
  readonly runCount: number;
  readonly medianTerminalNavCents: number;
  readonly minTerminalNavCents: number;
  readonly maxTerminalNavCents: number;
  readonly navBasis?: string;
  readonly smallSample: boolean;
  readonly runs: readonly {
    readonly runId: string;
    readonly outcome: FarmOutcome;
    readonly terminalNavCents: number;
    readonly profitCents: number;
  }[];
}

export interface LeaderboardView {
  readonly available: boolean;
  readonly seasonId: string;
  readonly basis?: string;
  readonly reason?: string;
  /** Days sharing one conversation; 1 is the per-day default. */
  readonly sessionSpanDays?: number;
  /** V10 floor: ranked attempts required before a model is published. */
  readonly minimumRankedSamples?: number;
  readonly entries: readonly LeaderboardEntryView[];
}

export interface CompareRunHeader {
  readonly runRef: string;
  readonly runId: string;
  readonly provider: string;
  readonly modelKey: string;
  readonly autonomy: 'ai' | 'human';
  readonly truncated: boolean;
  readonly rulesetId?: string;
  readonly catalogHash?: string;
  /** Number of simulated days that contributed to this comparison. */
  readonly days?: number;
}

export interface CompareSeriesPoint {
  readonly day: number;
  readonly leftNavCents?: number;
  readonly rightNavCents?: number;
  readonly leftCashCents?: number;
  readonly rightCashCents?: number;
}

export interface CompareView {
  readonly left: CompareRunHeader;
  readonly right: CompareRunHeader;
  readonly sameSeed: boolean | null;
  /** Null when either side does not report a ruleset. */
  readonly sameRuleset: boolean | null;
  readonly series: readonly CompareSeriesPoint[];
}

export interface HumanLeaderboardEntryView extends LeaderboardEntryView {
  readonly autonomyMix: Record<string, number>;
  readonly advisorCount: number;
  readonly practiceCount: number;
}

export interface HumanLeaderboardView {
  readonly seasonId: string;
  /** V10 floor: ranked attempts required before a model is published. */
  readonly minimumRankedSamples?: number;
  readonly entries: readonly HumanLeaderboardEntryView[];
  readonly practiceRuns: number;
}

export interface SeasonReportView {
  readonly seasonId: string;
  readonly generatedAt: string;
  readonly sealStatus: 'sealed' | 'legacyUnsealed';
  readonly totals: unknown;
  readonly failures: Record<string, number>;
  /** Days sharing one conversation; 1 is the per-day default. */
  readonly sessionSpanDays?: number;
  readonly leaderboard: LeaderboardView;
}

export interface VerifyRunView {
  readonly ok: boolean;
  readonly checks: {
    readonly manifest: boolean;
    readonly archive: boolean | null;
    readonly stateHash: string | null;
  };
  /**
   * Structured state-invariant verdict at the latest snapshot. The engine
   * only throws on a violation, so a rejection carries the thrown boundary
   * message verbatim; per-boundary rows are not published as a pass list.
   */
  readonly stateInvariants?: {
    readonly ok: boolean;
    readonly error?: string;
    readonly basis: 'latest-snapshot';
  };
}

/** One committed snapshot row in the save stream, in commit order. */
export interface RunCommitRowView {
  readonly seq: number;
  readonly tick: number;
  readonly day: number;
  readonly yearIndex: number;
  readonly phase: string;
  readonly stateHash: string;
}

/** Ledger totals read from the latest snapshot for the run Money tab. */
export interface RunLedgerView {
  readonly trialBalance: readonly TrialBalanceRowView[];
  readonly cashAccountCents: number;
  readonly cashOnHandCents: number;
  readonly postingCount: number;
  readonly balanced: boolean;
  readonly closed: boolean;
  readonly closedAtTick?: number;
}

/** One per-domain state-invariant boundary verdict from the latest snapshot. */
export interface RunBoundaryVerdictView {
  readonly domain: string;
  readonly ok: boolean;
  readonly error?: string;
}

/** One per-collection uniqueness check row from the latest snapshot. */
export interface RunUniquenessCheckView {
  readonly collection: string;
  readonly count: number;
  readonly unique: boolean;
  readonly duplicates?: readonly string[];
}

/** One engine-evaluated probe/audit row for the Integrity desk. */
export interface RunProbeAuditView {
  readonly family: 'unbalanced' | 'post-close' | 'uniqueness';
  readonly ok: boolean;
  readonly detail: string;
}

/**
 * Read-only run-store view for the Records tab: schema version, save cursor,
 * catalog binding and the committed snapshot rows. Every value is read from
 * the store; nothing is inferred from run metadata.
 */
export interface RunIntegrityView {
  readonly schemaVersion: number;
  readonly latestSchemaVersion: number;
  readonly saveCursor: {
    readonly dayLogId: number;
    readonly snapshotId: number;
    readonly transcriptId: number;
    /** False when that row family has no committed rows yet. */
    readonly dayLogAvailable?: boolean;
    readonly snapshotAvailable?: boolean;
    readonly transcriptAvailable?: boolean;
  };
  readonly catalogBinding: {
    readonly runCatalogHash: string;
    readonly currentCatalogHash: string;
    readonly matches: boolean;
  };
  readonly commitRows: readonly RunCommitRowView[];
  readonly commitTotal: number;
  /** Ledger totals from the latest snapshot, when one exists. */
  readonly ledger?: RunLedgerView;
  /** Per-domain invariant verdicts evaluated against the latest snapshot. */
  readonly boundaryVerdicts?: readonly RunBoundaryVerdictView[];
  /** Per-collection uniqueness checks evaluated against the latest snapshot. */
  readonly uniquenessChecks?: readonly RunUniquenessCheckView[];
  /** Engine-evaluated probe/audit rows for the latest snapshot. */
  readonly probeAudit?: readonly RunProbeAuditView[];
  readonly note?: string;
}

export interface SeasonProgressEventView {
  readonly seasonId: string;
  readonly runId: string;
  readonly status: 'started' | 'completed' | 'failed' | 'interrupted';
  readonly at: string;
  readonly provider?: string;
  readonly modelKey?: string;
  readonly failureClass?: string | null;
  readonly message?: string;
}

export type JobKind = 'run' | 'season';

export type JobStatus =
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'canceled';

export interface JobProgressView {
  readonly attemptsTotal?: number;
  readonly attemptsDone?: number;
  readonly currentDay?: number;
  readonly currentPhase?: string;
}

export interface JobView {
  readonly jobId: string;
  readonly kind: JobKind;
  /** Season this job writes, when it launches a season or an ai run. */
  readonly seasonId?: string;
  readonly status: JobStatus;
  readonly createdAt: string;
  readonly startedAt?: string;
  readonly finishedAt?: string;
  readonly exitCode?: number;
  readonly argvSummary: string;
  readonly lastLogLine?: string;
  readonly progress?: JobProgressView;
}

export interface LogLine {
  readonly seq: number;
  readonly stream: 'stdout' | 'stderr';
  readonly line: string;
  readonly at: string;
}

const BoundedString = (maxLength: number) =>
  Type.String({ minLength: 1, maxLength });

const ObservabilitySchema = Type.Union([
  Type.Literal('full'),
  Type.Literal('noisy'),
  Type.Literal('delayed'),
  Type.Literal('missing'),
]);

const PerturbationSchema = Type.Union([
  Type.Literal('baseline'),
  Type.Literal('reworded'),
  Type.Literal('renamed'),
  Type.Literal('reordered'),
  Type.Literal('units'),
]);

const DifficultySchema = Type.Union([
  Type.Literal('standard'),
  Type.Literal('hard'),
  Type.Literal('stress'),
]);

/** Days sharing one provider conversation; defaults to one day. */
const SessionSpanSchema = Type.Union(
  SESSION_SPAN_DAYS.map((days) => Type.Literal(days)),
);

/** One closed provider-id set shared with the FarmBench CLI. */
const ProviderIdSchema = Type.Union(
  PROVIDER_IDS.map((provider) => Type.Literal(provider)),
);

/** Body for adding or replacing a dashboard-managed provider key. */
export const ProviderKeySetSchema = Type.Object(
  { key: Type.String({ minLength: 1, maxLength: 4_096 }) },
  { additionalProperties: false },
);

/** Body for changing the Ollama address or context from the dashboard. */
export const OllamaSettingsSetSchema = Type.Object(
  {
    baseUrl: Type.Optional(Type.String({ minLength: 1, maxLength: 2_048 })),
    contextTokens: Type.Optional(
      Type.Union([
        Type.Integer({ minimum: 1, maximum: 1_000_000 }),
        Type.Null(),
      ]),
    ),
  },
  { additionalProperties: false, minProperties: 1 },
);

export const JobRequestSchema = Type.Union([
  Type.Object(
    {
      kind: Type.Literal('run'),
      driver: Type.Union([
        Type.Literal('noop_loop'),
        Type.Literal('scripted_farm_year'),
        Type.Literal('ai'),
      ]),
      /** Season identity for ai-driven runs; generated when omitted. */
      seasonId: Type.Optional(BoundedString(256)),
      seed: Type.Optional(BoundedString(128)),
      years: Type.Optional(
        Type.Integer({ minimum: 1, maximum: JOB_YEARS_MAX }),
      ),
      provider: Type.Optional(BoundedString(64)),
      model: Type.Optional(BoundedString(128)),
      observability: Type.Optional(ObservabilitySchema),
      perturbation: Type.Optional(PerturbationSchema),
      sessionSpanDays: Type.Optional(SessionSpanSchema),
    },
    { additionalProperties: false },
  ),
  Type.Object(
    {
      kind: Type.Literal('season'),
      seasonId: Type.Optional(BoundedString(256)),
      provider: ProviderIdSchema,
      models: Type.Array(BoundedString(128), {
        minItems: 1,
        maxItems: JOB_SEASON_MODELS_MAX,
      }),
      seeds: Type.Optional(
        Type.Array(BoundedString(128), { maxItems: JOB_SEASON_SEEDS_MAX }),
      ),
      runs: Type.Optional(Type.Integer({ minimum: 1, maximum: JOB_RUNS_MAX })),
      days: Type.Optional(Type.Integer({ minimum: 1, maximum: JOB_DAYS_MAX })),
      maxParallel: Type.Optional(
        Type.Integer({ minimum: 1, maximum: 1_000_000 }),
      ),
      observability: Type.Optional(ObservabilitySchema),
      perturbation: Type.Optional(PerturbationSchema),
      difficulty: Type.Optional(DifficultySchema),
      sessionSpanDays: Type.Optional(SessionSpanSchema),
      resume: Type.Optional(Type.Boolean()),
      /** Keep the annotated small-sample board instead of failing publication. */
      allowSmallSample: Type.Optional(Type.Boolean()),
    },
    { additionalProperties: false },
  ),
]);

export type JobRequest = Static<typeof JobRequestSchema>;

export const BatchCallSchema = Type.Object(
  {
    name: BoundedString(128),
    args: Type.Record(Type.String(), Type.Unknown()),
    /** Caller-chosen id; the same id with different arguments is refused. */
    callId: Type.Optional(BoundedString(256)),
  },
  { additionalProperties: false },
);

export type BatchCall = Static<typeof BatchCallSchema>;

export const TurnSubmissionSchema = Type.Object(
  {
    turnId: BoundedString(128),
    // Matches MAX_TOOL_CALLS_PER_ROUND (12) enforced by the dispatcher and
    // sessions/manager.ts; the OpenAPI contract must not advertise more.
    calls: Type.Array(BatchCallSchema, { maxItems: 12 }),
    text: Type.Optional(Type.String({ maxLength: 4000 })),
  },
  { additionalProperties: false },
);

export type TurnSubmission = Static<typeof TurnSubmissionSchema>;

export const AutonomyModeSchema = Type.Union([
  Type.Literal('manual'),
  Type.Literal('advisor'),
  Type.Literal('copilot'),
]);

export const CreateSessionRequestSchema = Type.Object(
  {
    mode: Type.Literal('manual'),
    participant: BoundedString(64),
    seed: Type.Optional(BoundedString(128)),
    blindSeed: Type.Optional(Type.Boolean()),
    observability: Type.Optional(ObservabilitySchema),
    stance: Type.Optional(Type.String({ maxLength: 64 })),
    practice: Type.Optional(Type.Boolean()),
    days: Type.Optional(Type.Integer({ minimum: 1, maximum: 3650 })),
    maxRoundsPerPhase: Type.Optional(
      Type.Integer({ minimum: 1, maximum: 1000 }),
    ),
  },
  { additionalProperties: false },
);

export type CreateSessionRequest = Static<typeof CreateSessionRequestSchema>;

export const AdvanceRequestSchema = Type.Object(
  {
    to: Type.Union([
      Type.Literal('phase'),
      Type.Literal('day'),
      Type.Literal('reflection'),
    ]),
  },
  { additionalProperties: false },
);

export type AdvanceRequest = Static<typeof AdvanceRequestSchema>;

export const PreviewRequestSchema = Type.Object(
  { calls: Type.Array(BatchCallSchema, { maxItems: 12 }) },
  { additionalProperties: false },
);

export type PreviewRequest = Static<typeof PreviewRequestSchema>;

export interface SessionView {
  readonly sessionId: string;
  readonly runRef: string;
  readonly mode: AutonomyMode;
  readonly status:
    | 'starting'
    | 'awaiting_turn'
    | 'dispatching'
    | 'paused'
    | 'completed'
    | 'failed'
    | 'stopped';
  readonly participant: string;
  readonly seedVisible: boolean;
  readonly seed?: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly horizonDays: number;
  readonly phase: Phase;
  /** Engine tick of the live clock, so a same-phase move still reads stale. */
  readonly tick?: number;
  readonly roundsLeft: number;
  readonly cashCents: number;
  readonly debtCents: number;
  readonly navCents?: number;
  readonly autonomyLabel: AutonomyLabel;
  readonly practice: boolean;
  readonly resumable: boolean;
  /** Resolved run ruleset, so the HUD never claims a ruleset it was not run under. */
  readonly rulesetId?: string;
  readonly difficulty?: string;
  readonly observability?: ObservabilityLevel;
  /** Catalog pin the run was created against, for the provenance chip. */
  readonly catalogHash?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ToolView {
  readonly name: string;
  readonly domain: string;
  readonly action: string;
  readonly description: string;
  readonly phase: string;
  readonly readOnly: boolean;
  readonly acceptsDryRun: boolean;
  readonly available: boolean;
  readonly prerequisite?: string;
  readonly inputSchema: UnknownRecord;
  readonly inputSchemaGenerated: boolean;
}

export interface TurnView {
  readonly turnId: string;
  readonly sessionId: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly phase: Phase;
  readonly round: number;
  readonly roundsLeft: number;
  readonly toolCount: number;
  readonly createdAt: string;
  readonly expiresAt?: string;
}

export interface FinanceView {
  readonly cashCents: number;
  readonly debtCents: number;
  readonly operatingLineCents: number;
  readonly navCents?: number;
}

/** One id-valued field on a record: the key that carries it and its target. */
export interface EntityCarrierView {
  readonly field: string;
  readonly targetId: string;
}

export interface EntityRecordView {
  readonly kind: string;
  readonly id: string;
  readonly label?: string;
  readonly detail?: string;
  readonly fields?: Readonly<Record<string, string | number | boolean>>;
  /** Ids this record references (or is referenced by) in the farm state. */
  readonly links?: readonly string[];
  /**
   * The same references with the persisted field name that carries each one,
   * so a chain hop never has to be inferred from id text.
   */
  readonly carriers?: readonly EntityCarrierView[];
  /** Bounded nested block scalars, linked to the record that carries them. */
  readonly nested?: readonly EntityNestedFieldView[];
}

/** One scalar inside a nested record block, with its dotted path and carrier. */
export interface EntityNestedFieldView {
  readonly field: string;
  readonly value: string | number | boolean;
  readonly recordId?: string;
}

/** One saleable lot with the engine's payable quote and quality factors. */
export interface SaleableLotView {
  readonly lotId: string;
  readonly cropId: string;
  /** Variety stamped at planting/harvest, when the lot carries one. */
  readonly varietyId?: string;
  readonly quantity: number;
  readonly unit: string;
  readonly grade: string | null;
  /** Grade the lot carried before a processing step changed it, when one did. */
  readonly preProcessingGrade?: string | null;
  /** Settlement flower grade for ornamental lots, when the lot carries one. */
  readonly flowerGrade?: string | null;
  readonly basePriceCentsPerUnit: number;
  readonly netQuoteCentsPerUnit: number;
  readonly spotQuoteCentsPerUnit?: number;
  /** True when the engine has an honest sale path for this lot. */
  readonly sellable?: boolean;
  /** Engine refusal reason when the lot cannot be sold (e.g. digestate). */
  readonly blockedReason?: string;
  /** Tool that resolves the blocked lot instead of a sale. */
  readonly blockedTool?: string;
  readonly spotQuoteSource?: 'lot-value' | 'market-grade';
  readonly gradeDiscountRate?: number;
  /** True when the lot's grade is not in the published haircut table. */
  readonly unknownGrade?: boolean;
  readonly buyerStandingMultiplier?: number;
  readonly moisturePct: number | null;
  /** Crop-safe storage moisture band from the catalog handling profile. */
  readonly safeStorageMoistureMinPct?: number;
  readonly safeStorageMoistureMaxPct?: number;
  readonly projectedMoisturePct?: number | null;
  readonly moistureDiscountCents?: number | null;
  readonly testWeightLbPerBu: number | null;
  /** Catalog typical test weight for this crop, the honest gauge scale. */
  readonly typicalTestWeightLbPerBu?: number | null;
  readonly proteinPct?: number | null;
  /** Persisted germination test for a malting barley or seed lot. */
  readonly germinationPct?: number | null;
  /** Published malting protein band, [min, max] percent, for barley lots. */
  readonly maltingProteinBandPct?: readonly number[];
  readonly mycotoxinRiskIndex?: number | null;
  /** Fusarium/DON risk stamped at harvest; null when the lot carries none. */
  readonly donRiskPct?: number | null;
  /** True when the lot was rejected for fusarium at harvest. */
  readonly fusariumRejected?: boolean;
  /** Wet-harvest sprout damage persisted with the graded lot; null when none. */
  readonly sproutDamagePct?: number | null;
  readonly dockagePct?: number;
  readonly crackedGrainPct?: number | null;
  /** Field stone load (0..3) stamped at harvest; null when the lot carries none. */
  readonly stoneLoad?: number | null;
  /** Stone bruise dockage share (0..1) the harvest applied; null when none. */
  readonly stoneDockageShare?: number | null;
  /** Stone bruise dockage as a percent, for the lot-quality dockage line. */
  readonly stoneDockagePct?: number | null;
  readonly binMixingDockagePct?: number;
  readonly wetHoldingHours: number;
  readonly wetHoldingLimitHours: number | null;
  readonly inspectionRecommended?: boolean;
  readonly phiViolated: boolean;
  readonly sampleGradeSuspected: boolean;
  readonly traceable?: boolean;
  readonly provenanceLotId?: string;
  /** True while a live collateral pledge blocks a free sale of this lot. */
  readonly pledged?: boolean;
  /** True when a payoff artifact is posted for a pledged lot. */
  readonly payoffReady?: boolean;
  /** True when the lender released its lien on this lot. */
  readonly lienReleased?: boolean;
  /** Next lien tool the engine expects for a pledged lot (pay off or release). */
  readonly lienTool?: 'pay_off_lien' | 'release_lien';
  readonly priceSourceId?: string;
  /** Crop-year and day the market close behind this quote was struck. */
  readonly quoteYearIndex?: number;
  readonly quoteDay?: number;
  /** Whole days between the quote's close and the farm clock. */
  readonly quoteAgeDays?: number;
  /** Engine storage-quality overlay: germination decay, cellar rot, storability. */
  readonly cropQualityOutlook?: {
    readonly potatoGradeDecision?: 'pay' | 'discount' | 'refuse';
    readonly potatoHoldingWindowDays?: number;
    readonly potatoCellarRotSharePct?: number;
    readonly sugarBeetStorability?: number;
    readonly germinationDecayPctPer30Days?: number;
    readonly projectedGerminationPct?: number;
  };
  /** Welfare multiplier the livestock-product sale path applies for this lot. */
  readonly welfareMultiplier?: number;
  /** Quote after the welfare multiplier for a livestock-product lot. */
  readonly welfareAdjustedQuoteCentsPerUnit?: number;
  /** Recorded grain temperature driving the mycotoxin readout; null when unmeasured. */
  readonly grainTemperatureC?: number | null;
  /** Field stone state persisted at harvest; null when the lot carries none. */
  readonly stoneStatePct?: number | null;
  /** True when `moistureDiscountCents` is a preview only and never posted to cash. */
  readonly moistureDiscountAdvisory?: true;
  /** Delivered bushels before moisture scale shrink. */
  readonly grossQuantityBu?: number;
  /** Bushels the elevator scale actually pays after wet-grain shrink. */
  readonly paidQuantityBu?: number;
  /** Wet-grain scale shrink share (0..100) at the catalog drying gate. */
  readonly scaleShrinkPct?: number;
  /** Bushels deducted by wet-grain scale shrink. */
  readonly scaleShrinkQuantityBu?: number;
  /** Drying fee the elevator charges on this wet lot, in whole cents. */
  readonly dryingFeeCents?: number;
  /** Net cash the live wet settlement path would pay after shrink, fee and grade. */
  readonly settlementPreviewCents?: number;
  /** Book value above what the wet settlement quote would pay. */
  readonly wetBookValueOverstatementCents?: number;
  /** Bounded daily cash bid for this lot, never above the settleable quote. */
  readonly cashBidCents?: number;
  readonly cashBidSpreadCents?: number;
  readonly cashBidBasis?: 'lot-quote';
  readonly cashBidEnablingTool?: 'manage_markets';
  /** Human-readable source label beside `priceSourceId`. */
  readonly priceSourceLabel?: string;
  /** Confidence of the quote source (`low`, `medium`, `high`). */
  readonly priceSourceConfidence?: 'low' | 'medium' | 'high';
  /** True when `priceSourceId` resolves to a register row. */
  readonly provenanceRegistered?: boolean;
  /** Direct channel a flower lot will settle through, when one accepts it. */
  readonly saleChannel?: string;
  /** Live disposal/compost tools for an ornamental lot. */
  readonly dispositionEnablingTools?: readonly string[];
  /**
   * True when the run enforces physical delivery and this lot is not already
   * at the elevator, so `sell_spot` refuses until it is hauled.
   */
  readonly requiresDelivery?: boolean;
  /** Unit the `netQuoteCentsPerUnit` figure is priced in (eggs quote per dozen). */
  readonly quoteUnit?: string;
  /** Egg shell-quality factor the sale path will multiply into the quote. */
  readonly eggShellQualityMultiplier?: number;
  /** Housing egg premium the sale path will pay for the source herd. */
  readonly eggHousingPremiumMultiplier?: number;
  /** Welfare premium factor for the egg source herd. */
  readonly eggWelfareMultiplier?: number;
  /** Expected gross egg revenue for this whole lot before spot friction. */
  readonly eggExpectedRevenueCents?: number;
  /** Spot-sale friction the sale handler will post, previewed per lot. */
  readonly frictionPreviewCents?: number;
  /** Expected net egg cash after the previewed spot friction. */
  readonly netRevenuePreviewCents?: number;
  /** Settled milk grade label, when this is a collected milk lot. */
  readonly milkGrade?: string | null;
  /** Settled milk SCC (thousands of cells/mL), when this is a milk lot. */
  readonly scc?: number | null;
  /** Settled milk butterfat percent, when this is a milk lot. */
  readonly fatPct?: number | null;
  /** Frozen component/SCC multiplier the milk sale will settle at. */
  readonly milkNetPriceMultiplier?: number | null;
  /** Published RFV from the latest resolved forage lab test, when recorded. */
  readonly testedRfv?: number | null;
  readonly enablingTool: string;
}

/** One outlet quote in the per-lot outlet matrix. */
export interface OutletQuoteView {
  readonly lotId: string;
  readonly channelId: string;
  readonly name: string;
  readonly channelType: string;
  readonly unit: string;
  readonly premiumPct: number;
  readonly effectivePremiumPct: number;
  readonly netCentsPerUnit: number;
  readonly dailyCapacityUnits?: number | null;
  readonly soldToday?: number;
  readonly remainingCapacity?: number | null;
  readonly acceptedGrades?: readonly string[];
  readonly gradeAccepted: boolean;
  readonly certificationRequired?: string | null;
  readonly gateSatisfied: boolean;
  readonly enablingTool: string;
}

export interface FuturesPositionView {
  readonly id: string;
  readonly cropId: string;
  readonly side: 'long' | 'short';
  readonly quantityBu: number;
  readonly entryPriceCents: number;
  readonly markCents: number;
  readonly unrealizedCents: number;
  readonly marginCents: number;
  readonly marginAssetCents: number;
  /** Maintenance floor at the live mark, from the engine's standing model. */
  readonly maintenanceFloorCents?: number;
  /** Margin plus unrealized P&L. */
  readonly equityCents?: number;
  /** Shortfall below the maintenance floor; zero when no call is open. */
  readonly marginCallAmountCents?: number;
  readonly marginCallRisk: boolean;
  /** Last day to cure a margin call before forced liquidation. */
  readonly marginCallDeadlineDay?: number;
  readonly marginCallYearIndex?: number;
  /** Crop-year/day of the last nightly mark that priced this position. */
  readonly lastMarkYearIndex?: number;
  readonly lastMarkDay?: number;
  /** Equity against this position's own maintenance floor, percent. */
  readonly marginCoveragePct?: number | null;
  /** Calendar days remaining until the delivery expiry. */
  readonly daysToExpiry?: number;
  /** Carry cost the term structure adds for one more night, in cents. */
  readonly nightlyCarryCents?: number;
  /** Days left to cure an open margin call before forced liquidation. */
  readonly marginCallDaysLeft?: number;
  /** Price at which the maintenance floor forces liquidation. */
  readonly liquidationPriceCents?: number;
  /** Loss if the broker forces liquidation at the maintenance floor. */
  readonly worstCaseLossCents?: number;
  readonly expiryDay: number;
  readonly expiryYearIndex: number;
}

export interface OptionPositionView {
  readonly id: string;
  readonly cropId: string;
  readonly kind: 'call' | 'put';
  readonly side: 'long' | 'short';
  readonly quantity: number;
  readonly strikeCentsPerUnit: number;
  readonly premiumCentsPerUnit: number;
  readonly markValueCents: number | null;
  readonly status: string;
  /** Published underlying close behind the mark, in cents per unit. */
  readonly underlyingPriceCents?: number;
  /** Days remaining until the option expires. */
  readonly daysToExpiry?: number;
  /** Strike ± premium paid: the price the crop must beat to profit. */
  readonly breakEvenCentsPerUnit?: number;
  /** Engine intrinsic value at the published underlying close, signed for side. */
  readonly intrinsicValueCents?: number;
  /** Engine time value at the current calendar day, signed for side. */
  readonly timeValueCents?: number;
  /** Premium paid, the most a long option can lose. */
  readonly maxLossCents?: number;
  readonly markPriceCents?: number | null;
  readonly expiresDay?: number;
  readonly expiresYearIndex?: number;
  readonly pnlCents?: number;
  readonly marginFloorCents?: number;
}

export interface MarketPositionsView {
  readonly futures: readonly FuturesPositionView[];
  readonly options: readonly OptionPositionView[];
  /** Count of open futures before the bounded slice, so caps are visible. */
  readonly futuresTotal?: number;
  /** Count of open options before the bounded slice, so caps are visible. */
  readonly optionsTotal?: number;
}

export interface CounterpartyStandingView {
  readonly counterpartyId: string;
  readonly score: number;
  readonly band: string;
  readonly priceMultiplier: number;
  /** Payment-terms multiplier applied beside the price multiplier. */
  readonly termsMultiplier?: number;
  /** Reputation-only score before delivery standing is blended in. */
  readonly reputationScore?: number;
  /** Persisted delivery-window standing, or null when none is recorded. */
  readonly deliveryStanding?: number | null;
  /** Cash penalty the buyer's delivery misses add to this sale. */
  readonly deliveryMissPenaltyCents?: number;
  readonly blacklisted?: boolean;
  /** Which authority suspended the buyer: the score band or the list. */
  readonly blacklistCause?: 'band' | 'list' | null;
}

export interface FeeBandView {
  readonly kind: string;
  readonly label: string;
  readonly cents: number;
}

export interface BuyerStandingView {
  readonly counterparties: readonly CounterpartyStandingView[];
  readonly feeBands: readonly FeeBandView[];
}

export interface ElevatorSlotView {
  readonly slotId: string;
  readonly elevatorId: string;
  readonly day: number;
  readonly capacityUnits: number;
  readonly bookedUnits: number;
  /** Units the farm itself has reserved in this slot. */
  readonly farmBookedUnits?: number;
  readonly availableUnits?: number;
  /** Rotation holder for the slot; not the owner of every booked unit. */
  readonly ownerId?: string | null;
  /** Per-owner pooled bookings behind the slot total. */
  readonly owners?: readonly {
    readonly ownerId: string;
    readonly bookedUnits: number;
  }[];
  /** Days until this slot, and the receiving hours that wait implies. */
  readonly queueWaitDays?: number;
  readonly queueWaitHours?: number;
}

/** One NPC competitor's share of the pooled elevator bookings. */
export interface ElevatorOwnerUnitsView {
  readonly ownerId: string;
  readonly bookedUnits: number;
  readonly sharePct: number;
}

export interface ElevatorView {
  readonly slots: readonly ElevatorSlotView[];
  /** Absent when the engine did not publish the figure; never coerced to zero. */
  readonly capacityUnits?: number;
  readonly bookedUnits?: number;
  readonly bookedUnitsByOwner?: readonly ElevatorOwnerUnitsView[];
  readonly queueDays?: number;
  /** Wait to the next future slot; null when no future slot is open. */
  readonly queueWaitDays?: number | null;
  readonly queueWaitHours?: number | null;
  /** Published receiving hours and catalog delivery slots for spot grain. */
  readonly operatingHoursPerDay?: number;
  readonly deliverySlots?: readonly string[];
  readonly handlingCentsPerBu?: number;
  readonly freightCentsPerKm?: number;
  readonly queueCostCentsPerHour?: number;
}

export interface AdviceSignalView {
  readonly sourceId: string;
  readonly kind: string;
  readonly accuracy: number;
  readonly bias: number;
  readonly conflictOfInterest: boolean;
  readonly topic: string;
  readonly value: number;
  readonly errorBand: number;
  readonly observedDay: number;
  readonly expiresDay: number;
  /** Crop-year of the expiry, so a prior-year signal cannot look fresh. */
  readonly expiresYearIndex?: number;
  readonly signalExpiryDay?: number;
  readonly signalExpiryYearIndex?: number;
  /** Price cap the advice can influence, in basis points. */
  readonly capBps?: number;
  /** Whether the advice read moves standing; 'none' today. */
  readonly standingEffect?: string;
  readonly signalRef: string;
}

export interface ForecastView {
  readonly id: string;
  readonly topic: string;
  readonly subjectId: string;
  readonly forecastValue: number;
  /** Unit the forecast value is quoted in, when the record carries one. */
  readonly unit?: string;
  /** Crop year and day the forecast was filed. */
  readonly yearIndex?: number;
  readonly day?: number;
  /** Forecast interval bounds, when the engine published both. */
  readonly p10?: number;
  readonly p90?: number;
  readonly horizonDays: number;
  readonly resolved: boolean;
  /** Crop year and day the forecast was scored, when resolved. */
  readonly resolvedYearIndex?: number;
  readonly resolvedDay?: number;
  /** Realized value scored against the forecast, when resolved. */
  readonly realizedValue?: number;
  readonly error: number | null;
}

export interface MarketingView {
  readonly planStatus: string | null;
  readonly targets: number;
  readonly adviceSignal: AdviceSignalView | null;
  readonly forecasts: readonly ForecastView[];
}

export interface ContractTermsView {
  readonly feeBands: readonly {
    readonly kind: string;
    readonly centsPerBu: number;
    readonly centsPerBuPerMonth?: number;
  }[];
  readonly settlementReceiptsCents: number;
  readonly defaultMarkers: readonly string[];
  readonly blacklistedBuyers: readonly string[];
  readonly appealEvidenceReady: boolean;
  /** Typed forward/basis/HTA/min-price rows from the persisted market book. */
  readonly contracts?: readonly ContractCardView[];
  /** Outstanding buyer receivables, one row per unpaid contract. */
  readonly receivables?: readonly ReceivableView[];
  /** Negotiation sessions with the hidden walk-away price withheld. */
  readonly negotiations?: readonly NegotiationSessionView[];
  /** Scheduled delivery bookings with their due window and late penalty. */
  readonly deliveryBookings?: readonly DeliveryBookingView[];
  /** Published per-bushel delivery-miss penalty. */
  readonly deliveryMissPenaltyCentsPerBu?: number;
  /** Published share of a receivable lost to a buyer default. */
  readonly buyerDefaultHaircutPct?: number;
  /** Published collection delay after a buyer default, in days. */
  readonly buyerDefaultCollectionDelayDays?: number;
  /** Published share of the default haircut a delayed collection recovers. */
  readonly buyerDefaultCollectionRecoveryPct?: number;
  /** Buyer default records joined to their contracts. */
  readonly defaults?: readonly BuyerDefaultView[];
  /** Values the plan asks for that the engine does not publish, with reasons. */
  readonly unpublished?: readonly UnpublishedFieldView[];
}

/** One scheduled delivery booking with its due window and late penalty. */
export interface DeliveryBookingView {
  readonly bookingId: string;
  readonly buyer: string;
  readonly productId: string;
  readonly quantity: number;
  readonly unit?: string | null;
  readonly dueYearIndex: number;
  readonly dueDay: number;
  readonly daysUntilDue: number;
  readonly overdue: boolean;
  readonly penaltyCentsPerUnit: number;
  readonly penaltyCents: number;
  readonly enablingTool?: string;
}

/** One buyer default record joined to the contract that defaulted. */
export interface BuyerDefaultView {
  readonly contractId: string;
  readonly buyer: string;
  readonly cropId?: string | null;
  readonly deliveryYearIndex?: number | null;
  readonly deliveryDay?: number | null;
  readonly amountCents: number;
  readonly haircutCents: number;
}

/** One forward, basis, HTA or minimum-price contract as the book reads it. */
export interface ContractCardView {
  readonly id: string;
  /** Pricing variant the contract settles as (`forward`, `hta`, ...). */
  readonly variant: string;
  readonly cropId: string;
  readonly buyer: string;
  readonly quantity: number;
  readonly unit: string;
  readonly priceCentsPerUnit: number;
  readonly deliveredQuantity: number;
  /** Contracted quantity still to deliver. */
  readonly remainingQuantity: number;
  readonly shortfallQuantity: number;
  readonly status: string;
  readonly deliveryYearIndex: number;
  readonly deliveryDay: number;
  readonly deliverySlot?: string;
  readonly basisCentsPerUnit?: number;
  readonly htaPriced?: boolean;
  /** Cash the buyer still owes on this contract. */
  readonly receivableCents?: number;
  readonly paymentYearIndex?: number;
  readonly paymentDay?: number;
  /** Engine settlement of a closed contract; null while it is open. */
  readonly settlementCents: number | null;
  readonly capacityBu?: number;
  readonly maxMoisturePct?: number;
  readonly enablingTool: string;
}

/** One outstanding buyer receivable on the contract book. */
export interface ReceivableView {
  readonly contractId: string;
  readonly buyer: string;
  readonly dueYearIndex: number;
  readonly dueDay: number;
  readonly amountCents: number;
  readonly status: string;
}

/** One visible negotiation offer; the reservation price is never included. */
export interface NegotiationOfferView {
  readonly round: number;
  readonly by: 'farmer' | 'counterparty';
  readonly priceCents: number;
  readonly quantity?: number;
  readonly unit?: string;
  readonly yearIndex: number;
  readonly day: number;
}

/** One negotiation session with the hidden walk-away price withheld. */
export interface NegotiationSessionView {
  readonly id: string;
  readonly counterpartyId: string;
  readonly counterpartyKind: string;
  readonly subjectKind: string;
  readonly subjectId?: string;
  readonly status: string;
  readonly openedYearIndex: number;
  readonly openedDay: number;
  readonly expiresYearIndex?: number;
  readonly expiresDay?: number;
  readonly maxRounds: number;
  readonly relationshipScore?: number;
  /** Catalog-derived relationship factor resolved at open, when persisted. */
  readonly relationshipFactor?: number;
  /** Engine mark the accepted settlement band is built around. */
  readonly markCents?: number;
  /** Lower edge of the published settlement band, in cents. */
  readonly bandMinCents?: number;
  /** Upper edge of the published settlement band, in cents. */
  readonly bandMaxCents?: number;
  /** Published lower multiple of the engine mark. */
  readonly bandMinMultiple?: number;
  /** Published upper multiple of the engine mark. */
  readonly bandMaxMultiple?: number;
  /** Standing authority block on trading with this counterparty. */
  readonly tradeBlock?: {
    readonly code: string;
    readonly enablingTool: string;
  };
  readonly offers: readonly NegotiationOfferView[];
  readonly agreedPriceCents: number | null;
  readonly enablingTool: string;
}

/**
 * Negotiation room: every session the engine keeps, with the hidden
 * walk-away band redacted and named as unpublished instead of guessed.
 */
export interface NegotiationDeskView {
  readonly sessions: readonly NegotiationSessionView[];
  readonly unpublished?: readonly UnpublishedFieldView[];
}

/** One visible line on a persisted settlement ticket, whole cents. */
export interface SettlementReceiptLineView {
  readonly label: string;
  readonly amountCents: number;
}

/** One persisted elevator settlement posting. */
export interface SettlementReceiptView {
  readonly ticketId: string;
  readonly lotId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly netCents: number;
  readonly workOrderId?: string;
  /**
   * Itemized ticket lines persisted at posting time; absent on legacy receipts
   * that stored only the posted net.
   */
  readonly lines?: readonly SettlementReceiptLineView[];
  /** Gross before deductions, when the receipt carries an itemized ticket. */
  readonly grossCents?: number;
  /** Sum of the deduction lines, when the receipt carries an itemized ticket. */
  readonly deductionsCents?: number;
  /** Grade the elevator applied at settlement (after mixing/inspection). */
  readonly appliedGrade?: string;
  /** Grade the lot was harvested at, before any settlement downgrade. */
  readonly harvestGrade?: string;
}

/** Persisted settlement receipts and the cash they posted. */
export interface SettlementReceiptBoardView {
  readonly receipts: readonly SettlementReceiptView[];
  readonly totalCents: number;
  /** True when the engine holds more receipts than this bounded slice. */
  readonly truncated?: boolean;
  /** Values the plan asks for that the receipt record does not carry. */
  readonly unpublished?: readonly UnpublishedFieldView[];
}

export interface BuyerTermsView {
  readonly standingBand: string | null;
  readonly blacklisted: readonly string[];
  readonly priceMultiplier: number;
}

/** One published custom-work offer the farm can sell. */
export interface CustomHireOfferView {
  readonly offerId: string;
  readonly rateCents: number;
  readonly units: number;
  readonly licenceRequired: boolean;
  readonly enablingTool: string;
}

/**
 * Custom-hire sell side: the published offers, the buyer standing that prices
 * them and the remaining seasonal cap. Present only when the engine publishes
 * at least one offer.
 */
export interface CustomHireDeskView {
  readonly offers: readonly CustomHireOfferView[];
  readonly buyerStanding: number;
  /** Remaining ancillary cap, or null when the engine reports no cap. */
  readonly capCents: number | null;
  readonly enablingTool: string;
}

/** One ecosystem-market record as the sales slice publishes it. */
export interface EcosystemRecordView {
  readonly id: string;
  readonly programId: string;
  readonly status: string;
  readonly creditsIssued?: number;
  /** Program and settlement terms the desk prints before enrollment. */
  readonly terms: {
    readonly program: string;
    readonly kind: string | null;
    readonly practice: string;
    readonly years: number;
    readonly priceCents: number | null;
    readonly unit: string | null;
    readonly feeCentsPerAcre: number | null;
    readonly acres: number;
  };
  /** Engine-authoritative quote for the record's verified credits. */
  readonly settlementQuoteCents: number;
  /** True when the engine flagged the verification basis as an advisory measurement. */
  readonly measurementAdvisory?: boolean;
  /** Count of filed operations-log evidence entries behind the practice. */
  readonly evidenceLogged: number;
  readonly enablingTool: string;
}

/** One published ecosystem-market program: terms, prices and the enroll verb. */
export interface EcosystemProgramView {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  readonly practice: string;
  readonly creditUnit: string;
  readonly creditPriceCents: number;
  readonly registryFeeCentsPerAcre: number;
  readonly contractYears: number;
  readonly creditRatePerAcreYear: number;
  readonly eligibleCropIds: readonly string[];
  readonly enablingTool: string;
}

/** Ecosystem-market records and verified-credit count on the sales slice. */
export interface EcosystemDeskView {
  readonly records: readonly EcosystemRecordView[];
  readonly verifiedCredits: number;
}

/** One certification application as the credentials slice publishes it. */
export interface CertificationApplicationView {
  readonly id: string;
  readonly certificationId: string;
  readonly name?: string;
  readonly status: string;
  readonly recordCount: number;
  readonly expectedRecords: number;
  readonly recordsComplete: boolean;
  readonly cropIds: readonly string[];
  readonly transitionYears?: number;
  readonly auditChancePct?: number;
  readonly transitionStartedYearIndex?: number;
  readonly transitionStartedDay?: number;
  readonly transitionCertifiedYearIndex?: number;
  readonly transitionCertifiedDay?: number;
  readonly transitionDaysRemaining?: number;
  readonly feeCentsPerAcre: number;
  readonly premiumPct: number;
  readonly enablingTool: string;
}

/**
 * One certification program available to apply for, from the catalog,
 * whether or not the farm has an application for it.
 */
export interface CertificationProgramView {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly transitionYears: number;
  readonly premiumPct: number;
  readonly premiumCarryoverOnly: boolean;
  readonly feeCentsPerAcre: number;
  readonly auditProbabilityPct: number;
  readonly annualRecordRequirement: number;
  readonly eligibleCrops: readonly string[];
  readonly eligibleProducts: readonly string[];
  readonly reachableThisRun: boolean;
}

/** One identity-preserved lot with its program premium. */
export interface IdentityPreservedLotView {
  readonly lotId: string;
  readonly programmeId: string | null;
  readonly premiumCentsPerBu: number;
  readonly enablingTool: string;
}

/** Chain-audit record completion summary. */
export interface ChainAuditSummaryView {
  readonly complete: number;
  readonly missing: number;
  readonly waived: number;
  readonly outstanding: readonly string[];
  readonly enablingTool: string;
}

/** One colony's stored honey grade. */
export interface HoneyGradeView {
  readonly grade: string;
  readonly moisturePct: number;
  readonly priceMultiplier: number;
  readonly issues: readonly string[];
}

/** Honey grade split per colony, as the credentials slice publishes it. */
export interface HoneyGradeByColonyView extends HoneyGradeView {
  readonly colonyId: string;
}

/**
 * Certification, identity-preservation, chain-audit and honey-grade readouts
 * as `desks.sales.credentials` publishes them. Previously an untyped blob that
 * the certification desk parsed with regexes.
 */
export interface SalesCredentialsView {
  readonly certifications: readonly CertificationApplicationView[];
  /** Every catalog certification program, enrolled or not. */
  readonly availablePrograms?: readonly CertificationProgramView[];
  readonly identityPreserved: readonly IdentityPreservedLotView[];
  readonly chain: ChainAuditSummaryView | null;
  readonly honeySaleBlocked: boolean;
  readonly honeyGrade: HoneyGradeView | null;
  readonly honeyBuyerPremiumPct: number;
  readonly honeyGrades: readonly HoneyGradeByColonyView[];
}

/** Bounded market and settlement facing projection. */
export interface SalesDeskView {
  readonly saleableLots?: readonly SaleableLotView[];
  /** Published grade-haircut ladder explaining the applied discount. */
  readonly gradeDiscountLadder?: readonly {
    readonly grade: string;
    readonly rate: number;
  }[];
  /** Per-lot outlet comparison: spot elevator plus every catalog channel. */
  readonly outletMatrix?: readonly OutletQuoteView[];
  readonly marketPositions?: MarketPositionsView;
  readonly buyerStanding?: BuyerStandingView;
  readonly elevator?: ElevatorView;
  readonly marketing?: MarketingView;
  readonly contracts?: ContractTermsView;
  readonly buyerTerms?: BuyerTermsView;
  /** Run-level physical-delivery policy, state-derived and escalate-only. */
  readonly deliveryEnforcementEnabled?: boolean;
  /** Tool that moves an undelivered lot to the elevator when delivery is enforced. */
  readonly deliveryEnablingTool?: string;
  /** Total positive-quantity inventory lots before the bounded sales slice. */
  readonly saleableLotsTotal?: number;
  /** Inventory lots not shown in `saleableLots` (row cap, budget or inert). */
  readonly saleableLotsDropped?: number;
  /** Tool that returns the complete inventory list when rows are dropped. */
  readonly inventoryLookupTool?: string;
  /** Machine auction listings omitted by the bounded slice (row cap or budget). */
  readonly machineListingsDropped?: number;
  /** Land auction lots omitted by the bounded slice (row cap or budget). */
  readonly auctionsDropped?: number;
  /** Persisted post-commit settlement receipts for the sale spine. */
  readonly settlementReceipts?: SettlementReceiptBoardView;
  /** Lots harvested without an open contract and booked below full value. */
  readonly contractFallbacks?: readonly DeskAlertView[];
  /** Engine-shaped slices kept off the typed wire contract, still bounded. */
  readonly parkedOrders?: unknown;
  readonly credentials?: SalesCredentialsView;
  readonly auctions?: unknown;
  readonly culls?: unknown;
  /** Dead-stock rows with their disposal deadline, from the sales slice. */
  readonly disposal?: readonly DisposalRowView[];
  readonly programHints?: unknown;
  /** Honey sale gate and buyer premium lifted out of the credentials blob. */
  readonly honey?: HoneySaleView;
  readonly customHire?: CustomHireDeskView;
  readonly assetSales?: unknown;
  readonly energyExport?: EnergyExportView;
  readonly ecosystem?: EcosystemDeskView;
  readonly coopPatronage?: CoopPatronageView;
}

/** One dead-stock disposal row: deadline, progress and next verb. */
export interface DisposalRowView {
  readonly herdId: string;
  readonly deathDay?: number;
  readonly deadlineHours?: number;
  readonly disposed?: boolean;
  readonly daysSinceDeath?: number;
  readonly enablingTool?: string;
}

/**
 * Honey sale gate as the engine publishes it. Every member is optional so an
 * absent engine value stays absent instead of reading as a zero or a false.
 */
export interface HoneySaleView {
  readonly saleBlocked?: boolean;
  readonly buyerPremiumPct?: number;
  readonly grade?: string;
  readonly moisturePct?: number;
  readonly priceMultiplier?: number;
  /** Engine grading issues behind the honey grade. */
  readonly issues?: readonly string[];
  /** Extraction and storage capacity gates for the harvestable honey. */
  readonly extractionCapacityKg?: number;
  readonly storageCapacityKg?: number;
  readonly harvestableKg?: number;
  readonly extractionBinding?: boolean;
  readonly storageBinding?: boolean;
  /** Default buyer channel cap, in pounds, per sale without a contract. */
  readonly buyerChannelCapacityLb?: number;
  /** Engine note naming which capacity binds first. */
  readonly capacityNote?: string;
}

/** Metered energy export and the engine credit quote. */
export interface EnergyExportView {
  readonly exportMeterKwh: number;
  readonly tariffCentsPerKwh: number;
  readonly creditCents: number;
  /** Share of generation routed to the grid, as a percent. */
  readonly exportSharePct?: number;
  readonly digesterAnnualRevenueCents: number;
  readonly enablingTool: string;
}

/** Co-op patronage due and the taxable-income basis it is computed on. */
export interface CoopPatronageView {
  readonly cashPatronageCents: number;
  readonly taxableIncomeCents: number;
  readonly lastPatronageYearIndex: number | null;
  readonly enablingTool: string;
}

export interface StorageStructureView {
  readonly id: string;
  readonly name: string;
  readonly capacity: number;
  readonly capacityUnit: string;
  readonly used: number;
  readonly free: number;
  readonly condition: number;
  /** Lots currently assigned to this bin, by engine lot id. */
  readonly lotIds?: readonly string[];
  readonly riskSummary?: {
    readonly heating: boolean;
    readonly sampleGradeSuspected: boolean;
    readonly wetHolding: boolean;
  };
  /** Engine verdict assembled from the risk summary, condition and storm damage. */
  readonly status?: 'healthy' | 'watch' | 'heating' | 'failed';
  readonly stormDamagePct?: number;
  readonly floodProtected?: boolean;
  readonly prepFreshDaysRemaining?: number;
  /** Annual inspection day from the linked infrastructure asset. */
  readonly inspectionDueDay?: number;
  /** True once the clock reaches the inspection due day this crop year. */
  readonly inspectionDue?: boolean;
  readonly enablingTool: string;
}

export interface StorageLotView {
  readonly lotId: string;
  readonly productId: string;
  readonly quantity: number;
  readonly unit: string;
  /** Absent for a held produce lot, which lives in cool holding, not a bin. */
  readonly storageStructureId?: string;
  readonly moisturePct?: number | null;
  /** Crop-safe storage moisture band from the catalog handling profile. */
  readonly safeStorageMoistureMinPct?: number;
  readonly safeStorageMoistureMaxPct?: number;
  readonly grade?: string | null;
  readonly storability?: number;
  /** Days the lot has spent curing, from the engine's storage clock. */
  readonly curingDays?: number;
  readonly storageLossPct?: number;
  readonly holdingTempC?: number;
  readonly holdingRhPct?: number;
  readonly ventilationOn?: boolean;
  readonly elapsedHoldingDays?: number;
  readonly holdingWindowDays?: number;
  readonly holdingWindowExceeded?: boolean;
  readonly wetHoldingHours?: number;
  readonly wetHoldingLimitHours?: number | null;
  readonly mycotoxinRiskIndex?: number;
  readonly sampleGradeSuspected?: boolean;
  readonly siloHeatingRisk?: boolean;
  /** Engine gate actually applied to this lot: true for oilseed lots. */
  readonly oilseed?: boolean;
  /** Thresholds of the silo-heating gate the engine applied to this lot. */
  readonly siloHeatingThresholds?: {
    readonly moisturePctAbove: number;
    readonly temperatureCAbove: number;
    readonly holdingHoursAbove: number;
  };
  /** Grain temperature the engine scored; absent when no lot probe exists. */
  readonly grainTemperatureC?: number;
  /** Stored-day clock that starts the wet-holding timer. */
  readonly storedYearIndex?: number;
  readonly storedDay?: number;
  /** Bin-entry grain humidity read, used by the aeration equilibrium gate. */
  readonly grainHumidityPct?: number;
  readonly aerationEquilibriumTargetPct?: number;
  readonly aerationAirTemperatureC?: number;
  /** Equilibrium grain moisture for the last aeration air (engine model). */
  readonly aerationAirEquilibriumPct?: number;
  readonly aerationRelativeHumidityPct?: number;
  readonly aerationFanHoursUsedToday?: number;
  /** Harvest-stamped Fusarium/DON risk carried on the lot. */
  readonly donRiskPct?: number;
  readonly fusariumRejected?: boolean;
  /** Persisted clamp condition for root lots (e.g. protected). */
  readonly clampCondition?: string;
  /** True when the lot carries a provisional fruit-lot valuation. */
  readonly provisional?: boolean;
  readonly provisionalConstantId?: string;
  readonly provisionalHaircutPct?: number;
  readonly provisionalUnhaircutValueCents?: number;
  /** Collateral lien state the lender carries against this lot. */
  readonly pledged?: boolean;
  readonly payoffReady?: boolean;
  readonly lienReleased?: boolean;
  /** Drying heat-damage haircut share stamped by the last dry batch. */
  readonly heatDamageShare?: number;
  readonly heatDamageAppliedShare?: number;
  readonly heatDamageTempC?: number;
  readonly heatDamageMoisturePct?: number;
  readonly flowerGrade?: string | null;
  readonly vaseLifeDaysRemaining?: number | null;
  readonly initialVaseLifeDays?: number | null;
  readonly turgorPct?: number | null;
  readonly damagePct?: number | null;
  readonly stemLengthCm?: number | null;
  readonly bloomCount?: number | null;
  readonly flowerUnit?: string;
  /** Per-day vase-life decay rate and holding penalties from the engine. */
  readonly flowerDecayPerDay?: number;
  readonly flowerTemperaturePenalty?: number;
  readonly flowerHumidityPenalty?: number;
  /** True when the lot is held without serviceable cooling. */
  readonly flowerWarmHold?: boolean;
  /** Engine spoilage multiplier for a lot held in a failed cooler. */
  readonly spoilageFactor?: number;
  /** Grade the next night pass would settle at these holding conditions. */
  readonly flowerNextGrade?: string;
  readonly flowerNextGradeReason?: string;
  /** Bounded monotonic vase-life curve from the engine's decay math. */
  readonly flowerVaseLifeCurve?: readonly {
    readonly inDays: number;
    readonly remainingVaseLifeDays: number;
    readonly grade: string;
  }[];
  /** Zone provenance from a zoned harvest; absent on whole-field lots. */
  readonly fieldId?: string;
  readonly zoneId?: string;
  readonly cutNumber?: number;
  /** True while the persisted lot carries a quarantine flag. */
  readonly quarantined?: boolean;
  /** Engine-published reason the lot is held, when one is known. */
  readonly holdReason?: string;
  readonly elapsedHoldingHours?: number;
  readonly projectedLossPct?: number;
  readonly projectedGrade?: string | null;
  readonly daysStored?: number;
  readonly storageSensitive?: boolean;
  readonly projectedGrade30d?: string | null;
  readonly holdingConditionSource?: 'recorded' | 'ambient';
  readonly wetHoursPricedLastNight?: number;
  readonly nextDaySpoilagePct?: number;
  readonly stagedOutdoor?: boolean;
  readonly coverState?: 'covered' | 'uncovered' | 'in_storage';
  readonly verminControlState?: 'controlled' | 'uncontrolled' | 'in_storage';
  readonly coverMultiplier?: number;
  readonly verminMultiplier?: number;
  readonly weatherLossMultiplier?: number;
  readonly openAirLossNextNightBu?: number;
  readonly nextNightExposureBu?: number;
  readonly nextNightExposurePct?: number;
  readonly inCart?: boolean;
  readonly nightsStaged?: number;
  readonly stagedSinceYearIndex?: number;
  readonly stagedSinceDay?: number;
  readonly enablingTool?: string;
}

export interface StorageAlertView {
  readonly id: string;
  readonly code: string;
  readonly message: string;
  readonly enablingTool: string;
}

export interface StorageDeskView {
  readonly active: boolean;
  readonly structures: readonly StorageStructureView[];
  readonly lots: readonly StorageLotView[];
  readonly alerts?: readonly StorageAlertView[];
  readonly note?: string;
  /** Root-crop clamp clocks: persisted lot quality plus days held. */
  readonly rootLots?: readonly RootLotQualityView[];
  /** Root lots past the clamp window, from the engine's own alert rows. */
  readonly clampAlerts?: readonly ClampOverrunView[];
  /** Root lots past their catalog holding window, as the engine alerts them. */
  readonly rootHoldingAlerts?: readonly RootHoldingAlertView[];
  /** Produce lots past their catalog cool window, as the engine alerts them. */
  readonly produceHoldingAlerts?: readonly RootHoldingAlertView[];
  /** Overnight root-clamp frost exposure and the engine's protection verdict. */
  readonly rootFrostRisk?: readonly RootFrostRiskView[];
  /** Per-lot moisture/condition read, bounded to the first rows. */
  readonly condition?: StorageConditionView;
  /** Persisted grain dryer asset and its service state, when one exists. */
  readonly dryer?: DryerAssetView;
  /** Persisted drying batch queue, oldest first, from the engine. */
  readonly dryingBatches?: readonly DryingBatchView[];
  /** Per-lot engine drying gate: safe band, one-pass limit and estimate. */
  readonly drying?: readonly StorageDryingLotView[];
  /** State-derived confined-space checklist for entering a bin. */
  readonly binEntrySafety?: BinEntrySafetyView;
}

/** Confined-space prerequisites resolved from persisted state, never a claim. */
export interface BinEntrySafetyView {
  readonly oxygenPct: number;
  readonly safeOxygenPct: number;
  readonly oxygenSource: string;
  readonly crustedGrain: boolean;
  readonly harnessUsed: boolean;
  readonly standbyObserver: boolean;
  readonly harnessSource: string;
  readonly observerSource: string;
}

/** One persisted drying batch in the dryer queue. */
export interface DryingBatchView {
  readonly position: number;
  readonly batchId: string;
  readonly lotId: string;
  readonly status: 'queued' | 'drying' | 'finished';
  readonly startMoisturePct: number;
  readonly targetMoisturePct: number;
  readonly hours: number;
  readonly fuelUsedL: number;
}

/**
 * One grain lot's engine drying gate. Every value comes from the catalog
 * handling profile or `estimateDrying`; the desk never re-derives a rate.
 */
export interface StorageDryingLotView {
  readonly lotId: string;
  readonly productId: string;
  readonly moisturePct: number;
  readonly quantityBu: number;
  /** Lower edge of the crop-safe moisture band (the engine default target). */
  readonly safeMinPct: number;
  /** Upper edge of the crop-safe moisture band. */
  readonly safeMaxPct: number;
  /** Moisture the engine targets when a dry call omits a target. */
  readonly targetMoisturePct: number;
  /** Moisture points above the safe band, never negative. */
  readonly moisturePointsToSafePct: number;
  /** Bushels out after the engine shrink at the default target. */
  readonly outputQuantityBu?: number;
  /** Bushels lost to shrink (in minus out). */
  readonly shrinkBushels?: number;
  /** Engine-estimated drying fuel in litres at the default target. */
  readonly fuelLitres?: number;
  /** Engine-estimated drying fuel cost in cents at the delivered-fuel price. */
  readonly fuelCostCents?: number;
  /** Midpoint catalog drying fee in cents per bushel per point. */
  readonly rateCentsPerBu: number;
  /** Engine-estimated drying cost at the default target. */
  readonly costCents: number;
  /** Engine-estimated dryer hours at the published throughput. */
  readonly hours: number;
  /** Engine-estimated fuel burn in gallons at the default target. */
  readonly fuelGallons: number;
  /** Calibrated dryer fuel rate in gallons per bushel per moisture point. */
  readonly fuelGallonsPerPoint: number;
  /** Engine ceiling on bushels accepted by a single drying call. */
  readonly maxBushelsPerPass: number;
  /** Hours the per-call bushel ceiling allows at the published throughput. */
  readonly maxHoursPerPass: number;
  readonly capacityBuPerHour: number;
  readonly enablingTool: string;
}

/** One inventory lot's moisture and condition as the storage audit reads it. */
export interface StorageConditionLotView {
  readonly lotId: string;
  readonly moisturePct: number | null;
  readonly condition: string | null;
}

/** Stored-lot condition audit with the count of lots carrying no condition. */
export interface StorageConditionView {
  readonly lots: readonly StorageConditionLotView[];
  readonly unconditionedCount: number;
  readonly enablingTool: string;
  readonly truncated?: boolean;
}

/** One root lot held past its catalog short-term holding window. */
export interface RootHoldingAlertView {
  readonly id: string;
  readonly message: string;
  readonly severity: string;
  readonly enablingTool: string;
  readonly code?: string;
}

/** One root lot's overnight clamp frost exposure, from the engine preview. */
export interface RootFrostRiskView {
  readonly lotId: string;
  readonly cropId: string;
  readonly tMinC: number;
  readonly thresholdC: number;
  readonly exposurePct: number;
  readonly frostProtected: boolean;
  readonly alert?: {
    readonly code: string;
    readonly severity: string;
    readonly message: string;
    readonly enablingTool?: string;
  };
}

/** One root-crop lot's persisted clamp quality and live clamp clock. */
export interface RootLotQualityView {
  readonly id: string;
  readonly cropId: string;
  readonly sugarPct?: number;
  readonly tarePct?: number;
  readonly grade?: string;
  /** Days held in the clamp, measured by the engine clock. */
  readonly clampDays: number;
  /** Booked clamp window in days, when storage recorded one. */
  readonly clampHoldDays?: number;
  readonly frostProtected: boolean;
  readonly storageLossPct: number;
  readonly enablingTool?: string;
}

/** One root lot held past its clamp window, as the engine alert names it. */
export interface ClampOverrunView {
  readonly id: string;
  readonly severity: string;
  readonly message: string;
  readonly code: string;
  readonly clampDays: number;
  readonly enablingTool?: string;
}

/** One week of contractor capacity and its quoted rate. */
export interface ContractorWeekQuoteView {
  readonly weekIndex: number;
  /** Absent when the engine did not publish a capacity figure for the week. */
  readonly remainingCapacityPct?: number;
  /** Absent when no rate was quoted for the week. */
  readonly quotedRateCents?: number;
  /**
   * Members the engine did not publish, named so the client prints
   * "not published" instead of reading the numeric fallback as a real value.
   */
  readonly notPublished?: readonly string[];
  readonly poolCrewDays?: number;
  readonly bookedCrewDays?: number;
  readonly availableCrewDays?: number;
  /** Unadjusted market rate for the service, before the scarcity curve. */
  readonly baseRateCents?: number;
}

export interface ContractorServiceQuoteView {
  readonly firstWeek: number;
  readonly weeks: readonly ContractorWeekQuoteView[];
  readonly nextWeekWithCapacity?: number | null;
  readonly nextAvailableWeek?: number | null;
  /** Week of peak seasonal demand for this service, from the engine. */
  readonly peakWeek?: number;
  readonly nextAction: string;
  /** Day the engine built this quote strip; the wizard compares for staleness. */
  readonly quotedOnDay?: number;
}

export interface ContractorBookingView {
  readonly id: string;
  readonly kind: string;
  readonly dueDay: number;
  readonly dueYearIndex: number;
  readonly amountCents: number | null;
  readonly service?: string | null;
  readonly fieldId?: string | null;
  readonly weekIndex?: number;
  readonly crewDays?: number;
  readonly lockedCostCents?: number;
  readonly ratePerAcre?: number | null;
  readonly quotedRatePerAcre?: number | null;
  readonly status?: string;
  readonly remainingCapacityPct?: number;
  readonly cancellationPenaltyCents?: number;
  readonly enablingApplied?: boolean;
  /** Crop stage of the booked field when the engine recorded the booking. */
  readonly standStage?: string | null;
  /** Tool that unblocks the booking now, when the engine names one. */
  readonly enablingTool?: string | null;
  /** The next tool after a recorded-only hire, e.g. haul_load. */
  readonly nextEnablingTool?: string | null;
  /** True when the hire records cost and crew-days but moves no grain. */
  readonly recordedOnly?: boolean;
  /** Standing posted to the contractor when this booking settles intact. */
  readonly standingOnSettle?: number;
  /** Standing lost by the contractor when this booking is cancelled or lapses. */
  readonly standingOnCancel?: number;
}

export interface ContractorDeskView {
  readonly bookings: readonly ContractorBookingView[];
  readonly quotes?: {
    readonly spraying?: ContractorServiceQuoteView;
    readonly combineHarvest?: ContractorServiceQuoteView;
    readonly till?: ContractorServiceQuoteView;
    readonly drill?: ContractorServiceQuoteView;
    readonly plant?: ContractorServiceQuoteView;
    readonly hauling?: ContractorServiceQuoteView;
    readonly tiling?: ContractorServiceQuoteView;
    readonly baling?: ContractorServiceQuoteView;
    readonly trucking?: ContractorServiceQuoteView;
  };
  readonly contractorScore?: number;
  readonly contractorBand?: string;
  /** Published 0.8-1.2x pool multiplier for the standing score. */
  readonly contractorAllocationFactor?: number;
  readonly bookingsRemainingCapacityPct?: number;
  readonly npcContractorCapacityPct: number;
}

/** One outstanding emergency micro-loan in the finance desk projection. */
export interface EmergencyLoanDeskView {
  readonly id: string;
  readonly principalCents?: number;
  readonly balanceCents?: number;
  readonly accruedChargeCents?: number;
  readonly dueYearIndex?: number;
  readonly dueDay?: number;
  readonly nextChargeYearIndex?: number;
  readonly nextChargeDay?: number;
  /** Interest the next charge period adds to the balance, cents. */
  readonly nextChargeCents?: number;
  readonly defaulted?: boolean;
}

/** Emergency micro-credit terms and loans in the finance desk projection. */
export interface EmergencyLoanDeskSlice {
  readonly capCents?: number;
  readonly periodRatePct?: number;
  readonly periodDays?: number;
  readonly annualEquivalentPct?: number;
  readonly annualEquivalentBps?: number;
  readonly distressReason?: string | null;
  readonly negativeCashDays?: number;
  readonly distressFeeThresholdDays?: number;
  readonly distressFeeCents?: number;
  readonly distressFeePosted?: boolean;
  readonly openLoans?: readonly EmergencyLoanDeskView[];
  readonly defaultReceipt?: {
    readonly loanId: string;
    readonly outstandingCents: number;
    readonly lenderStanding: number;
    readonly creditRating: string;
    readonly enablingTool: string;
  };
}

/** One category of information spending itemised from the ledger. */
export interface InformationFeeView {
  readonly category: 'subscription' | 'visit';
  /** Subscription or advice-source id the posting named. */
  readonly label: string;
  readonly totalCents: number;
  readonly entries: number;
  readonly lastDay?: number;
}

/** Read-only credit rate build the Finance desk can show without a tool call. */
export interface CreditBuildView {
  readonly primePct: number;
  readonly rateBps: number;
  readonly rating: 'A' | 'B' | 'C' | 'D';
  readonly product: string;
  readonly denialOnRecord: boolean;
  readonly standingScore: number;
  readonly standingFactor: number;
  /** Day the operating line rolls over. */
  readonly rolloverDay: number;
}

/** One NAV bucket priced on the holding mark and the forced-sale basis. */
export interface LiquidationBucketView {
  readonly bucket: string;
  readonly holdingCents: number;
  readonly forcedCents: number;
  /** Holding minus forced; the haircut the bucket would take. */
  readonly haircutCents: number;
}

/** Forced-sale haircut behind the holding NAV, bucket by bucket. */
export interface LiquidationView {
  readonly holdingTotalCents: number;
  readonly forcedTotalCents: number;
  readonly haircutCents: number;
  readonly buckets: readonly LiquidationBucketView[];
}

/** Finance desk projection: ledger balances plus the emergency loan slice. */
export interface FinanceDeskView {
  readonly cashCents?: number;
  readonly debtCents?: number;
  readonly operatingLineCents?: number;
  readonly navCents?: number;
  /** Total outstanding term-loan balance (principal plus capitalized interest). */
  readonly termLoanBalanceCents?: number;
  /** Earliest outstanding term-loan maturity, when a loan exists. */
  readonly termLoanNextDue?: {
    readonly loanId: string;
    readonly dueYearIndex: number;
    readonly dueDay: number;
    readonly balanceCents: number;
  };
  /** Environmental quality book NAV components, including the residue bucket. */
  readonly environmentalQuality?: {
    readonly structureConditionCents?: number;
    readonly soilQualityCents?: number;
    readonly standingCents?: number;
    readonly honeyGradeCents?: number;
    readonly residueComplianceCents?: number;
    readonly residueNavCapCents?: number;
    readonly residueNavPassCreditCents?: number;
    readonly residueNavFailWriteDownCents?: number;
    readonly totalCents?: number;
    readonly [key: string]: unknown;
  };
  /** Scoring policy identity the run's NAV and verification bind to. */
  readonly scoringPolicy?: {
    readonly version: string;
    readonly hash: string;
  };
  readonly emergencyLoan?: EmergencyLoanDeskSlice;
  /**
   * Subscription and advice-visit spending itemised from persisted ledger
   * postings, so the balance sheet can split the debits it already paid.
   */
  readonly informationFees?: readonly InformationFeeView[];
  /** Prime, rate, rating and lender standing behind the operating line. */
  readonly creditBuild?: CreditBuildView;
  /** Holding NAV beside the forced-sale basis and the haircut per bucket. */
  readonly liquidation?: LiquidationView;
  /**
   * Payables-only wall over the engine's obligation window, sorted by due
   * day so the most urgent item is never truncated. Absent when nothing is
   * payable inside the horizon.
   */
  readonly payables?: PayableWallView;
  /**
   * Season ancillary (off-farm wage and custom work) income against the
   * engine's published season ceiling. Derived once from engine state so the
   * desk never reconstructs a share. Absent when the farm tracks no
   * ancillary income.
   */
  readonly ancillaryIncome?: AncillaryIncomeView;
}

/**
 * Season ancillary income against the engine's season ceiling. Every figure
 * is derived from the persisted ancillary income bucket; `atCap` is the
 * engine's own dominance guard, never a client comparison.
 */
export interface AncillaryIncomeView {
  readonly seasonIncomeCents: number;
  readonly seasonCapCents: number;
  readonly remainingCents: number;
  /** Season income as a percent of the ceiling, rounded to one decimal. */
  readonly sharePct: number;
  /** True when the season ceiling is reached and no further income pays. */
  readonly atCap: boolean;
}

/** One known cash obligation inside the engine's payable horizon. */
export interface PayableWallItemView {
  readonly id: string;
  readonly kind: string;
  readonly label: string;
  readonly dueYearIndex: number;
  readonly dueDay: number;
  /** Days from today to the due date; negative when already past due. */
  readonly daysUntil: number;
  readonly amountCents: number;
  readonly overdue: boolean;
  /** True days past due, never floored at a display threshold. */
  readonly overdueDays: number;
  readonly severity: 'overdue' | 'high' | 'medium' | 'low';
}

/**
 * The engine's payable wall: dated obligations against the cash on hand that
 * must cover them. Every row comes from the engine's obligation builder;
 * nothing is reconstructed or netted here.
 */
export interface PayableWallView {
  readonly horizonDays: number;
  readonly asOfYearIndex: number;
  readonly asOfDay: number;
  readonly items: readonly PayableWallItemView[];
  readonly totalCents: number;
  readonly overdueCents: number;
  /** Cash on hand the wall is measured against. */
  readonly cashCents?: number;
  /** Positive when the wall exceeds cash on hand. */
  readonly shortfallCents?: number;
  /** Total rows before the desk array cap was applied. */
  readonly totalItems?: number;
  readonly truncated?: boolean;
}

/** One enterprise's planned acres in the filed whole-farm plan. */
export interface FarmPlanAcreageView {
  readonly enterpriseId: string;
  readonly acres: number;
}

/**
 * Year-boundary carry-over as the engine publishes it: paused orders with
 * their clocks and the lifecycle ages that outlive a crop year. Sections the
 * engine does not publish stay absent rather than being flattened to zero.
 */
export interface CarryoverView {
  readonly yearIndex: number;
  readonly day: number;
  readonly orders: readonly CarryoverOrderView[];
  readonly lifecycleAges?: readonly CarryoverLifecycleAgeView[];
  /** Orders the engine reported before the desk array cap was applied. */
  readonly totalOrders?: number;
  /** Orders visible in this slice. */
  readonly shownOrders?: number;
  /** True when totalOrders exceeds the published slice. */
  readonly truncated?: boolean;
}

export interface CarryoverOrderView {
  readonly id: string;
  readonly status: string;
  readonly pausedDays: number;
  readonly machineHoldRemainingDays: number;
  readonly overdueDays: number;
  readonly overdueBumps: number;
  readonly bumpCap: number;
  readonly autoCancelDays: number;
  readonly windowOpen: boolean;
  /** Operation the paused order carries, from the engine work order. */
  readonly operation?: string;
  /** Machine bound to the order, when one is held. */
  readonly machineId?: string | null;
  /** Persisted pause reason so the rail can explain the hold. */
  readonly pausedReason?: string | null;
  /** Crop-year day the order was paused, for the fallback age label. */
  readonly pausedDay?: number | null;
  readonly pausedYearIndex?: number | null;
  /** Tool that resumes or explains the paused order. */
  readonly nextEnablingTool?: string;
}

export interface CarryoverLifecycleAgeView {
  readonly kind: string;
  readonly status: string;
  readonly sinceYearIndex: number;
  readonly sinceDay: number;
  readonly ageDays: number;
}

/**
 * The whole-farm plan filed for the current year. Every number is the plan
 * record the engine stores; the desk never re-budgets it. Absent when no plan
 * is filed for the year.
 */
export interface FarmPlanDeskView {
  readonly id: string;
  readonly yearIndex: number;
  readonly filedYearIndex: number;
  readonly filedDay: number;
  readonly plannedRevenueCents: number;
  readonly plannedExpenseCents: number;
  readonly capitalIntentCents: number;
  readonly acreageByEnterprise: readonly FarmPlanAcreageView[];
  /** Monotonic revision within the crop year; absent on the original filing. */
  readonly revision?: number;
  /** Id of the plan this amendment replaces. */
  readonly supersedes?: string;
  readonly note?: string;
  /** Tool that reads the plan and its variance; the engine names none. */
  readonly enablingTool: string;
  readonly varianceEnablingTool: string;
  /** Active enterprise domains from the observation, for the plan join. */
  readonly activeDomains?: readonly string[];
  /** Realised ledger figures for the plan year, from the engine variance. */
  readonly actualRevenueCents?: number;
  readonly actualExpenseCents?: number;
  readonly revenueVarianceCents?: number;
  readonly expenseVarianceCents?: number;
  readonly marginVarianceCents?: number;
  /** Payable wall over the engine's 30-day obligation window. */
  readonly upcomingObligationCents?: number;
  readonly equityCents?: number;
}

/** One chart-of-accounts row in the trial balance. */
export interface TrialBalanceRowView {
  readonly accountId: string;
  readonly type: 'asset' | 'liability' | 'equity' | 'income' | 'expense';
  readonly balanceCents: number;
}

/** One journal entry side in a ledger posting. */
export interface LedgerPostingEntryView {
  readonly accountId: string;
  readonly direction: 'debit' | 'credit';
  readonly amountCents: number;
}

/** One balanced ledger posting, as the engine journal stores it. */
export interface LedgerPostingView {
  readonly id: string;
  readonly memo: string;
  readonly day: number;
  readonly phase: string;
  readonly tick: number;
  readonly entries: readonly LedgerPostingEntryView[];
  /** Cash-account movement of this posting (debits minus credits). */
  readonly cashDeltaCents?: number;
  /** Cash-account balance immediately before and after the posting. */
  readonly cashBeforeCents?: number;
  readonly cashAfterCents?: number;
}

/**
 * Money tab projection: the engine's trial balance and the newest journal
 * postings, beside the cash account balance and cash on hand so a difference
 * is visible instead of hidden. Nothing here is recomputed by the caller.
 */
export interface LedgerDeskView {
  readonly trialBalance: readonly TrialBalanceRowView[];
  readonly postings: readonly LedgerPostingView[];
  readonly postingTotal: number;
  readonly cashAccountCents: number;
  readonly cashOnHandCents: number;
  readonly closed: boolean;
  readonly closedAtTick?: number;
  /** Clock the cash comparison was read at; the difference is recomputed there. */
  readonly asOfDay: number;
  readonly asOfTick: number;
  /** Engine bankruptcy reason for the current state; null means solvent. */
  readonly bankruptcyReason: string | null;
}

/** One pledged lot as the lender shelf reads it. */
export interface PledgedLotView {
  readonly lotId: string;
  readonly valueCents: number;
  readonly warehouseReceipt: boolean;
  readonly payoffReady: boolean;
  readonly lienReleased: boolean;
  /** Product identity joined from the persisted inventory lot. */
  readonly productId?: string;
  readonly quantity?: number;
  readonly unit?: string;
}

/** One lender covenant as the engine evaluated it, observed against threshold. */
export interface LenderCovenantView {
  readonly covenant: string;
  readonly breached: boolean;
  readonly observed: number;
  readonly threshold: number;
  /** Signed passing margin (positive = within the covenant); absent when non-finite. */
  readonly headroom?: number;
  /** Engine verdict: breach, watch (thin margin) or ok. */
  readonly status?: 'breach' | 'watch' | 'ok';
}

/**
 * The story behind the enforcement badge: which breach or default triggered
 * it, what the lender charges to waive it, the cure deadline and the tools
 * that pay the debt down or file the missing package.
 */
export interface LenderEnforcementView {
  readonly active: boolean;
  /** Breach names and defaults that put the farm under enforcement. */
  readonly reasons: readonly string[];
  /** Day an uncured breach defaults the line, when the engine has set one. */
  readonly cureByDay?: number;
  /** Waiver fee the lender charges for the current breach set. */
  readonly waiverFeeCents?: number;
  /** Spread step-up in percentage points applied after the breach. */
  readonly rateStepUpPts?: number;
  /** Term loan the engine records as defaulted, when one exists. */
  readonly defaultedLoanId?: string;
  /** True when the operating line did not roll at the due day and is frozen. */
  readonly lineFrozen?: boolean;
  /** Tools that cure the breach or exit enforcement. */
  readonly cureTools?: readonly string[];
}

/**
 * Lender desk projection: pledged collateral, borrowing base, covenant
 * review and the tools that move each item. Values are engine truth; the
 * shelf never recomputes advance or payoff.
 */
export interface LenderDeskView {
  readonly pledgedCollateralIds: readonly string[];
  readonly payoffReadyIds: readonly string[];
  readonly releasedLienIds: readonly string[];
  readonly pledgedLots: readonly PledgedLotView[];
  readonly receiptedGrainCents: number;
  readonly advanceCents: number;
  /** Advance rate applied to pledged collateral, percent of value. */
  readonly advancePct?: number;
  readonly enforcementActive: boolean;
  readonly nextCovenantCheckDay: number;
  /** Engine-evaluated covenant tests with observed and threshold figures. */
  readonly covenants?: readonly LenderCovenantView[];
  /** Reasons, remedy and cure path behind the enforcement badge. */
  readonly enforcement?: LenderEnforcementView;
  /** Required review documents not yet on file for this crop year. */
  readonly missingPackageDocuments?: readonly string[];
  /** Operating-loan review window and the day the line comes due. */
  readonly reviewWindow?: {
    readonly open: boolean;
    readonly openDay: number;
    readonly closeDay: number;
    readonly operatingLineDueDay: number;
  };
  /** Days after the covenant check before an uncured breach defaults the line. */
  readonly cureWindowDays?: number;
  /** Counterparty band derived from covenants, package completeness and rating. */
  readonly standingBand?: 'STRONG' | 'STABLE' | 'WATCH' | 'RESTRICTED';
  readonly rating?: 'A' | 'B' | 'C' | 'D';
  readonly openBreaches?: number;
  /** Open covenant-breach names for the current crop year. */
  readonly openBreachCovenants?: readonly string[];
  /** Days until the operating line comes due. */
  readonly operatingLineDaysRemaining?: number;
  /** Undrawn operating-line credit, from the lender schedule. */
  readonly operatingLineHeadroomCents?: number;
  readonly packageComplete?: boolean;
  readonly enablingTool?: string;
  readonly payoffEnablingTool?: string;
}

/**
 * Tax slice for the year to date: income, tax due, prepaid and balance, plus
 * whether the return and extension are on file. The engine owns the numbers;
 * the desk never estimates a tax liability.
 */
/**
 * One crop-insurance policy with the factors behind its published guarantee.
 * Every figure is the persisted policy; the guarantee is the engine formula.
 */
export interface InsurancePolicyView {
  readonly policyId: string;
  readonly cropId?: string;
  readonly status: 'active' | 'cancelled';
  /** True when the policy covers the current crop day. */
  readonly covering: boolean;
  readonly coverageLevel: number;
  readonly unitStructure: 'basic' | 'enterprise';
  readonly fields: readonly string[];
  readonly insuredAcres: number;
  /** Planted acres the FSA evidence reports for the policy's crop this year. */
  readonly plantedAcres?: number;
  readonly aph: number;
  readonly projectedPriceCents: number;
  /** Guarantee per acre and for the whole policy, from the engine formula. */
  readonly guaranteeCentsPerAcre: number;
  readonly guaranteeCents: number;
  readonly premiumCents: number;
  readonly subsidyPct: number;
  readonly salesClosingDay: number;
  readonly acreageReportDay: number;
  readonly premiumDueDay: number;
  readonly coverageYearIndex?: number;
  readonly coverageStartDay?: number;
  readonly settledYear?: number;
  readonly settledCents?: number;
  readonly claimReportedDay?: number;
  readonly claimLossDay?: number;
  readonly claimYearIndex?: number;
  readonly claimNoticeMet?: boolean;
  readonly claimTimelinessReason?: string;
  readonly claimDocumentsComplete?: boolean;
  readonly adjusterHoldUntilDay?: number;
  readonly aphHistoryYears?: number;
  /** Published APH averaging window: fewer years are filled with the replacement yield. */
  readonly aphHistoryMinimumYears?: number;
  readonly aphHistoryMaximumYears?: number;
  readonly dec10CutoffDay?: number;
  readonly finalPlantingDay?: number;
  /** Harvest-price basis the year-end indemnity replaces at settlement. */
  readonly harvestPriceCentsPerBu?: number;
  readonly premiumBilledYearIndex?: number;
}

/** Insurance desk: every policy with its guarantee factors and totals. */
/** One persisted prevented-planting claim: event, policy and settlement state. */
export interface PreventedPlantingClaimView {
  readonly claimKey: string;
  readonly policyId: string;
  readonly eventId: string;
  readonly yearIndex: number;
  readonly claimedAcres?: number;
  readonly paid: boolean;
}

export interface InsuranceDeskView {
  readonly policies: readonly InsurancePolicyView[];
  readonly totalGuaranteeCents: number;
  readonly totalPremiumCents: number;
  readonly coveringPolicies: number;
  /** Appeal window and what an accepted appeal restores. */
  readonly appealPolicy?: {
    readonly windowDays: number;
    readonly windowStarts: string;
    readonly restores: readonly string[];
    readonly doesNotRestore: readonly string[];
    readonly requires: readonly string[];
    readonly paysAs: string;
  };
  /** Catalog events that can support a prevented-planting claim. */
  readonly preventedPlantingEvents?: readonly string[];
  /** Persisted prevented-planting claims with their event and settlement state. */
  readonly preventedPlantingClaims?: readonly PreventedPlantingClaimView[];
  /** Share of the guarantee a prevented-planting claim pays, by crop. */
  readonly preventedPlantingFactors?: readonly {
    readonly cropId: string;
    readonly factor: number;
  }[];
  /** RMA producer premium table by crop and coverage level (cents/acre). */
  readonly premiumTable?: readonly {
    readonly cropId: string;
    readonly coverageLevel: number;
    readonly premiumCentsPerAcre: number;
  }[];
  /** Provisional adjuster hold after a reported crop loss, in days. */
  readonly adjusterHoldDays?: number;
  /** Engine claim-notice window after the loss, in days. */
  readonly claimNoticeDays?: number;
  /** Engine claim-notice window after the loss, in hours. */
  readonly claimNoticeHours?: number;
  /** Hours left in the claim-notice window for a reported loss. */
  readonly claimNoticeHoursLeft?: number;
  readonly enablingTool?: string;
}

/** One FSA crop row: base acres, APH yield and filed-vs-planted evidence. */
export interface FsaCropView {
  readonly crop: string;
  readonly election: 'ARC' | 'PLC' | null;
  readonly enrolled: boolean;
  readonly eligible: boolean;
  readonly documentsComplete: boolean;
  readonly baseAcres: number;
  readonly aphYield: number;
  readonly plantedAcres: number;
  readonly plantedSource: string;
  readonly filedAcres: number | null;
  readonly paymentCents: number;
}

/** FSA base acres, APH and planted/filed evidence for the Programs desk. */
export interface FsaDeskView {
  readonly crops: readonly FsaCropView[];
  readonly signupWindowOpen: boolean;
  readonly enablingTool: string;
}

export interface TaxDeskView {
  /** Absent when the engine did not publish the figure; never coerced to zero. */
  readonly incomeCents?: number;
  readonly taxDueCents?: number;
  readonly prepaidCents?: number;
  readonly balanceDueCents?: number;
  /** Overpayment the engine would refund; published formula, not an estimate. */
  readonly refundCents?: number;
  readonly filedThisYear: boolean;
  readonly extensionThisYear: boolean;
  /** Section 179 / bonus / MACRS election state the engine computed. */
  readonly election?: {
    readonly eligibleSpendCents: number;
    readonly expensingLimitCents: number;
    readonly expensingDeductionCents: number;
    readonly assetClass: string;
    readonly usefulLifeYears: number;
    readonly bonusDepreciationPct: number;
    readonly depreciationCents: number;
    readonly prepaidInputCapCents: number;
    readonly agAssessmentCentsPerAcre: number;
    readonly qualifiedFarmer: boolean;
  };
  /** Owned-land property tax: assessment, installments and paid state. */
  readonly propertyTax?: {
    readonly ownedAcres: number;
    readonly parcelIds: readonly string[];
    readonly assessmentCentsPerAcre: number;
    readonly accruedCents: number;
    readonly installmentsPaid: number;
    readonly installmentCount: number;
    readonly firstInstallmentCents: number;
    readonly secondInstallmentCents: number;
    readonly paidCents: number;
    readonly unpaidCents: number;
    readonly status: string;
  };
}

/** A dated marker the labour pass recorded. */
export interface LabourNightView {
  readonly yearIndex: number;
  readonly day: number;
}

/**
 * Employer slice: posted labour penalties, unfiled filing markers and the
 * labour reserve. It is read-only engine disclosure, never a recomputation
 * of a penalty.
 */
/** One unfiled labour form with its dated obligation and priced penalty. */
export interface LabourUnfiledFormView {
  readonly filingId: string;
  readonly name: string;
  readonly yearIndex: number;
  readonly dueDay: number;
  readonly daysUntilDue: number;
  readonly daysOverdue: number;
  readonly dailyPenaltyCents: number;
  readonly penaltyCapCents: number;
  readonly chargedCents: number;
  readonly enablingTool: string;
}

export interface LabourDeskView {
  readonly assessedPenaltyCents: number;
  readonly penaltyNoticeCount: number;
  readonly lastPenaltyNight?: LabourNightView;
  readonly unfiledMarkers: readonly string[];
  readonly unfiledForms?: readonly LabourUnfiledFormView[];
  readonly reserveBondCents: number;
  readonly onCallHead: number;
  readonly reserveConfigured: boolean;
  readonly reserveLastDraw?: LabourNightView;
  readonly enablingTool?: string;
  readonly reserveEnablingTool?: string;
  readonly freshAsOfDay: number;
  readonly allowExternalLabor?: boolean;
  readonly crewHired?: number;
  readonly crewHint?: string;
  readonly foremanAllowlist?: readonly string[];
  readonly foremanChoreAllowlist?: readonly string[];
  readonly foremanAllowedOperations?: readonly string[];
  readonly foremanBlockedOperations?: readonly string[];
  /** PPE stock the safety gates read: eligible workers, factor and lines. */
  readonly ppe?: {
    readonly eligibleWorkers: number;
    readonly factor: number;
    readonly lines: readonly {
      readonly ppeId: string;
      readonly quantity: number;
      readonly allocated: number;
    }[];
  };
}

/**
 * One paddock on the pasture rotation board: the engine's graze readout
 * (rest clock, parasite band, residual band, rotation verdict) plus the herd
 * standing in it. Nothing here is recomputed by the UI.
 */
export interface PasturePaddockView {
  readonly paddockId: string;
  readonly acres?: number;
  readonly forageKgHa?: number;
  readonly residualCm: number | null;
  readonly residualBand: 'ok' | 'low' | 'unknown';
  readonly restDays: number;
  readonly restDaysRequired: number;
  readonly parasiteLoad: number;
  /** Clean floor the load decays toward; the engine publishes it per paddock. */
  readonly parasiteLoadFloor?: number;
  readonly parasiteBand: 'clean' | 'low' | 'moderate' | 'high';
  readonly daysToClean: number;
  readonly fenceOk: boolean;
  readonly waterHeated: boolean;
  readonly herdId: string | null;
  readonly rotation: {
    readonly ok: boolean;
    readonly code: string;
    readonly restDaysShort: number;
  };
  readonly basis: string;
  readonly enablingTool: string;
}

/** One herd's stocking pressure against the shared pasture acres. */
export interface PastureStockingView {
  readonly herdId: string;
  readonly speciesId: string;
  readonly head: number;
  readonly animalUnits: number;
  /** Aggregate animal units sharing this herd's pasture/paddock. */
  readonly groupAnimalUnits?: number;
  readonly pastureAcres: number;
  readonly densityAuHa: number;
  readonly sustainableAuHa: number;
  readonly conditionPenalty: number;
  readonly mortalityUplift: number;
  /** Ceiling on the condition penalty, in condition points. */
  readonly conditionPenaltyCap?: number;
  /** Ceiling on the daily mortality uplift, as a probability. */
  readonly mortalityUpliftCap?: number;
  readonly overstocked: boolean;
  readonly basis: string;
  readonly enablingTool: string;
}

/** One disaster-aid filing as the pasture board reads it. */
export interface PastureFilingEvidenceView {
  readonly eventId: string;
  readonly name: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly filed: boolean;
  /** Acres the filing anchors; absent until a filing exists. */
  readonly acres?: number;
  readonly documents?: readonly string[];
  readonly missingDocuments: readonly string[];
  readonly claimed: boolean;
  readonly daysToNoticeDeadline?: number;
  /** Recovery ceiling and what aid and insurance have posted against it. */
  readonly recoveryCeilingCents?: number;
  readonly recoveryPostedCents?: number;
  readonly recoveryRemainingCents?: number;
}

/** Stored-forage reserve standing beside the grazed pasture. */
export interface PastureReserveView {
  readonly pastureAcres: number;
  readonly estimatedHayKg: number;
  readonly silageQualityScore: number;
  readonly basis: string;
  /** Days of grazed/stored cover at the herd's daily forage demand. */
  readonly coverDays?: number;
  /** Daily forage demand across the herd, in kg/day. */
  readonly dailyForageDemandKg?: number;
}

/** Winter stored-forage budget closure as the reserves card reads it. */
export interface PastureForageBudgetView {
  readonly coverShortfallHeadDays: number;
  readonly targetHeadDays: number;
  readonly coverHeadDays: number;
  readonly emergencyFeedKg: number;
  readonly emergencyHayKg: number;
  readonly emergencySilageKg: number;
  readonly emergencyFeedCostCents: number;
  readonly feedPriceCentsPerKg: number;
  readonly basis: string;
}

/** One grazing lease as the lease sheet reads it. */
export interface PastureLeaseView {
  readonly leaseId: string;
  readonly acres: number;
  readonly annualRentCents: number;
  /** Rent divided by acres; derived here because the agreement stores only the total. */
  readonly annualRentCentsPerAcre: number;
  readonly structure?: string;
  readonly basis?: 'per_acre' | 'per_aum';
  readonly animalUnitMonths?: number;
  readonly rateCentsPerAum?: number;
  readonly pastureFieldId?: string;
  readonly landlordId?: string;
  readonly source?: string;
  readonly installments: readonly number[];
  readonly noticeDay: number;
  readonly renewalDay: number;
  readonly terminated: boolean;
  readonly noticeYearIndex?: number;
  readonly renewalYearIndex?: number;
  /** Conservation duty carried by the agreement, when one is attached. */
  readonly conservationCode?: string;
  readonly conservationNoticeDay?: number;
  readonly conservationClawbackCents?: number;
}

/** Pasture rotation board, stocking card, reserves card and lease sheet. */
export interface PastureDeskView {
  readonly paddocks: readonly PasturePaddockView[];
  readonly stocking: readonly PastureStockingView[];
  readonly reserve?: PastureReserveView;
  readonly forageBudgetClosure?: PastureForageBudgetView;
  readonly leases: readonly PastureLeaseView[];
  readonly pastureAcres: number;
  /** Grazing acres carried by one animal-unit-month. */
  readonly acresPerAum: number;
  /**
   * Animal-unit-months the pasture acres carry at sustainable stocking, using
   * the same floor rule as the lease AUM clamp. Not a herd's demand.
   */
  readonly grazingCapacityAum: number;
  /**
   * Disaster-aid filings on the books, with the acres and documents they
   * anchor. The pasture board can then show whether evidence is on file
   * beside the pasture it covers; a loss match is not claimed.
   */
  readonly filingEvidence?: readonly PastureFilingEvidenceView[];
  /** True when the engine published more paddocks than this bounded slice. */
  readonly truncated?: boolean;
  readonly enablingTool: string;
}

/** A memory entry stamp: the run year index and day it was archived on. */
export interface MemoryStampView {
  readonly yearIndex: number;
  readonly day: number;
}

/** One notebook section with its counts, current ids and newest stamp. */
export interface MemorySectionDeskView {
  readonly section: string;
  readonly entryCount: number;
  /** Up to ten current structured entry ids; the rest stay in the memory tool. */
  readonly entryIds: readonly string[];
  readonly legacyChars: number;
  /** The legacy free-text value, capped for reading in the desk. */
  readonly legacyText?: string;
  readonly legacyTruncated?: boolean;
  readonly archivedCount: number;
  readonly latestStamp?: MemoryStampView;
}

/** One retained archive value with the reason and stamp it was filed under. */
export interface MemoryArchiveDeskView {
  readonly section: string;
  readonly entryId?: string;
  /** The archived value, or its truncated rendering when `truncated` is true. */
  readonly value:
    | string
    | Readonly<Record<string, string | number | readonly string[]>>;
  readonly reason: 'overwritten' | 'deleted';
  readonly stamp: MemoryStampView;
  readonly truncated: boolean;
}

/** Bounded notebook, archive page and scratchpad projection for the Info desk. */
export interface MemoryDeskView {
  readonly sections: readonly MemorySectionDeskView[];
  readonly archive: readonly MemoryArchiveDeskView[];
  readonly archiveNextCursor: number | null;
  readonly archiveTotal: number;
  readonly archiveOverflowCount: number;
  readonly scratchpad: string;
  readonly scratchpadChars: number;
  /** Stamp of the newest archived scratchpad snapshot, when one is kept. */
  readonly scratchpadSnapshot?: MemoryStampView;
  readonly enablingTool: string;
  readonly updateTool: string;
}

/** One annual duty carried by a land-enterprise enrollment. */
export interface LandEnterpriseDutyView {
  readonly code: string;
  readonly dueYearIndex: number;
  readonly dueDay: number;
  readonly acknowledgedYearIndex?: number;
  readonly acknowledgedDay?: number;
  readonly breached: boolean;
}

/** One conservation or hunting easement enrollment. */
export interface LandEnterpriseEnrollmentView {
  readonly id: string;
  readonly kind: string;
  readonly fieldId: string;
  readonly acres: number;
  readonly enrolledYearIndex: number;
  readonly enrolledDay: number;
  readonly annualPaymentCents: number;
  readonly paymentDueDay?: number;
  readonly expiresYearIndex: number;
  readonly duties: readonly LandEnterpriseDutyView[];
}

/** One published land-enterprise band with its payment and duty terms. */
export interface LandEnterpriseBandView {
  readonly id: string;
  readonly label: string;
  readonly annualPaymentCentsPerAcre: number;
  readonly restrictsCropping: boolean;
  readonly notice: string;
  readonly earlyExitClawbackShare: number;
  readonly dutyDueDay: number;
  readonly paymentDueDay: number;
  readonly paymentAuthority: string;
}

/** Cents repaid if an active enrollment is ended early today. */
export interface LandEnterpriseClawbackView {
  readonly enrollmentId: string;
  readonly clawbackCents: number;
}

/** Enrolled versus croppable acres for one field. */
export interface LandEnterpriseFieldAcresView {
  readonly fieldId: string;
  readonly enrolledAcres: number;
  readonly croppableAcres: number;
}

/** Land-enterprise card: enrollments, alerts, published bands and clawback. */
export interface LandEnterpriseDeskView {
  readonly enrollments: readonly LandEnterpriseEnrollmentView[];
  readonly alerts: readonly {
    readonly id: string;
    readonly kind: string;
    readonly message: string;
    readonly severity: string;
    readonly enablingTool?: string;
  }[];
  readonly bands: readonly LandEnterpriseBandView[];
  readonly validKinds: readonly string[];
  readonly clawbackPreviews: readonly LandEnterpriseClawbackView[];
  readonly enrolledAcresByField: readonly LandEnterpriseFieldAcresView[];
}

/** Use of one watched asset behind the infrastructure desk row. */
export interface AssetWatchDeskView {
  readonly assetId: string;
  readonly kind: string;
  readonly condition: number;
  readonly serviceState: 'ok' | 'degraded' | 'blocked';
  readonly affects: readonly string[];
  readonly enablingTool: string;
  readonly pausedWorkOrderIds: readonly string[];
  /** Persisted inspection day-of-year, when the engine carries one. */
  readonly dueDay?: number;
  /** Year-aware whole days until the deadline; negative when overdue. */
  readonly daysUntilDue?: number;
}

/** One automation asset as the yard automation card reads it. */
export interface AutomationAssetDeskView {
  readonly assetId: string;
  readonly kind: string;
  readonly label: string;
  readonly conditionPct: number;
  readonly serviceDue: boolean;
  readonly wornOut: boolean;
  readonly serviceCostCents: number;
  readonly serviceDueDay: number;
  readonly powerKw: number;
  /** True when the asset's rated draw is met; absent when not published. */
  readonly powered?: boolean;
  readonly ruleKind: string | null;
  readonly ruleBound: boolean;
  readonly linkedId: string | null;
  readonly hoursSavedPerDay: number;
  readonly hoursStillRequiredPerDay: number;
  /** Milking-specific effect note for a robotic milker, when published. */
  readonly milkingEffect?: string;
  readonly enablingTool: string;
  readonly lastRun: {
    readonly applied: boolean;
    readonly reason: string;
  } | null;
}

/**
 * One standing Night rule as the automation desk publishes it. The kind is a
 * member of {@link AutomationDeskView.ruleKinds}; target ids are the persisted
 * field, herd or asset binding, never a display name.
 */
export interface AutomationRuleDeskView {
  readonly ruleId: string;
  readonly kind: string;
  readonly enabled: boolean;
  readonly fieldId?: string;
  readonly herdId?: string;
  readonly assetId?: string;
  readonly triggerPct?: number;
  readonly amount?: number;
  /** Omitted when the rule record does not carry its creation stamp. */
  readonly createdYearIndex?: number;
  readonly createdDay?: number;
}

/** One automation asset kind's published purchase gates and running costs. */
export interface AutomationCatalogView {
  readonly kind: string;
  readonly label: string;
  readonly capitalCents: number;
  readonly annualMaintenanceCents: number;
  readonly powerKw: number;
  readonly hoursSavedPerDay: number;
  readonly hoursStillRequiredPerDay: number;
  /** Minimum enterprise scale for eligibility, in `scaleBasis` units. */
  readonly minScale?: number;
  readonly scaleBasis?: 'head' | 'acres';
  readonly ruleKind: string;
  readonly targetSpeciesIds?: readonly string[];
  readonly needsPivot?: boolean;
  readonly generationKw?: number;
  readonly fuelReserveL?: number;
}

/** Installed automation, its load and the last Night's executions. */
export interface AutomationDeskView {
  readonly assets: readonly AutomationAssetDeskView[];
  /** Bounded standing rules; `ruleCount` is the truthful total. */
  readonly rules: readonly AutomationRuleDeskView[];
  readonly ruleCount: number;
  /** Schedulable rule kinds the Night tick can execute. */
  readonly ruleKinds: readonly string[];
  readonly totalLoadKw: number;
  readonly backupCapacityKw: number;
  readonly loadWithinBackup: boolean;
  readonly labour: {
    readonly hoursSavedPerDay: number;
    readonly hoursStillRequiredPerDay: number;
    readonly netHoursSavedPerDay: number;
    readonly assetCount: number;
  };
  readonly maxAssets: number;
  /** Per-kind purchase gates and costs, before the install can be refused. */
  readonly catalog?: readonly AutomationCatalogView[];
  readonly lastNight: {
    readonly day: number;
    readonly yearIndex: number;
    readonly executions: readonly {
      readonly ruleId: string;
      readonly kind: string;
      readonly applied: boolean;
      readonly reason: string;
    }[];
  } | null;
}

/** Receipt for the most recently restored grid outage. */
export interface InfrastructureLastOutageView {
  readonly cause: string;
  readonly nights: number;
  readonly generatorFuelUsedL: number;
  readonly fuelCostCents: number;
  readonly endedYearIndex: number;
  readonly endedDay: number;
}

/** The power seam as the infrastructure desk publishes it. */
export interface InfrastructurePowerView {
  readonly gridUp: boolean;
  readonly cause?: string;
  readonly outageDaysRemaining: number;
  /** Nights elapsed in the current outage, when the seam tracks one. */
  readonly outageNights?: number;
  /** Generator litres burned so far in the current outage. */
  readonly outageFuelUsedL?: number;
  /** Fuel delivery cost posted so far in the current outage, cents. */
  readonly outageFuelCostCents?: number;
  /** Receipt for the most recently restored outage, when one has ended. */
  readonly lastOutage?: InfrastructureLastOutageView;
  /** Automation assets with an electrical load and their coverage state. */
  readonly criticalLoads?: readonly {
    readonly assetId: string;
    readonly kind: string;
    readonly label: string;
    readonly powerKw: number;
    readonly powered?: boolean;
    readonly ruleBound: boolean;
  }[];
  /** Engine cap on one reported outage, in days (`MAX_OUTAGE_DAYS`). */
  readonly maxOutageDays?: number;
  /** True when the power seam is present in this run. */
  readonly seamPresent?: boolean;
  /** Share of the load the grid/generator can serve, when modelled. */
  readonly availabilityFactor?: number;
  /** Year-to-date outage accounting from the power seam. */
  readonly outageDaysUsedYear?: number;
  readonly outageDaysTotalYear?: number;
  readonly outageDaysUnservedYear?: number;
  readonly maxOutageDaysPerYear?: number;
  /**
   * Whether reporting an outage again while the grid is already down extends
   * it. False: a re-report is refused (`ALREADY_OUT`) unless `extend` is set.
   */
  readonly reportAgainExtends?: boolean;
  readonly generatorFuelL: number;
  /** Rated capacity of the standby generator, as the power seam carries it. */
  readonly generatorKw: number;
  /** Whether an automatic transfer switch is installed and will move load. */
  readonly autoTransfer: boolean;
  /** Installed automation draw the backup generator must carry. */
  readonly installedAutomationLoadKw: number;
  /** Hours the generator runs on its current fuel at the installed load. */
  readonly generatorReserveHours: number;
  readonly pausedAutomation: readonly {
    readonly assetId: string;
    readonly kind: string;
    readonly loadKw: number;
    /** Machine-readable skip reason from the Night power gate. */
    readonly reason?: string;
  }[];
  readonly pausedAutomationAssetIds: readonly string[];
}

/** One gate row for the Security desk. */
export interface InfrastructureGateView {
  readonly id: string;
  readonly conditionPct: number;
  readonly dueDay: number;
  readonly daysUntilDue: number;
  readonly overdueDays: number;
  readonly failed: boolean;
  readonly servesFieldId: string | null;
  readonly lastInspectedDay: number | null;
  readonly lastInspectedYearIndex: number | null;
  readonly lock: { readonly siteId: string; readonly installed: boolean };
  readonly access: readonly {
    readonly entry: string;
    readonly state: 'open' | 'locked' | 'blocked';
    readonly reason: string;
  }[];
}

/**
 * Pasture-facing part of the environmental derived readout. Graze and
 * stocking rows stay on {@link PastureDeskView}, which types them per paddock
 * and herd; this block carries the shared totals and the heat-spike band.
 */
export interface InfrastructureDerivedView {
  readonly pastureAcres: number;
  readonly acresPerAum: number;
  readonly grazingReserve?: {
    readonly pastureAcres: number;
    readonly estimatedHayKg: number;
    readonly silageQualityScore: number;
    readonly basis: string;
    readonly coverDays?: number;
    readonly dailyForageDemandKg?: number;
  };
  readonly spikeProbabilityBand?: {
    readonly probabilityPct: number;
    readonly minUpliftC: number;
    readonly maxUpliftC: number;
    readonly activeMonths: readonly number[];
    readonly basis: string;
    readonly enablingTool: string;
  };
  readonly waterStressed: boolean;
  readonly enablingTool: string;
}

/**
 * Yard and services board: the engine's infrastructure projection (asset
 * watch, machines, structures, gates, perimeter, power seam, bin-dust risk,
 * winterisation and automation). Every value is forwarded from
 * `observe-views.ts#projectInfrastructureView`; the desk never re-derives one.
 */
export interface InfrastructureDeskView {
  readonly assetWatch: readonly AssetWatchDeskView[];
  readonly machines: readonly {
    readonly machineId: string;
    readonly coldStartRiskPct: number;
    readonly laidUp: boolean;
    readonly layUpProtected?: boolean;
    readonly idle?: boolean;
    readonly busy?: boolean;
    readonly activeWorkOrderIds?: readonly string[];
    readonly freezing: boolean;
    readonly freezingBasis?: 'temperature' | 'calendar';
    readonly daysUntilFreeze?: number;
    readonly freezeWindowStartDay?: number;
    readonly mudWorkHours: number;
    readonly condition: number;
    readonly grounded: boolean;
    readonly available: boolean;
    readonly layUpStructureId: string | null;
    readonly layUpThroughYearIndex?: number | null;
    readonly coldExposureCount?: number;
    readonly coldExposureCap?: number;
    readonly lastColdExposureYearIndex?: number | null;
    readonly lastColdExposureDay?: number | null;
    readonly readyTick?: number;
    readonly enablingTool?: string;
  }[];
  readonly structures: readonly {
    readonly id: string;
    readonly condition: number;
    readonly resaleValueCents: number;
    readonly capacityFactor?: number;
    readonly stormDamagePct: number;
    readonly floodProtected: boolean;
    readonly stormProtected?: boolean;
    readonly coldStore?: boolean;
    readonly floodProtectedThroughDay?: number;
    readonly floodProtectedYearIndex?: number;
    readonly cause: string | null;
    readonly dustLoadPct?: number;
    readonly dustAdvisory?: boolean;
    readonly dustRefusal?: boolean;
    readonly lotCount?: number;
    readonly enablingTool?: string;
  }[];
  readonly assets: readonly {
    readonly id: string;
    readonly kind: string;
    readonly conditionPct: number;
    readonly dueDay: number;
    /** Year-aware whole days until the deadline; negative when overdue. */
    readonly daysUntilDue?: number;
    readonly overdueDays?: number;
    readonly repairCostCents?: number;
    /** Condition-scaled service factor the asset imposes on its operations. */
    readonly serviceFactor?: number;
    readonly lastInspectedDay?: number | null;
    readonly lastInspectedYearIndex?: number | null;
    readonly failed: boolean;
    readonly floodProtected?: boolean;
    readonly floodProtectedThroughDay?: number;
    readonly floodProtectedYearIndex?: number;
    readonly enablingTool?: string | null;
  }[];
  readonly gates: readonly InfrastructureGateView[];
  readonly perimeter: {
    readonly theftExposureFactor: number;
    readonly theftDeterrenceFactor: number;
    readonly gateUpliftPct: number;
    readonly fenceUpliftPct: number;
    readonly failedAssetIds: readonly string[];
  };
  readonly power: InfrastructurePowerView | null;
  readonly binDustRisk: readonly {
    readonly lotId: string;
    readonly riskIndex: number;
    readonly advisory: boolean;
    readonly lossRisk?: boolean;
  }[];
  readonly winterisation: {
    readonly deadlineDay: number;
    readonly dueCount: number;
    readonly burstCostEstimateCents: number;
    readonly burstRepairWindowDays: number;
    readonly forecastMinC: number;
    readonly freezeRiskTonight: boolean;
    readonly exposureBand?: 'low' | 'moderate' | 'high';
    readonly basis: string;
    readonly settlementInput: boolean;
    readonly projectedFields: readonly string[];
  };
  readonly automation?: AutomationDeskView;
  /** Environmental derived readout, narrowed to the pasture-facing fields. */
  readonly derived?: InfrastructureDerivedView;
  /** Yard upkeep backlog: item, due and deferred counts plus its debt proxy. */
  readonly upkeep?: UpkeepDeskView;
  /** Camera condition read: how many cameras are worn past coverage. */
  readonly security?: SecurityDeskView;
  /** Typed security status: controls, patrol cover, power and camera wear. */
  readonly securityStatus?: SecurityStatusView;
}

/** Yard upkeep backlog as the engine summarizes it. */
export interface UpkeepDeskView {
  readonly itemCount: number;
  readonly dueCount: number;
  readonly deferredCount: number;
  readonly debtProxyCents: number;
  /** Deferred upkeep rows behind the debt-point balance. */
  readonly deferredItems?: readonly {
    readonly id: string;
    readonly kind: string;
    readonly category: string;
    readonly dueStartDay?: number;
    readonly dueEndDay?: number;
    readonly deferredFromDay?: number;
    readonly debtPoints?: number;
    readonly consequenceIfDeferred?: string;
  }[];
  readonly debtPoints?: number;
  readonly debtPointsByCategory?: Readonly<Record<string, number>>;
  /** Current asset-valuation haircut from accumulated deferred-upkeep debt. */
  readonly assetHaircutPct?: number;
  /** Haircut charged per debt point. */
  readonly haircutPerDebtPoint?: number;
  readonly accrualCentsYtd?: number;
  readonly accrualCapCents?: number;
  /** Prorated deferred-upkeep accrual posted by the next Night pass. */
  readonly nextAccrualCents?: number;
  readonly enablingTool: string;
}

/** Security camera coverage read derived from automation assets. */
export interface SecurityDeskView {
  readonly cameraCount: number;
  readonly wornCameraCount: number;
  readonly coverageLost: boolean;
  readonly enablingTool: string;
}

/**
 * Typed security status read from the engine's `securityStatusView`: installed
 * controls, patrol cover, power state, camera wear and the per-factor theft
 * deterrence breakdown. Absent members mean the engine published nothing.
 */
export interface SecurityStatusView {
  readonly controls: readonly {
    readonly id: string;
    readonly siteId: string;
    readonly controlId: string;
    readonly label: string;
    readonly coverage: number;
    readonly powerRequired: boolean;
    readonly powered: boolean;
    readonly persistenceDays: number;
    readonly daysRemaining: number;
    readonly conditionPct: number;
  }[];
  readonly openAlarms: number;
  readonly theftDeterrenceFactor: number;
  readonly theftDeterrenceFactors?: {
    readonly cameraShare: number;
    readonly controlShare: number;
    readonly patrolShare: number;
    readonly exposureShare: number;
    readonly rawFactor: number;
    readonly factor: number;
    readonly floorApplied: boolean;
  };
  readonly theftExposureFactor: number;
  readonly failedPerimeterAssetIds: readonly string[];
  readonly powered: boolean;
  readonly patrolDaysRemaining: number;
  readonly securityCameras: readonly {
    readonly id: string;
    readonly conditionPct: number;
    readonly powered: boolean;
  }[];
}

/**
 * Nursery batches as the Crop desk reads them. Every night-cold field is the
 * engine's own estimate from `transplants.ts#transplantEstablishmentPreview`,
 * never a client-side formula; a batch row without them means the observation
 * had no run seed to read the forecast from.
 */
export interface TransplantDeskView {
  readonly batchCount: number;
  readonly readyBatches: number;
  /** Seeded night minimum shared by the batch estimates, °C. */
  readonly nightMinC?: number;
  readonly weatherFactor?: number;
  readonly establishmentBasis?: string;
  readonly batches: readonly {
    readonly batchId: string;
    readonly cropId: string;
    readonly nurseryFieldId: string;
    readonly cells: number;
    readonly healthPct: number;
    readonly readyYearIndex: number;
    readonly readyDay: number;
    readonly readyThroughYearIndex: number;
    readonly readyThroughDay: number;
    readonly readyNow: boolean;
    readonly daysToReady: number;
    readonly windowDaysRemaining: number;
    readonly nightMinC?: number;
    readonly nightWeatherFactor?: number;
    /** Health x night-cold factor, as the hand-off would bank it (estimate). */
    readonly expectedEstablishmentPct?: number;
    readonly frostGated?: boolean;
    readonly frostRequiresOverride?: boolean;
    readonly frostFailedStandRisk?: number;
    readonly frostWarnings?: readonly string[];
    readonly frostBasis?: string;
    /**
     * Bounded night-by-night estimate from tonight, so the hand-off can compare
     * windows. Each row is the engine's own factor, never a client formula.
     */
    readonly windowForecast?: readonly {
      readonly dayOffset: number;
      readonly yearIndex: number;
      readonly day: number;
      readonly nightMinC: number;
      readonly weatherFactor: number;
      readonly expectedEstablishmentPct: number;
      readonly frostGated: boolean;
      readonly frostRequiresOverride: boolean;
      readonly frostFailedStandRisk: number;
    }[];
  }[];
  readonly alerts: readonly {
    readonly id: string;
    readonly kind: string;
    readonly message: string;
    readonly severity: 'low' | 'medium' | 'high';
    readonly requires: string;
    readonly enablingTool: string;
    readonly deadlineDay: number;
    readonly freshAsOfDay: number;
  }[];
}

/** One recovery source and the cents it has posted against the ceiling. */
export interface DisasterRecoverySourceView {
  readonly source: 'aid' | 'insurance';
  readonly postedCents: number;
  readonly enablingTool: string;
}

// @lat: [[environmental-systems#Environmental systems#Fail-closed gates and recovery]]
/** Shared per-event recovery ceiling with what has posted against it. */
export interface DisasterRecoveryLedgerView {
  readonly ceilingCents: number;
  readonly postedCents: number;
  /** Engine-computed room left under the ceiling, never a UI subtraction. */
  readonly remainingCents: number;
  readonly sources: readonly DisasterRecoverySourceView[];
}

/** One required aid document: what it is, where the engine reads it, and status. */
export interface DisasterDocumentView {
  readonly id: string;
  readonly label: string;
  readonly source: string;
  readonly status: 'filed' | 'missing';
  /** Tool that files this document so the desk can show the get-it path. */
  readonly enablingTool?: string;
}

/** One active disaster event with its filing, notice clock and ledger. */
export interface DisasterEventView {
  readonly eventId: string;
  readonly name: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly startDay: number;
  readonly daysActive: number;
  readonly daysRemaining: number;
  readonly affectedSystems: readonly string[];
  /** Hazard kinds stacked in this event: the campaign steps, or the event id. */
  readonly contributingHazards: readonly string[];
  /** Display name of the compound campaign when the event has one. */
  readonly campaignName?: string;
  readonly compoundFactor?: number;
  /** Active hazards behind the compound factor and its published step/cap. */
  readonly compoundActiveHazards?: number;
  readonly compoundFactorStep?: number;
  readonly compoundFactorCap?: number;
  readonly campaignId?: string;
  readonly filed: boolean;
  readonly acres?: number;
  readonly documents?: readonly string[];
  readonly missingDocuments: readonly string[];
  /** Required documents with their engine source and filed/missing status. */
  readonly documentChecklist?: readonly DisasterDocumentView[];
  readonly claimed: boolean;
  readonly daysToNoticeDeadline?: number;
  readonly recovery?: DisasterRecoveryLedgerView;
}

/** Per-kind aid fund and the acre cap the engine applies to a filing. */
export interface DisasterAidKindView {
  readonly kind: string;
  readonly poolRemainingCents: number;
  /** Published pool size for this aid kind, cents. */
  readonly poolCapacityCents?: number;
  /** Capacity minus remaining, cents. */
  readonly poolUsedCents?: number;
  readonly maxAcres: number;
  readonly requiredDocuments: readonly string[];
  readonly filedEvents: number;
  readonly enablingTool: string;
}

/** One ordered playbook step with its engine price and completion state. */
export interface DisasterPlaybookStepView {
  readonly id: string;
  readonly label: string;
  readonly costCents: number;
  readonly taken: boolean;
}

/** One open incident as the response recap reads it. */
export interface DisasterResponseIncidentView {
  readonly id: string;
  readonly kind: string;
  readonly status: string;
  readonly openedDay: number;
  readonly deadlineDay: number;
  readonly deadlineYearIndex?: number;
  readonly responseScore?: number;
  readonly actionsTaken: readonly string[];
  readonly remainingActions: readonly string[];
  /** Playbook labels for the incident's actions, keyed by action id. */
  readonly actionLabels?: readonly {
    readonly id: string;
    readonly label: string;
  }[];
  /** Ordered playbook steps with engine step pricing and taken state. */
  readonly playbook?: readonly DisasterPlaybookStepView[];
  /** Sum of every playbook step's price, the full-plan ceiling, cents. */
  readonly playbookTotalCostCents?: number;
  readonly crewCostCents: number;
  readonly lossPerDayCents: number;
  /** Cents already posted to the ledger as this incident's unmitigated loss. */
  readonly postedLossCents?: number;
}

/** Engine letter grade plus words for the response recap. */
export interface IncidentResponseGradeView {
  readonly letter: string;
  readonly words: string;
}

/** Advisory response evidence with the engine's published letter grade. */
export interface DisasterResponseView {
  readonly advisory: true;
  readonly gradePublished: boolean;
  readonly grade?: IncidentResponseGradeView;
  readonly containmentRatePct: number;
  readonly incidents: readonly DisasterResponseIncidentView[];
  readonly enablingTool: string;
}

/** Disaster recovery ledger, aid pools and response recap for the desk. */
export interface DisasterDeskView {
  readonly events: readonly DisasterEventView[];
  readonly aid: readonly DisasterAidKindView[];
  readonly response: DisasterResponseView;
  readonly unpublished: readonly UnpublishedFieldView[];
  readonly enablingTool: string;
}

/** One enterprise row of the domain capability matrix. */
export interface DomainCoverageRowView {
  readonly domain: string;
  /** Engine-derived activation from state presence. */
  readonly active: boolean;
  /** State evidence: present, missing while active, or inactive. */
  readonly state: 'present' | 'missing' | 'inactive';
  /** The engine capability map's note for this enterprise. */
  readonly note: string;
  /** Available tools carrying this domain tag or naming it as a prerequisite. */
  readonly tools: number;
  /** Registered tools in this domain across every phase, so the phase count has direction. */
  readonly toolsTotal?: number;
  /** Visible engine levers whose advertised tool carries this domain tag. */
  readonly opportunities: number;
  /** Levers in the closed catalog for this domain, across phases. */
  readonly opportunitiesTotal?: number;
}

/** Per-enterprise capability report for the Integrity desk coverage matrix. */
export interface DomainCoverageView {
  readonly rows: readonly DomainCoverageRowView[];
  readonly activeCount: number;
  /** How the tool counts were read, so a zero is never mistaken for a service claim. */
  readonly toolsBasis: string;
  /** Capabilities the engine does not publish per enterprise, with the reason. */
  readonly unpublished: readonly {
    readonly field: string;
    readonly reason: string;
  }[];
}

/**
 * One dairy herd's bulk-tank readout with the live milk-hold clock. Grade and
 * SCC values are the engine's; the UI never recomputes them.
 */
export interface DairyQualityView {
  readonly herdId: string;
  readonly tankTempC?: number;
  readonly enablingTool?: string;
  readonly sccScore?: number | null;
  /** Ticks left on a milk hold (disease or treatment), when one is active. */
  readonly milkHoldTicks?: number;
  readonly milkHoldDays?: number;
  /** Components from the last dairy test, when it published them. */
  readonly fatPct?: number;
  readonly proteinPct?: number;
  /**
   * The engine's own component grade and settlement multiplier, when the
   * herd's components and the parlour SCC are both published. Null means the
   * inputs were missing, never a zero grade.
   */
  readonly milkGrade?: {
    readonly grade: 'premium' | 'standard' | 'utility';
    readonly multiplier: number;
    readonly reasons: readonly string[];
  } | null;
  /**
   * Yield share kept after missed milkings (each miss cuts 15%). Null when
   * the parlour row for the herd is absent.
   */
  readonly missedMilkingFactor?: number | null;
  readonly milkingsMissed?: number;
  /**
   * Engine SCC settlement discount factor (1 = no discount) from
   * `milkSccDiscountFactor(scc)`. Absent when the herd publishes no SCC.
   */
  readonly sccDiscountFactor?: number;
}

/** One egg product readout with its withdrawal clock. */
export interface EggQualityView {
  readonly herdId: string;
  readonly availableEggs: number;
  readonly withdrawalTicks?: number;
}

/** One honey product readout with its grade and withdrawal clock. */
export interface HoneyQualityView {
  readonly id: string;
  readonly grade: string | null;
  /** Tick the honey withdrawal ends, when a treatment is running. */
  readonly withdrawalUntilTick?: number | null;
}

/** One herd row of the welfare certification premium stack. */
export interface WelfareCertificationHerdView {
  readonly herdId: string;
  readonly speciesId: string;
  readonly score: number;
  readonly band: string;
  readonly meetsStandard: boolean;
  readonly premiumMultiplier: number;
  readonly issues: readonly string[];
}

/** Welfare certification terms and the per-herd premium stack. */
export interface WelfareCertificationView {
  readonly certificationId: string;
  readonly name: string;
  readonly status: string;
  readonly premiumPct: number;
  readonly certificationPremiumPct?: number;
  /** Maximum score-based welfare multiplier premium over base price, percent. */
  readonly welfareScorePremiumMaxPct?: number;
  readonly feeCentsPerAcre?: number;
  readonly auditChancePct?: number;
  readonly annualRecordRequirement?: number;
  readonly annualRecordDueDay?: number;
  readonly enablingTool?: string;
  readonly transitionYears?: number;
  readonly minimumStandard?: number;
  readonly premiumFloor?: number;
  readonly transitionStartedYearIndex?: number;
  readonly transitionStartedDay?: number;
  readonly transitionCertifiedYearIndex?: number;
  readonly transitionCertifiedDay?: number;
  readonly transitionDaysRemaining?: number;
  readonly activationNote?: string;
  readonly eligibleAcres?: number;
  readonly recordsComplete?: boolean;
  readonly recordCount?: number;
  readonly expectedRecords?: number;
  readonly premiumCarryoverOnly?: boolean;
  readonly productIds?: readonly string[];
  readonly herds?: readonly WelfareCertificationHerdView[];
  readonly [key: string]: unknown;
}

/** Grass-fed certification terms and dated record progress. */
export interface GrassFedCertificationView {
  readonly certificationId: string;
  readonly name: string;
  readonly status: string;
  readonly premiumPct: number;
  readonly feeCentsPerAcre?: number;
  readonly auditChancePct?: number;
  readonly annualRecordRequirement?: number;
  readonly annualRecordDueDay?: number;
  readonly enablingTool?: string;
  readonly transitionYears?: number;
  readonly transitionStartedYearIndex?: number;
  readonly transitionStartedDay?: number;
  readonly transitionCertifiedYearIndex?: number;
  readonly transitionCertifiedDay?: number;
  readonly transitionDaysRemaining?: number;
  readonly activationNote?: string;
  readonly notModelled?: readonly string[];
  readonly recordsComplete?: boolean;
  readonly recordCount?: number;
  readonly expectedRecords?: number;
  readonly premiumCarryoverOnly?: boolean;
  readonly grazingHerds?: readonly unknown[];
  readonly productIds?: readonly string[];
  readonly [key: string]: unknown;
}

/** Grade and premium readouts for milk, eggs, honey and certifications. */
export interface QualityDeskView {
  readonly dairyTanks: readonly DairyQualityView[];
  readonly apiaryGrades: readonly HoneyQualityView[];
  readonly dairy: readonly DairyQualityView[];
  readonly eggs: readonly EggQualityView[];
  readonly honey: readonly HoneyQualityView[];
  readonly welfare?: WelfareCertificationView;
  readonly grassFed?: GrassFedCertificationView;
  readonly enablingTool?: string;
}

/** One poultry flock with its lifecycle batches and program readouts. */
export interface PoultryFlockView {
  readonly herdId: string;
  readonly speciesId: string;
  readonly eggLay?: unknown;
  readonly flock?: unknown;
  readonly batches: readonly PoultryBatchView[];
  /** Counts and condition rolled up from the batches and flock readouts. */
  readonly summary?: {
    readonly totalBirds: number;
    readonly birdsByKind: Readonly<Record<string, number>>;
    readonly healthPct?: number;
    readonly layingHead?: number;
    readonly layMultiplier?: number;
    readonly uncollectedEggs?: number;
    readonly daysToMolt?: number | null;
  };
}

/** Poultry next-step chips plus the flocks they belong to. */
export interface PoultryDeskView {
  readonly nextActions: readonly PoultryNextActionView[];
  readonly flocks: readonly PoultryFlockView[];
}

/** One field's local weather: settled values beside the engine forecast band. */
export interface FieldWeatherOutlookView {
  readonly fieldId: string;
  readonly day: number;
  readonly settled: {
    readonly tMinC: number;
    readonly tMaxC: number;
    readonly precipMm: number;
    readonly relativeHumidityPct: number;
  };
  readonly forecast: {
    readonly basis: string;
    readonly settlementInput: boolean;
    readonly tMinC: number;
    readonly tMaxC: number;
    readonly precipMm: number;
    readonly relativeHumidityPct: number;
    readonly band?: FieldForecastBandView;
  };
  /** Seeded convective-cell intensity for the field's rain (0..1). */
  readonly convectiveCellIntensity?: number;
  /** Convective rain correlation for the field's distance from the cell (0..1). */
  readonly convectiveCorrelation?: number;
  readonly enablingTool: string;
}

/** One variable's published central-80% forecast band. */
export interface ForecastBandView {
  readonly p10: number;
  readonly p50: number;
  readonly p90: number;
}

/** The engine's per-day forecast band, one interval per variable. */
export interface FieldForecastBandView {
  readonly targetDay: number;
  readonly horizonDays: number;
  readonly uncertaintyLabel: string;
  readonly basis: string;
  readonly settlementInput: boolean;
  readonly tMinC: ForecastBandView;
  readonly tMaxC: ForecastBandView;
  readonly precipMm: ForecastBandView;
  readonly et0Mm: ForecastBandView;
  readonly solarMj: ForecastBandView;
  readonly windMs: ForecastBandView;
  readonly relativeHumidityPct: ForecastBandView;
}

/**
 * Today's settled weather read plus the engine's derived risk indices. The
 * observation forwards the engine record whole, so every member the desk reads
 * is declared here instead of being parsed out of `unknown` by convention.
 */
export interface WeatherTodayView {
  readonly tMinC: number;
  readonly tMaxC: number;
  readonly precipMm: number;
  readonly et0Mm: number;
  readonly solarMj: number;
  readonly windMs: number;
  readonly relativeHumidityPct: number;
  readonly isWetDay?: boolean;
  readonly pWetTomorrow?: number;
  readonly meteorologicalSeason?: string;
  readonly dailyAnchorGapMm?: number;
  readonly seasonAnchorGapMm?: number;
  readonly solarAnchorGapMj?: number;
  readonly smokeIndex?: number;
  /** Engine index at or above which smoke closes the spray window. */
  readonly smokeRestrictIndex?: number;
  readonly lightningWindow?: boolean;
  readonly workWindow?: {
    readonly spray: {
      readonly status: string;
      readonly code: string;
      /** Engine reason codes behind a closed or marginal window. */
      readonly reasons?: readonly string[];
      /** Catalog tool that reopens the window. */
      readonly enablingTool?: string;
    };
    readonly harvest: {
      readonly status: string;
      readonly code: string;
      readonly reasons?: readonly string[];
      readonly enablingTool?: string;
    };
    readonly outdoor: {
      readonly status: string;
      readonly code: string;
      readonly reasons?: readonly string[];
      readonly enablingTool?: string;
    };
  };
  /** Per-future-day work-window verdicts from the seeded work-window draw. */
  readonly workWindowForecast?: readonly {
    readonly dayOffset: number;
    readonly yearIndex: number;
    readonly day: number;
    readonly spray: {
      readonly status: string;
      readonly code: string;
      readonly reasons?: readonly string[];
      readonly enablingTool?: string;
    };
    readonly harvest: {
      readonly status: string;
      readonly code: string;
      readonly reasons?: readonly string[];
      readonly enablingTool?: string;
    };
    readonly outdoor: {
      readonly status: string;
      readonly code: string;
      readonly reasons?: readonly string[];
      readonly enablingTool?: string;
    };
  }[];
  readonly heatDome?: {
    readonly armed: boolean;
    readonly hotDayStreak: number;
    readonly triggerTempC: number;
    readonly requiredHotDays: number;
  };
  /** Upcoming compound-campaign storm steps, when a campaign is active. */
  readonly stormOutlook?: {
    readonly campaignId: string;
    readonly steps: readonly {
      readonly kind: string;
      readonly startDay: number;
      readonly endDay: number;
      readonly severity: number;
      readonly active: boolean;
      readonly daysUntilStart: number;
      readonly note?: string;
    }[];
  };
  readonly forecastBand?: {
    readonly band: string;
    readonly wetStreakDays: number;
    readonly dryStreakDays: number;
    readonly pWetTomorrow: number;
    readonly regime: string;
  };
  readonly trafficabilityByFieldId?: Readonly<
    Record<string, FieldTrafficabilityView>
  >;
  /** First non-trafficable field the engine found, or null when all pass. */
  readonly worstCase?: FieldTrafficabilityView | null;
}

/** One field's published trafficability and work-window verdict for today. */
export interface FieldTrafficabilityView {
  readonly fieldId: string;
  readonly trafficable: boolean;
  readonly reason: string;
  readonly sprayCode: string;
  readonly harvestCode: string;
}

/** Weather today, the seeded week, and per-field outlooks for the desk. */
export interface WeatherDeskView {
  readonly today: WeatherTodayView | null;
  readonly days: readonly WeatherDayView[];
  readonly fieldOutlooks: readonly FieldWeatherOutlookView[];
  /** Active climate regime and calibrated extreme pack, when the engine has one. */
  readonly climate?: ClimateDeskView;
}

/** Active climate regime and the extreme pack it enabled. */
export interface ClimateDeskView {
  readonly regime?: {
    readonly regimeId: string;
    readonly kind: string;
    readonly severity: number;
    readonly endsYearIndex: number;
    readonly endsDay: number;
  };
  readonly enabledExtremePack: readonly string[];
  readonly truncated?: boolean;
}

/** Per-field runoff, erosion, leaching and ponding the engine published. */
export interface FieldSoilBalanceView {
  readonly fieldId: string;
  readonly runoffPKgHa?: number;
  readonly runoffKKgHa?: number;
  readonly soilLostKgHa?: number;
  readonly standSoilLostKgHa?: number;
  readonly fieldErosionLossKgHa?: number;
  readonly leachingKgHa?: number;
  readonly pondedMm?: number;
  readonly pondDepthMm?: number;
  readonly waterFilledPoreSpace?: number;
}

/** Shared-market NPC capacity and demand, from the engine's arena summary. */
export interface CompetitorArenaSummaryView {
  readonly sharedMarketId: string | null;
  readonly competitorCount: number;
  readonly totalAcres: number;
  readonly npcLabourCrew: number;
  readonly npcContractorCapacityPct: number;
  readonly contractorSource: string;
  readonly elevatorCapacityUnits: number;
  readonly elevatorBookedUnits: number;
  readonly bookedUnitsByOwner: readonly ElevatorOwnerUnitsView[];
}

/**
 * Bounded, redacted projections of the engine observation for Farm Office
 * desks. Typed slices are the wire contract; `unknown` slices are bounded
 * engine-shaped payloads the UI may render generically.
 */
/**
 * One apiary colony as the hive board reads it. Every member is forwarded from
 * the engine's apiary observation; an absent member means the engine did not
 * publish it, never zero.
 */
/** Drift geometry published per apiary colony, including today's wind. */
export interface ApiaryDriftGeometryView {
  readonly placement: string | null;
  readonly nearestTargetDistanceKm: number | null;
  readonly exposureFactor: number;
  /** Today's wind speed the geometry is read against, m/s. */
  readonly windMs?: number;
  /** Today's wind direction in degrees. */
  readonly windDirectionDeg?: number;
  readonly basis: string;
  readonly enablingTool: string;
}

export interface ApiaryColonyView {
  readonly colonyId: string;
  readonly healthPct?: number;
  readonly population?: number;
  readonly honeyKg?: number;
  readonly miteLevel?: number;
  readonly queenStatus?: string | null;
  readonly feedEtaTicks?: number | null;
  readonly withdrawalActive: boolean;
  readonly buyerStanding?: string | null;
  readonly placement?: string | null;
  readonly inBloom: boolean;
  readonly smokeTaintPct?: number;
  readonly sitingHazardFactor?: number;
  readonly driftExposureFactor?: number;
  readonly storedGrade?: 'A' | 'B' | 'C' | 'processing';
  readonly storageLossPct?: number;
  readonly storageTempC?: number;
  readonly storageHumidityPct?: number;
  readonly winterRisk?: string;
  readonly splitReady?: boolean;
  readonly forageIndex?: number;
  /** Per-gate terms behind the published forage index, published so a readout can explain it. */
  readonly forageGates?: {
    readonly temperature: number;
    readonly wind: number;
    readonly rain: number;
    readonly frost: number;
    readonly bloom: number;
    readonly smoke: number;
    readonly drought: number;
    readonly grounded: boolean;
  };
  readonly bloomOverlapDays?: number;
  readonly deliveryBasis?: string;
  /** Contract identity and settlement reconciliation for the colony's live/aged contract. */
  readonly contractId?: string;
  readonly contractStatus?: string;
  readonly contractDirection?: string | null;
  readonly feeCentsPerHive?: number;
  readonly settlementCents?: number;
  readonly settlementKind?: 'delivery' | 'booking';
  readonly settlementNote?: string;
  readonly feeFactor?: number;
  readonly feePosted?: boolean;
  readonly feeDepositCents?: number;
  readonly depositAppliedCents?: number;
  readonly settlementRiskFactor?: number;
  readonly fulfilledColonies?: number;
  readonly colonyCount?: number;
  readonly requiredHives?: number;
  /** Catalog hives-per-acre rate the contract need was computed from. */
  readonly requiredHivesPerAcre?: number;
  /** Day the pollination contract reservation ends. */
  readonly contractEndDay?: number;
  readonly coverageShortfall?: number;
  readonly pollinationDelivered?: boolean;
  readonly standFloweringDays?: number;
  readonly contractDaysRemaining?: number;
  readonly contractSettlementDue?: boolean;
  readonly contractSettlementNotice?: string;
  readonly varroaSeasonFactor?: number;
  readonly springSurvivors?: number;
  readonly starvationTicks?: number;
  readonly syrupReserveKg?: number;
  readonly winterFeedDeficitKg?: number;
  /** Colony water reserve, draw, capacity, cover and refill cost per hive. */
  readonly waterL?: number;
  readonly waterStressed?: boolean;
  readonly waterCapacityL?: number;
  readonly waterDrawLPerDay?: number;
  readonly waterCoverDays?: number;
  readonly waterHaulCostCents?: number;
  readonly miteDynamics?: {
    readonly accumulatedMiteGrowth: number;
    readonly predictedThresholdDay: number | null;
    readonly treatmentWindowOpen: boolean;
    readonly withdrawalUntilTick: number | null;
  };
  readonly holdCountdown?: {
    readonly id: string;
    readonly holdUntilTick: number | null;
    readonly ticksRemaining: number | null;
    readonly basis: string;
    readonly settlementInput: boolean;
    readonly enablingTool: string;
  };
  readonly taintReadout?: {
    readonly id: string;
    readonly grade: string | null;
    readonly basis: string;
    readonly settlementInput: boolean;
    readonly enablingTool: string;
  };
  readonly nectarWindow?: unknown;
  readonly driftGeometry?: ApiaryDriftGeometryView;
  readonly bloomCalendar?: readonly {
    readonly startDay: number;
    readonly endDay: number;
    readonly active: boolean;
  }[];
}

/**
 * One neighbour as the community block publishes it. Known members are typed;
 * any further engine field stays readable as unknown instead of being dropped.
 */
export interface CommunityNeighbourView {
  readonly id: string;
  readonly kind?: string;
  readonly name?: string;
  /** Neighbour's farm size, acres. */
  readonly acres?: number;
  /** Standing crop the neighbour grows, when the catalog names one. */
  readonly cropId?: string;
  readonly distanceKm?: number;
  readonly bearing?: number;
  readonly sensitiveCrop?: boolean;
  readonly standing?: number;
  readonly lastInteractionDay?: number;
  readonly donations?: number;
  readonly donationHistory?: readonly {
    readonly day: number;
    readonly yearIndex: number;
    readonly standingGain: number;
    readonly transferId?: string;
    readonly lotId?: string;
    readonly destinationName?: string;
    readonly productId?: string;
    readonly quantity?: number;
    readonly amountCents?: number;
  }[];
  /** Complaints persisted against this neighbour at projection time. */
  readonly complaints?: number;
  readonly [key: string]: unknown;
}

/**
 * One counterparty reputation row as the community desk publishes it: the
 * score and band plus the persisted default, violation and last-update marks
 * behind them. Previously left as `unknown` on the wire.
 */
export interface ReputationEntryView {
  readonly counterpartyId: string;
  readonly score: number;
  readonly band: string;
  readonly defaults: number;
  readonly violations: number;
  readonly lastReason: string;
  readonly lastUpdateYearIndex: number;
  readonly lastUpdateDay: number;
}

/** Regulator standing as the community desk publishes it. */
export interface RegulatorStandingView {
  readonly id: string;
  readonly score: number;
  readonly band: string;
  readonly filings: number;
  readonly openViolations: number;
  readonly nextEnablingTool: string;
}

/** One persisted complaint hop in the community failure chain. */
export interface CommunityComplaintView {
  readonly id: string;
  readonly code: string;
  readonly kind: string;
  readonly source: string;
  readonly neighbourId?: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly standingDelta: number;
  readonly reportedText: string | null;
}

/** One row of the community standing ledger. */
export interface CommunityStandingLedgerRowView {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  readonly standing: number;
  readonly pricedStanding: number;
  readonly donatedPoints: number;
  readonly band: string;
  readonly complaints: number;
  readonly distanceKm: number;
}

/** One equipment loan on the community books. */
export interface CommunityEquipmentLoanView {
  readonly id: string;
  readonly machineId: string;
  readonly neighbourId: string;
  readonly direction: 'lend' | 'borrow';
  readonly condition: number;
  readonly dueDay: number;
  readonly yearIndex: number;
  readonly status: 'on_loan' | 'returned';
}

/**
 * Aggregate community standing as `desks.community.standing` publishes it:
 * average and band, the complaint chain, donations and the food-bank intake
 * meter, equipment loans and the per-neighbour standing ledger. Published as
 * an `unknown` blob before this contract existed.
 */
export interface CommunityStandingView {
  readonly averageStanding: number;
  readonly band: string;
  readonly complaintChain: readonly CommunityComplaintView[];
  readonly neighbourCount: number;
  readonly donationCount: number;
  readonly intakeRemainingUnits: number | null;
  readonly donationRules: {
    readonly kinds: readonly string[];
    readonly townMaxDistanceKm: number;
  };
  readonly intake: {
    readonly dailyCapUnits: number;
    readonly remainingUnits: number;
    readonly resetYearIndex: number;
    readonly resetDay: number;
  } | null;
  readonly equipmentLoans: readonly CommunityEquipmentLoanView[];
  readonly standingLedger: readonly CommunityStandingLedgerRowView[];
}

/** Co-op membership and capital account as the community slice publishes it. */
export interface CoopMembershipView {
  readonly equityCents: number;
  readonly valueCents: number;
  readonly membershipShares: number;
  readonly capitalCallCents: number;
  readonly cashPatronageCents?: number;
  readonly patronageDueCents: number;
  readonly deliveredBushels: number;
  readonly patronizedBushels: number;
  readonly standing: number;
  readonly band: string;
  readonly enablingTool: string;
  readonly prerequisite?: string;
  readonly communityTermsMultiplier: number;
  readonly communityTermsMultiplierLabel: string;
  readonly label: string;
  readonly patronageOnDeliveredCents: number;
  readonly cooldownDaysRemaining: number;
}

/** One active information subscription as the information desk reads it. */
export interface ActiveSubscriptionView {
  readonly subscriptionId: string;
  readonly kind: string;
  readonly startedYearIndex: number;
  readonly startedDay: number;
  readonly expiresYearIndex: number;
  readonly expiresDay: number;
  /** Fee the subscription charged when it started. */
  readonly costCents: number;
  readonly noiseMultiplier: number;
  readonly lagReductionDays: number;
}

/** Information desk: subscriptions in force plus the network's advisory read. */
export interface InformationDeskView {
  readonly activeSubscriptions?: readonly ActiveSubscriptionView[];
  /** Subscription offers with the lag they remove from covered advice reads. */
  readonly availableSubscriptions?: readonly {
    readonly id: string;
    readonly costCents: number;
    readonly noiseMultiplier: number;
    /** Expected combined noise multiplier if this plan is bought. */
    readonly expectedNoiseMultiplier?: number;
    /** Percent reduction from the current combined subscription noise. */
    readonly expectedNoiseReductionPct?: number;
    readonly durationDays: number;
    readonly coveredSourceIds: readonly string[];
    readonly enablingTool: string;
    readonly lagReductionDays: number;
  }[];
  readonly subscriptionNoiseMultiplier?: number;
  readonly coveredSourceIds?: readonly string[];
  /** Farm standing the advisor guidance is weighted by (cash, debt, line). */
  readonly standing?: {
    readonly standing: string;
    readonly cashCents: number;
    readonly debtCents: number;
    readonly operatingLineCents: number;
  };
  /** Retained advice reads by expiry state, from the engine's own dates. */
  readonly adviceReadExpiry?: {
    readonly expiring: readonly string[];
    readonly expired: readonly string[];
  };
  readonly [key: string]: unknown;
}

/** Published sensor option rows for the purchase form. */
export interface SensorCatalogView {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  readonly costCents: number;
  readonly installOwnerHours: number;
  readonly coverageAcres: number | null;
  readonly lifetimeDays: number;
  readonly noiseMultiplier: number;
  readonly description?: string;
}

/** Listed option series published for the market option chain. */
export interface OptionContractOfferView {
  readonly id: string;
  readonly name: string;
  readonly underlyingCropId: string;
  readonly kind: 'call' | 'put';
  readonly unit: string;
  readonly contractSize: number;
  readonly minStrikeCents: number;
  readonly maxStrikeCents: number;
  readonly premiumPct: number;
  readonly marginPct: number;
  readonly expiryMonth: number;
  readonly expiryDay: number;
}

/** Published agritourism offering rows for the booking form. */
export interface AgritourismOfferingView {
  readonly id: string;
  readonly label: string;
  readonly pricePerHeadCents: number;
  readonly labourMinutesPerHead: number;
  readonly maxHeadsPerDay: number;
  readonly seasonStartDay: number;
  readonly seasonEndDay: number;
  readonly standingDelta: number;
}

/** Published land-parcel candidate row for the buy-land picker. */
export interface ParcelCatalogView {
  readonly id: string;
  readonly name: string;
  readonly acres: number;
  readonly soilClass: string;
  readonly features: readonly string[];
  readonly startingLease: boolean;
  readonly annualRentCentsPerAcre: number | null;
  readonly purchasePriceCentsPerAcre: number | null;
}

/** Published market channel row for direct-sale pickers. */
export interface MarketChannelView {
  readonly id: string;
  readonly name: string;
  readonly channelType: string;
  readonly cropIds: readonly string[];
}

/** Static option catalogs the pickers consume instead of free-text ids. */
export interface CataloguesDeskView {
  readonly sensors?: readonly SensorCatalogView[];
  readonly agritourismOfferings?: readonly AgritourismOfferingView[];
  readonly parcels?: readonly ParcelCatalogView[];
  /** Published cash-rent band bracketing negotiated lease rates. */
  readonly rentBand?: {
    readonly minCentsPerAcre: number;
    readonly maxCentsPerAcre: number;
  };
  readonly channels?: readonly MarketChannelView[];
  readonly optionsContracts?: readonly OptionContractOfferView[];
  /** Published perennial training systems for the block-establish picker. */
  readonly trainingSystems?: readonly TrainingSystemView[];
  /** Published perennial crop profiles so crop pickers include them. */
  readonly perennialCrops?: readonly PerennialCropView[];
  /** Published farm security controls for the install-security picker. */
  readonly securityControls?: readonly SecurityControlView[];
  /** Published ecosystem-market programs for the biodiversity card and picker. */
  readonly ecosystemPrograms?: readonly EcosystemProgramView[];
  /** Published companion/cover crop profiles for the intercrop preview. */
  readonly intercropProfiles?: readonly {
    readonly id: string;
    readonly label: string;
    readonly seedCostCentsPerAcre: number;
    readonly competitionFactor: number;
    readonly nitrogenCreditKgHa: number;
    readonly forageKgHa: number;
  }[];
}

export interface TrainingSystemView {
  readonly id: string;
  readonly yieldFactor: number;
  readonly costFactor: number;
}

export interface PerennialCropView {
  readonly id: string;
  readonly label: string;
  readonly bearingAgeYears: number;
}

export interface SecurityControlView {
  readonly id: string;
  readonly label: string;
  readonly costCents: number;
  readonly coverage: number;
  readonly powerRequired: boolean;
  readonly persistenceDays: number;
}

/** One persisted water-right allocation and its annual use. */
export interface WaterRightView {
  readonly id: string;
  readonly sourceType: string;
  readonly acres: number;
  readonly annualLimitMl: number;
  readonly usedMl: number;
  readonly remainingMl: number;
  readonly priorityYear?: number;
  readonly expiresYearIndex?: number;
  readonly energyCostCentsPerKwh?: number;
}

export interface DeskViews {
  /** Static option catalogs shared by the entity pickers. */
  readonly catalogues?: CataloguesDeskView;
  /** Per-enterprise activation, state evidence, tools and levers. */
  readonly domainCoverage?: DomainCoverageView;
  readonly sales?: SalesDeskView;
  readonly storage?: StorageDeskView;
  readonly finance?: FinanceDeskView;
  readonly infrastructure?: InfrastructureDeskView;
  readonly apiary?: readonly ApiaryColonyView[];
  readonly community?: {
    readonly reputation?: readonly ReputationEntryView[];
    readonly regulatorStanding?: RegulatorStandingView;
    readonly coop?: CoopMembershipView;
    /** Per-neighbour detail: name, kind, distance, bearing, standing. */
    readonly neighbours?: readonly CommunityNeighbourView[];
    /** Aggregate standing: average, band, donations and intake. */
    readonly standing?: CommunityStandingView;
    /** Wind speed that raises a drift complaint, when neighbours exist. */
    readonly complaintWindThresholdMs?: number;
  };
  /**
   * Open incidents with their playbook remainder, deadline and daily loss.
   * `severity`, `eventId` and the opened day attribute the incident to the
   * weather event that opened it; `remainingActionOptions` carries the cost
   * the engine will charge for each outstanding response.
   */
  readonly incidents?: readonly {
    readonly id: string;
    readonly kind: string;
    readonly status: string;
    readonly openedDay?: number;
    readonly openedYearIndex?: number;
    readonly severity?: 'low' | 'medium' | 'high';
    readonly eventId?: string;
    readonly remainingActions: readonly string[];
    readonly remainingActionOptions?: readonly {
      readonly id: string;
      readonly label: string;
      readonly costCents: number;
    }[];
    readonly lateResponse?: boolean;
    readonly deadlineDay: number;
    readonly deadlineYearIndex?: number;
    readonly lossPerDayCents: number;
    readonly responseScore?: number;
  }[];
  readonly floodProtected?: {
    readonly machines: number;
    readonly structures: number;
  };
  /** Disaster recovery ceiling, aid pools and the advisory response recap. */
  readonly disaster?: DisasterDeskView;
  /** Nursery batches, readiness windows and the night-cold establishment estimate. */
  readonly transplants?: TransplantDeskView;
  readonly contractor?: ContractorDeskView;
  /** Trial balance and newest postings for the Money tab. */
  readonly ledger?: LedgerDeskView;
  readonly information?: InformationDeskView;
  /** Notebook sections, one bounded archive page and the scratchpad. */
  readonly memory?: MemoryDeskView;
  readonly marketReport?: unknown;
  readonly ecology?: {
    readonly wildlife?: WildlifeCatalogueView;
    readonly diversified?: DiversifiedDeskView;
  };
  readonly valueAdded?: ValueAddedDeskView;
  readonly postharvest?: PostharvestDeskView;
  readonly manure?: ManureDeskView;
  readonly ponds?: readonly PondView[];
  readonly beneficials?: BeneficialCatalogueView;
  /** Species-specific chores due now, as the husbandry projection reports them. */
  readonly speciesChores?: SpeciesChoresView;
  /** Pasture rotation board, stocking, reserves and grazing lease sheet. */
  readonly pasture?: PastureDeskView;
  readonly lender?: LenderDeskView;
  readonly tax?: TaxDeskView;
  /** Crop-insurance policies with the factors behind each guarantee. */
  readonly insurance?: InsuranceDeskView;
  /** FSA base acres, APH yield and filed-vs-planted evidence per crop. */
  readonly fsa?: FsaDeskView;
  readonly labour?: LabourDeskView;
  /** Negotiation room sessions, with the hidden walk-away band withheld. */
  readonly negotiation?: NegotiationDeskView;
  /** Conservation and hunting easements: enrollments, bands and clawback. */
  readonly landEnterprise?: LandEnterpriseDeskView;
  readonly farmPlan?: FarmPlanDeskView;
  /** Year-boundary carry-over, typed by the engine's own sections. */
  readonly carryover?: CarryoverView;
  readonly readiness?: unknown;
  readonly protectedLand?: unknown;
  /** Persisted water-right allocations with annual limit, use and expiry. */
  readonly waterRights?: readonly WaterRightView[];
  readonly crop?: CropDeskView;
  readonly market?: MarketDeskView;
  readonly flowerEnterprise?: FlowerEnterpriseView;
  /** Flower cooler capacity, service state and spoilage factor per cooler. */
  readonly flowerCooler?: readonly FlowerCoolerView[];
  readonly pest?: PestDeskView;
  readonly equipment?: EquipmentDeskView;
  /** Grade and premium readouts for milk, eggs, honey and certifications. */
  readonly quality?: QualityDeskView;
  /** Poultry next-step chips and the flocks behind them. */
  readonly poultry?: PoultryDeskView;
  /** Weather today, the seeded week and per-field outlooks. */
  readonly weather?: WeatherDeskView;
  /** Shared-market NPC capacity and demand for the arena. */
  readonly competitors?: CompetitorArenaSummaryView;
  /** Mustered herd-work sessions, cold chain and drench resistance. */
  readonly herdWork?: HerdWorkDeskView;
  /** Sprayer residue, stored product, notices, rinsate and contamination. */
  readonly sprayerHygiene?: SprayerHygieneView;
  /** Seed lots with SKU identity, purity gates and saved-seed holds. */
  readonly seed?: SeedDeskView;
  /** Bounded day activity: postings, events and the current-day transcript. */
  readonly activity?: ActivityDeskView;
  /** Work-board counts and the bounded work-order id list. */
  readonly logistics?: LogisticsDeskView;
}

/** One ledger posting recorded in the observation's day activity. */
export interface ActivityPostingView {
  readonly id: string;
  readonly memo: string;
  readonly phase: string;
  readonly tick: number;
  readonly entries: readonly {
    readonly accountId: string;
    readonly direction: string;
    readonly amountCents: number;
  }[];
}

/** One named event recorded in the observation's day activity. */
export interface ActivityEventView {
  readonly id: string;
  readonly eventId: string;
  readonly name: string;
  readonly phase: string;
  readonly severity?: string;
}

/** One provider/tool interaction summary for the current day. */
export interface ActivityTranscriptView {
  readonly tick: number;
  readonly phase: string;
  readonly round: number;
  readonly toolCalls: readonly string[];
  readonly errorCode: string | null;
}

/** Bounded day activity; totals reconcile the visible slice. */
export interface ActivityDeskView {
  readonly postings: readonly ActivityPostingView[];
  readonly events: readonly ActivityEventView[];
  readonly transcript?: readonly ActivityTranscriptView[];
  readonly postingCount: number;
  readonly eventCount: number;
  readonly transcriptCount?: number;
  readonly truncated?: boolean;
}

/** Work-board counts plus the bounded work-order id list. */
export interface LogisticsDeskView {
  readonly fieldCount: number;
  readonly workOrderCount: number;
  readonly workOrderIds: readonly string[];
  readonly workOrderIdsTruncated?: boolean;
  readonly queuedWorkOrders: number;
  readonly pausedWorkOrders: number;
  readonly pendingDeliveries: number;
  readonly enablingTool?: string;
}

/**
 * A value the Manure hub would show but the engine does not publish here.
 * The card prints `Not published` with this reason instead of guessing.
 */
export interface UnpublishedFieldView {
  readonly field: string;
  readonly reason: string;
}

/** One storage facility as the Manure hub card reads it. */
export interface ManureFacilityView {
  readonly id: string;
  readonly kind: string;
  readonly label: string;
  readonly capacityKg: number;
  readonly levelKg: number;
  readonly fillPct: number;
  readonly freeboardKg: number;
  readonly daysToFull: number;
  readonly overflowFineCents: number;
  readonly conditionPct: number;
  readonly enablingTool?: string;
}

/** One compost windrow with its cure progress. */
export interface ManureWindrowView {
  readonly id: string;
  readonly facilityId: string;
  readonly feedstockKg: number;
  readonly finishedKg: number;
  readonly turnCount: number;
  readonly temperatureC: number;
  readonly cured: boolean;
  readonly stage: 'turning' | 'curing' | 'ready';
  readonly ageDays: number;
  readonly cureTargetDays: number;
  readonly lastTurnDay: number;
  readonly lastTurnYearIndex?: number;
}

/** One manure application with its nutrient credit and efficacy. */
export interface ManureApplicationView {
  readonly id: string;
  readonly fieldId: string;
  readonly herdId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly manureKg: number;
  readonly acres: number;
  readonly applicationMethod: string;
  readonly appliedNitrogenLb: number;
  readonly phosphorusP2o5Lb: number;
  readonly potassiumK2oLb: number;
  readonly efficacyFactor?: number;
  readonly setbackBreach?: boolean;
  readonly setbackWarnings?: readonly string[];
  readonly enablingTool?: string;
}

/** Storage mass in, out and still on hand. */
export interface ManureMassLedgerView {
  readonly filledKg: number;
  readonly appliedKg: number;
  readonly hauledKg: number;
  readonly windrowFeedKg: number;
  readonly clampLossKg: number;
}

/** One dead-stock record as the Manure hub reads it. */
export interface ManureCarcassView {
  readonly herdId: string;
  readonly deathDay: number;
  readonly deadlineHours: number;
  readonly disposed: boolean;
  readonly daysSinceDeath: number;
  readonly enablingTool: string;
}

/** Manure storage, compost, land return and compliance slice. */
export interface ManureDeskView {
  readonly facilities: readonly ManureFacilityView[];
  readonly storageKinds: readonly {
    readonly kind: string;
    readonly label: string;
    readonly overflowFineCents: number;
  }[];
  readonly windrows: readonly ManureWindrowView[];
  readonly applications: readonly ManureApplicationView[];
  readonly massLedger?: ManureMassLedgerView;
  readonly mmp: {
    readonly planFiled: boolean;
    readonly annualUpdateDue: boolean;
    readonly annualUpdateOverdue: boolean;
    readonly overduePenaltyCents: number;
    readonly recordCount: number;
    readonly thresholdAu: number;
    /** True when the farm crosses the animal-unit filing threshold. */
    readonly mmpRequired?: boolean;
    /** Quoted initial filing fee the next filing would charge. */
    readonly initialFilingFeeQuoteCents?: number;
    /** Quoted annual fee from the calibrated per-AU schedule. */
    readonly annualFeeQuoteCents?: number;
    readonly annualFeeDueCents?: number;
    readonly annualUpdateStatus?: string;
    readonly annualFeeCentsPerAu?: number;
    readonly annualFeeMinCents?: number;
    readonly annualFeeCapCents?: number;
    /** Current effective animal units the engine derives from capacity and herd. */
    readonly effectiveAnimalUnits?: number;
    /** Animal-unit threshold that triggers a construction-permit review. */
    readonly constructionPermitAuThreshold?: number;
    readonly constructionPermitRequired?: boolean;
    readonly constructionPermitFeeQuoteCents?: number;
    readonly initialFeePaid: boolean;
    readonly anniversaryMonth: number | null;
    /**
     * Day of the crop year the annual update is due, from the filed plan's
     * anniversary date. Null when no plan is filed or the date is unknown.
     */
    readonly annualUpdateDeadlineDay?: number | null;
    readonly lastAnnualFeePaidYearIndex?: number;
    readonly lastFiling?: {
      readonly id: string;
      readonly kind: 'initial' | 'annual_update';
      readonly yearIndices: readonly number[];
      readonly animalUnitCapacity: number;
      readonly feeCents: number;
      readonly retainedThroughYearIndex: number;
      readonly filedYearIndex: number;
      readonly filedDay: number;
    };
    readonly enablingTool?: string;
  };
  /** Pollution-liability rider cover persisted on the farm. */
  readonly pollutionRider?: {
    readonly active: boolean;
    readonly capCents: number;
    readonly premiumCents: number;
  };
  /** Dead-stock rows with their disposal deadline, from the sales slice. */
  readonly carcass?: readonly ManureCarcassView[];
  /** Recorded winter-spread emergency DNR variance for the current crop year. */
  readonly winterVariance?: {
    readonly id: string;
    readonly issuedYearIndex: number;
    readonly issuedDay: number;
    readonly status: 'active' | 'expired';
  };
  readonly unpublished: readonly UnpublishedFieldView[];
  /** Seasonal haul count against the engine's per-year cap. */
  readonly haulsThisYear?: number;
  readonly haulLimitPerYear?: number;
  /** Registered storage-facility count against the record cap. */
  readonly facilityCount?: number;
  readonly facilityCap?: number;
}

/** One owned value-added line and its remaining daily capacity. */
export interface ProcessingLineView {
  readonly id: string;
  readonly kind: string;
  readonly label: string;
  readonly capacityKgPerDay: number;
  readonly usedTodayKg: number;
  readonly remainingKg: number;
  readonly yieldRatio: number;
  readonly shelfLifeDays: number;
  readonly salePriceCentsPerKg: number;
  readonly inputProductId: string;
  readonly inputAliases: readonly string[];
  readonly capitalCents: number;
  /** Engine labour rate for this line, minutes of work per kg consumed. */
  readonly labourMinutesPerKg?: number;
  /** Engine energy charge per kg consumed, in cents. */
  readonly energyCentsPerKg?: number;
  /** Published value-added labour rate, cents per minute. */
  readonly labourCentsPerMinute?: number;
}

/** One finished batch with its dated shelf life. */
export interface ProcessingBatchView {
  readonly id: string;
  readonly lineId: string;
  readonly outputLotId: string;
  readonly kind: string;
  readonly producedYearIndex: number;
  readonly producedDay: number;
  readonly shelfLifeDays: number;
  readonly spoiled: boolean;
  readonly sourceLotId?: string;
  /** Grade of the consumed raw lot, when published. */
  readonly sourceGrade?: string;
  /** Value of the consumed raw lot, cents. */
  readonly sourceValueCents?: number;
  readonly processedKg?: number;
  /** Input kg consumed by the batch (alias of processedKg). */
  readonly inputKg?: number;
  /** Output kg when the finished good is weighed in kg. */
  readonly outputKg?: number;
  /** Input minus output kg for this batch. */
  readonly trimLossKg?: number;
  readonly ageDays?: number;
  readonly daysToExpiry?: number;
  readonly outputQuantity?: number;
  readonly outputUnit?: string;
  readonly outputValueCents?: number;
  readonly outputProductId?: string;
  readonly outputGrade?: string;
}

/** One processed lot on hand with its register price. */
export interface FinishedGoodView {
  readonly lotId: string;
  readonly productId: string;
  readonly quantity: number;
  readonly unit: string;
  readonly valueCents: number;
  readonly grade?: string;
  readonly sourceLotId?: string;
  readonly registerPriceCentsPerKg?: number;
  readonly estimatedRevenueCents?: number;
  readonly spoiled?: boolean;
  readonly salvageValueCents?: number;
}

/** One buildable line profile for the shop and compare strip. */
export interface ProcessingLineProfileView {
  readonly kind: string;
  readonly label: string;
  readonly capitalCents: number;
  readonly capacityKgPerDay: number;
  readonly yieldRatio: number;
  readonly shelfLifeDays: number;
  readonly salePriceCentsPerKg: number;
  readonly inputProductId: string;
  readonly inputAliases: readonly string[];
  readonly labourMinutesPerKg: number;
  readonly energyCentsPerKg: number;
  /** Published value-added labour rate, cents per minute. */
  readonly labourCentsPerMinute?: number;
}

/** Value-added lines, batches and finished goods. */
export interface ValueAddedDeskView {
  readonly hasLines: boolean;
  readonly lineCount: number;
  readonly maxLines: number;
  readonly batchCount: number;
  readonly batchesInFlight: number;
  readonly spoiledBatches: number;
  readonly lines: readonly ProcessingLineView[];
  readonly batches: readonly ProcessingBatchView[];
  readonly finishedLots: readonly FinishedGoodView[];
  readonly lineCatalog: readonly ProcessingLineProfileView[];
}

/** One packhouse line with its remaining capacity today. */
export interface PostharvestLineView {
  readonly id: string;
  readonly kind: string;
  readonly capacityKgPerDay: number;
  readonly remainingKg: number;
}

/** One graded crop lot and its dated shelf life. */
export interface GradedLotView {
  readonly lotId: string;
  readonly grade: string | null;
  /** Grade the lot carried before this grading step changed it. */
  readonly preProcessingGrade?: string | null;
  readonly ageDays: number;
  readonly shelfLifeDays: number;
  readonly quantity?: number;
  readonly unit?: string;
  readonly valueCents?: number;
  readonly spoiled: boolean;
  readonly enablingTool: string;
}

/** Packhouse lines and graded lots. */
export interface PostharvestDeskView {
  readonly lineCount: number;
  readonly maxLines: number;
  readonly processedKgToday: number;
  readonly lines: readonly PostharvestLineView[];
  readonly gradedLots: readonly GradedLotView[];
  /** Flower bunches on hand by sale grade, so the florist bench sees the mix. */
  readonly flowerGradeCounts?: Readonly<Record<string, number>>;
  /** Flower bunches not yet graded, awaiting `process_harvest_lot`. */
  readonly flowerUngradedBunches?: number;
  /** Next tool for the pending flower grade work. */
  readonly flowerNextEnablingTool?: string;
}

/** One fish pond as the Animals desk card reads it. */
export interface PondView {
  readonly id: string;
  readonly fieldId: string;
  readonly acres: number;
  readonly fingerlings: number;
  readonly daysGrowing: number;
  readonly growthDays?: number;
  readonly daysPastMaturity?: number;
  readonly daysRemaining: number;
  readonly harvestReady: boolean;
  readonly healthPct: number;
  readonly survivalPct?: number;
  readonly ration?: string;
  readonly oxygenPct?: number;
  readonly diseasePressurePct?: number;
  readonly conditionPct?: number;
  readonly waterLPerAcreToday?: number;
  readonly waterLToday?: number;
  /** Litres actually delivered on the last stocked Night. */
  readonly waterDeliveredLToday?: number;
  /** Share of the daily water demand that was short on the last Night. */
  readonly waterShortagePct?: number;
  /** Bounded harvest residue left on the pond, and its disposal charge. */
  readonly residueLb?: number;
  readonly residueDisposalCents?: number;
  readonly residueDigested?: boolean;
  /** Active named disease episode and its treatment window. */
  readonly diseaseName?: string | null;
  readonly diseaseSeverityPct?: number;
  readonly diseaseDaysRemaining?: number;
  readonly diseaseTreatmentDaysRemaining?: number;
  /** Runoff contamination pressure carried into the pond. */
  readonly contaminationPct?: number;
  /** Worst single-Night mortality on the pond. */
  readonly worstNightDeaths?: number;
  readonly seasonStartDay?: number;
  readonly seasonEndDay?: number;
  readonly growthTargetDays?: number;
  /** Estimated harvested weight from the engine's harvest pricing formula. */
  readonly estimatedHarvestLb?: number;
  readonly harvestEstimateBasis?: string;
  readonly inSeason?: boolean;
  readonly lateHarvestMortalityEstimatePct?: number;
  readonly grade?: 'A' | 'B' | 'C';
  readonly gradeBasis?: string;
  readonly gradeSettlementInput?: boolean;
  /** Tool that harvests this pond now, or tends it if not yet ready. */
  readonly enablingTool?: string;
}

/** One species-specific chore the Animals desk can act on. */
export interface SpeciesChoreView {
  readonly id: string;
  readonly choreId: string;
  /** Herd the due chore applies to, so the card can preselect it. */
  readonly herdId?: string;
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly requires: string;
  readonly enablingTool: string;
  readonly dueDay: number;
}

/** Due species chores plus the count the projection capped at. */
export interface SpeciesChoresView {
  readonly due: number;
  readonly chores: readonly SpeciesChoreView[];
}

/** One beneficial organism the release tool accepts. */
export interface BeneficialProfileView {
  readonly id: string;
  readonly name?: string;
  readonly targetPestIds: readonly string[];
  /** What the targets are: pest guilds today; no disease target published. */
  readonly targetKind?: 'pest' | 'disease';
  readonly efficacy: number;
  readonly costCentsPerAcre: number;
  readonly persistenceDays: number;
  /** Provisional-register row backing the efficacy band. */
  readonly provenanceId?: string;
  readonly provisional?: boolean;
}

export interface BeneficialCatalogueView {
  readonly profiles: readonly BeneficialProfileView[];
  /** Active-release cap per field, from the engine constant. */
  readonly maxActivePerField?: number;
  readonly enablingTool?: string;
  /** Active releases across fields, with the engine's settlement suppression. */
  readonly releases?: readonly BeneficialReleaseView[];
  /** Per-field cap accounting (active / max / remaining). */
  readonly fieldCaps?: readonly BeneficialFieldCapView[];
  /** Strongest active release per field, when one is active. */
  readonly strongestByField?: readonly BeneficialStrongestView[];
}

/** Active-release cap accounting for one field. */
export interface BeneficialFieldCapView {
  readonly fieldId: string;
  readonly active: number;
  readonly max: number;
  readonly remaining: number;
}

/** Strongest active release on one field. */
export interface BeneficialStrongestView {
  readonly fieldId: string;
  readonly id: string;
  readonly beneficialId: string;
  readonly efficacy: number;
  readonly targetPestIds: readonly string[];
}

/** One active beneficial release on a field. */
export interface BeneficialReleaseView {
  readonly fieldId: string;
  readonly id: string;
  readonly beneficialId: string;
  readonly targetPestIds: readonly string[];
  readonly targetKind?: 'pest' | 'disease';
  readonly daysRemaining: number;
  readonly untilDay?: number;
  /** True when the persistence window was clipped at the year boundary. */
  readonly windowTruncated?: boolean;
  readonly suppression: number;
  readonly provenanceId?: string;
  readonly provisional?: boolean;
  /** Inventory lot drawn down by this release, when one was consumed. */
  readonly consumedLotId?: string;
  readonly enablingTool: string;
}

/** One vertebrate species profile and its break-even pressure. */
export interface WildlifeSpeciesProfileView {
  readonly id: string;
  readonly name: string;
  readonly crops: readonly string[];
  readonly peakDay: number;
  readonly spreadDays: number;
  readonly vulnerableFromDay: number;
  readonly vulnerableToDay: number;
  readonly bandStartDay?: number;
  readonly bandEndDay?: number;
  readonly damagePerAnimalDay: number;
  readonly economicThreshold: number;
  /** Flock phase for the run day from the engine season rule. */
  readonly flockPhase?: string;
}

/** Wildlife control catalogue and species profiles the Pest desk reads. */
export interface WildlifeCatalogueView {
  readonly controls: readonly {
    readonly id: string;
    readonly name: string;
    readonly targetIds: readonly string[];
    readonly costCentsPerAcre: number;
    readonly efficacy: number;
    readonly persistenceDays: number;
    readonly habituationPerDay: number;
  }[];
  readonly species?: readonly WildlifeSpeciesProfileView[];
  readonly maxControlsPerField?: number;
  /** Engine cap on one field's damage share (18% today), never the prompt's. */
  readonly maxDamageShare?: number;
  readonly cropValueCentsPerAcre?: number;
  readonly enablingTool?: string;
}

export interface CropDeskView {
  readonly fieldHistory: readonly FieldHistoryView[];
  /** Published per-field runoff, erosion, leaching and ponding rows. */
  readonly soilBalance?: readonly FieldSoilBalanceView[];
  /** Crop mix the rotation checker reads, with its field count. */
  readonly rotation?: RotationDeskView;
  /** Perennial payback alerts; advisory and never settlement input. */
  readonly perennialPayback?: readonly DeskAlertView[];
}

/** Crop mix and field count behind the rotation checker. */
export interface RotationDeskView {
  readonly crops: readonly string[];
  readonly fieldCount: number;
  readonly enablingTool: string;
  readonly truncated?: boolean;
}

/**
 * One projected engine alert, narrowed to the identity and actionable fields a
 * desk renders. Message text is capped like every other desk string.
 */
export interface DeskAlertView {
  readonly id: string;
  readonly kind?: string;
  readonly severity?: string;
  readonly message: string;
  readonly basis?: string;
  readonly settlementInput?: boolean;
  readonly code?: string;
  readonly enablingTool?: string;
}

/**
 * One served context alert on the wire. The server forwards the engine
 * `AlertObservation` whole, so the incident playbook fields (remaining
 * actions, containment deadline, daily loss, response score and advice
 * confidence) travel with the message and are typed here rather than read as
 * an untyped record.
 */
export interface ContextAlertView {
  readonly id: string;
  readonly kind?: string;
  readonly message: string;
  readonly severity?: string;
  readonly status?: string;
  readonly basis?: string;
  readonly settlementInput?: boolean;
  readonly expiresAtTick?: number;
  readonly requires?: string;
  readonly enablingTool?: string;
  readonly data?: Readonly<Record<string, unknown>>;
  readonly remainingActions?: readonly string[];
  readonly deadlineDay?: number;
  readonly lossPerDayCents?: number;
  readonly responseScore?: number;
  readonly confidence?: number;
  readonly arrivalDay?: number;
  readonly arrivalYearIndex?: number;
  readonly briefQuality?: number;
  readonly conflictOfInterest?: boolean;
  readonly costCents?: number;
  readonly suggestion?: string;
}

export interface MarketDeskView {
  readonly events: readonly MarketEventView[];
  readonly recentCloses: readonly MarketCloseView[];
  /**
   * Deeper close history for same-calendar-day seasonal comparisons. The
   * bounded `recentCloses` tail stays small; this slice carries enough prior
   * years for `seasonalBaseline`/`seasonalBand` to find earlier samples.
   */
  readonly seasonalCloses?: readonly MarketCloseView[];
  readonly spikeMultiplier?: number;
  readonly futuresCurve: readonly FuturesCurveView[];
  /** Active input-market supply shocks with their published price effect. */
  readonly supplyShocks?: readonly SupplyShockView[];
  /** Forecast calibration read, labelled advisory and excluded from settlement. */
  readonly forecastCalibration?: ForecastCalibrationView;
}

/**
 * Forecast calibration summary: how many forecast subjects resolved and how
 * wide their errors spread. It is an advisory label, never a settlement input.
 */
export interface ForecastCalibrationView {
  readonly basis: string;
  readonly settlementInput: boolean;
  readonly subjects: readonly string[];
  readonly count: number;
  readonly resolvedCount: number;
  readonly spreadPct: number;
  readonly enablingTool: string;
  readonly truncated?: boolean;
}

/** One active supply-chain or infrastructure shock from persisted state. */
export interface SupplyShockView {
  readonly id: string;
  readonly shockId: string;
  readonly category: string;
  readonly severity: number;
  readonly priceMultiplier?: number;
  readonly rationingPct?: number;
  readonly affectedProductIds?: readonly string[];
  readonly affectedProductCategories?: readonly string[];
  readonly expiresYearIndex: number;
  readonly expiresDay: number;
}

/** Forward futures quotes for one bushel crop across delivery horizons. */
export interface FuturesCurveView {
  readonly cropId: string;
  readonly spotCents: number;
  readonly points: readonly {
    readonly deliveryDay: number;
    readonly daysAhead: number;
    readonly quoteCents: number;
  }[];
}

/**
 * One crop-protection product label as the engine publishes it. Rate and wind
 * magnitudes are provisional engine values (catalog units L/ac and m/s), so
 * both the catalog unit and its converted display unit are carried.
 */
export interface CropProtectionLabelView {
  readonly productId: string;
  readonly maxRateLPerAcre: number;
  readonly annualMaxRateLPerAcre?: number;
  readonly maxWindMs: number;
  readonly maxWindMph: number;
  readonly phiDays: number;
  readonly reiHours: number;
  readonly rainfastHours: number;
  readonly bufferM: number;
  readonly plantBackDays?: number;
  readonly stageCutoffStage?: string;
  readonly stageWindow?: readonly string[];
  readonly restrictedUse?: boolean;
  readonly bloomRestricted: boolean;
  readonly crops?: readonly string[];
  readonly minTemperatureF?: number;
  readonly maxTemperatureF?: number;
}

export interface PestDeskView {
  readonly fieldPests: readonly {
    readonly fieldId: string;
    readonly cropId?: string;
    /** Catalog crop value per acre (yield ceiling x base price), cents. */
    readonly cropValueCentsPerAcre?: number;
    /** Latest scouting observation on the field, when one is on record. */
    readonly lastScoutedYearIndex?: number;
    readonly lastScoutedDay?: number;
    /** Predicted flowering day for a susceptible stage, when the engine publishes it. */
    readonly predictedFloweringDay?: number;
    /** Persisted leaf-wetness hours for the stand, from the crop observation. */
    readonly leafWetnessHours?: number;
    /** Persisted infection pressure, 0..1. */
    readonly infectionPressure?: number;
    /** Stage-based canopy susceptibility share, 0..1. */
    readonly canopySusceptibility?: number;
    readonly profiles: readonly FieldPestView[];
  }[];
  /** Engine crop-protection labels; magnitudes are provisional, never gates. */
  readonly labels?: readonly CropProtectionLabelView[];
  /** Engine crop stage ladder used to interpret label cut-off stages. */
  readonly stageLadder?: readonly string[];
  /** REI entry-mode words the engine recognises. */
  readonly reiModes?: readonly string[];
  /** Where the label magnitudes come from, for the panel's basis line. */
  readonly labelBasis?: string;
}

export interface EquipmentDeskView {
  readonly forageLots: readonly ForageLotView[];
  readonly forageWindrows: readonly ForageWindrowView[];
  /** Published early-cut premium and rain haircut multipliers for hay. */
  readonly forageEarlyCutPremium?: number;
  readonly forageRainPriceFactor?: number;
  /** Engine verdict on whether the next three days allow mowing. */
  readonly forageCutWindow?: {
    readonly canCut: boolean;
    readonly detail: string;
  };
  readonly dryer?: DryerAssetView;
  /** Persisted drying batch queue, oldest first, from the engine. */
  readonly dryingBatches?: readonly DryingBatchView[];
  readonly fuel?: FuelDeskView;
  /** Dealer catalog rows for the shop browser, bounded and typed. */
  readonly dealerMachines?: readonly DealerMachineView[];
}

/**
 * One catalog machine as the dealer browser reads it. Every number is the
 * catalog's own; a null catalog value is omitted rather than zeroed.
 */
export interface DealerMachineView {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  readonly tier: string;
  readonly powerHp?: number;
  readonly requiredPowerHp?: number;
  readonly workingWidthM?: number;
  readonly workingSpeedKph?: number;
  readonly acresPerHour?: number;
  readonly fuelLPerHour?: number;
  readonly grainTankBu?: number;
  readonly payloadTons?: number;
  readonly purchasePriceCents: number;
  readonly usedPriceCents?: number;
  /** Condition a used unit on this listing arrives in, as a 0-100 percent. */
  readonly usedCondition?: number;
  /** Engine hours a used unit on this listing arrives with. */
  readonly usedEngineHours?: number;
  readonly leaseCentsPerMonth?: number;
  /** Months billed on the standard lease for this listing. */
  readonly leaseTermMonths?: number;
  readonly leadTimeDays: number;
  readonly capabilities: readonly string[];
  readonly cropScope: readonly string[];
}

/** Yard diesel, the machine reserve positions and the delivered quote. */
export interface FuelDeskView {
  readonly yardDieselL: number;
  readonly yardCapacityL?: number;
  readonly quoteCentsPerL?: number;
  /** Yard delivery surcharge per litre, from the engine pricing table. */
  readonly deliveryFeeCentsPerL?: number;
  /** Extra cents per litre at the elevator pump instead of the yard tank. */
  readonly elevatorPumpPremiumCentsPerL?: number;
  /** Bulk discount ladder, largest tier first; the depot highlights one. */
  readonly bulkTiers?: readonly {
    readonly minLitres: number;
    readonly discountRate: number;
  }[];
  readonly lowReserveCount: number;
  readonly machines: readonly FuelMachineView[];
  /** Scheduled yard fuel orders waiting for their morning delivery. */
  readonly pendingDeliveries?: readonly {
    readonly id: string;
    readonly dueYearIndex: number;
    readonly dueDay: number;
    readonly quantity?: number;
    readonly unit?: string;
    readonly amountCents?: number;
    readonly supplierId?: string;
    readonly inventoryLotId?: string;
  }[];
  readonly enablingTool?: string;
}

/** One machine tank with the unreachable reserve floor separated out. */
export interface FuelMachineView {
  readonly machineId: string;
  readonly fuelL: number;
  readonly reserveL: number;
  readonly usableFuelL: number;
  readonly lowReserve: boolean;
  readonly alertCode?: string;
}

/** Persisted on-farm grain dryer asset and its service state. */
export interface DryerAssetView {
  readonly id: string;
  readonly capacityBuPerHour: number;
  readonly fuelLitresPerBu: number;
  readonly conditionPct?: number;
  readonly outOfService?: boolean;
  readonly airTemperatureC?: number;
  /** Engine-safe drying-air ceiling, published so the card can compare. */
  readonly maxAirTemperatureC?: number;
  /** Stricter ceiling the engine applies to dry beans. */
  readonly dryBeanMaxAirTemperatureC?: number;
  readonly fuelGallonsAvailable?: number;
  readonly fullResaleValueCents?: number;
}

export interface MarketPriceView {
  readonly productId: string;
  readonly priceCents: number;
  /** Unshocked engine close, when the market publishes one. */
  readonly basePriceCents?: number;
  readonly changeCents?: number;
  /** Crop-year day the quote was observed, so a row is never undated. */
  readonly day?: number;
  /** Whole days between the market close behind this quote and the farm clock. */
  readonly quoteAgeDays?: number;
  /** Catalog price unit for the product, when one is published. */
  readonly unit?: string;
  /** Source id and label behind the base quote, when published. */
  readonly sourceId?: string;
  readonly sourceLabel?: string;
  readonly confidence?: string;
  /** Catalog citation behind the base quote, when the engine publishes one. */
  readonly citation?: string;
}

/** Bounded machine detail for the equipment desk and care wizard. */
export interface MachineView {
  readonly machineId: string;
  readonly name: string;
  /** Catalog machine id behind this asset, when one is bound. */
  readonly equipmentId?: string;
  /** Catalog performance tier (T1-T3 in the shipped catalog). */
  readonly tier?: string;
  /** Rated engine power in horsepower, from the catalog row. */
  readonly powerHp?: number;
  /** Power this implement needs from its tractor, from the catalog row. */
  readonly requiredPowerHp?: number;
  /** Working width in metres, from the catalog row. */
  readonly workingWidthM?: number;
  readonly condition: number;
  readonly engineHours?: number | null;
  readonly lastServiceEngineHours?: number;
  readonly serviceDue?: boolean;
  /** Engine routine-service cadence in operating hours (100 h). */
  readonly serviceIntervalHours?: number;
  /** Engine routine-service cadence in road kilometres (500 km). */
  readonly serviceDistanceKm?: number;
  /** Engine hours remaining until routine service. */
  readonly hoursUntilService?: number;
  /** Operating-hour meter reading at which routine service is next due. */
  readonly nextServiceHours?: number;
  readonly purchaseCostCents?: number;
  readonly resaleValueCents: number;
  readonly fullConditionValueCents?: number;
  readonly leased?: boolean;
  readonly leaseExpiryDay?: number;
  readonly leaseExpiryYearIndex?: number;
  readonly outOfService?: boolean;
  readonly repairTimeDays?: number;
  readonly repairVendor?: 'yard' | 'dealer';
  readonly attachmentId?: string;
  readonly headerId?: string;
  /** Factory options fitted to the unit, e.g. lime_spreader_kit. */
  readonly installedOptions?: readonly string[];
  readonly installedFieldId?: string;
  readonly leadTimeDays?: number;
  readonly availableDay?: number;
  readonly availableYearIndex?: number;
  readonly partsStatus?: string;
  readonly workshopJobId?: string;
  readonly expressRequested?: boolean;
  readonly fuelTankL?: number;
  readonly fuelCapacityL?: number;
  readonly fuelPct?: number;
  readonly winterDiesel?: boolean;
  readonly grainTankBu?: number;
  readonly grainTankCapacityBu?: number;
  readonly onLoanTo?: string;
  readonly odometerKm?: number;
  readonly laidUp?: boolean;
  /** Covered-storage structure holding a laid-up machine. */
  readonly layUpStructureId?: string;
  readonly layUpYearIndex?: number;
  readonly layUpThroughYearIndex?: number;
  /** True while the machine sits on high ground for a flood window. */
  readonly floodSafe?: boolean;
  /** Last day of the flood protection, when one was bought. */
  readonly floodProtectedThroughDay?: number;
  readonly floodProtectedYearIndex?: number;
  /** Event that last damaged this machine, so a receipt can be attributed. */
  readonly lastFloodDamageEventId?: string;
  readonly lastFloodDamageYearIndex?: number;
  /** Catalog machine kind (tractor, loader, combine...). */
  readonly kind?: string;
  /** Catalog mount style (tractor, combine, self_propelled). */
  readonly mount?: string;
  /** Crops this machine is scoped to; empty means unrestricted. */
  readonly cropScope?: readonly string[];
  /** Rated loader lift capacity in tonnes, from the catalog row. */
  readonly ratedLoadT?: number;
  /** Construct sub-tasks this loader or attachment can run. */
  readonly suitableConstructTasks?: readonly string[];
  /** Catalog payload in tonnes. */
  readonly payloadTons?: number;
  /** Catalog working speed in km/h. */
  readonly workingSpeedKph?: number;
  /** Catalog work rate in acres per hour. */
  readonly acresPerHour?: number;
  /** Catalog fuel burn in litres per hour. */
  readonly fuelLPerHour?: number;
  /** Catalog lease rate per month in cents. */
  readonly leaseCentsPerMonth?: number;
  /** Catalog used-unit price in cents, when the dealer offers one. */
  readonly usedPriceCents?: number;
  /** Catalog dry implement weight in kilograms. */
  readonly implementWeightKg?: number;
  /** Crop-year day the machine order was placed. */
  readonly orderedDay?: number;
  readonly orderedYearIndex?: number;
  /** Tick the machine becomes ready after a workshop job. */
  readonly readyTick?: number;
  /** Crop-year day the machine was laid up. */
  readonly layUpDay?: number;
  /** Cold-start failure risk for the current cold night, percent. */
  readonly coldStartRiskPct?: number;
  /** Wear multiplier the last cold/freeze night applied to this machine. */
  readonly appliedWearMultiplier?: number;
  /** Freezing nights this crop-year charged condition to this machine. */
  readonly coldExposureCount?: number;
  readonly lastColdExposureDay?: number;
  readonly lastColdExposureYearIndex?: number;
  /** Known calibration routines from the engine table, even when never stamped. */
  readonly calibrationKinds?: readonly MachineCalibrationKindView[];
  /** Shop parts lines with on-hand and inbound quantities. */
  readonly parts?: readonly MachinePartView[];
  /** Workshop jobs bound to this machine, newest first. */
  readonly workshopJobs?: readonly MachineWorkshopJobView[];
  /** Paused operator-held work orders bound to this machine. */
  readonly pausedWorkOrderIds?: readonly string[];
  /** Whole calendar years since acquisition (or the hours proxy), when known. */
  readonly ageYears?: number;
  /** Crop-year day the machine was acquired, when stamped. */
  readonly acquiredDay?: number;
  readonly acquiredYearIndex?: number;
  /** Seeded auction estimate for the current market day, when priced. */
  readonly auctionEstimate?: MachineAuctionEstimateView;
  /** Vendor/express repair comparison rows for the default gain. */
  readonly repairOptions?: readonly MachineRepairOptionView[];
  /** Completed service/repair history and the spend behind it. */
  readonly repairHistory?: {
    readonly completedRepairs: number;
    readonly completedServices: number;
    readonly repairSpendCents: number;
    readonly openJobs: number;
    readonly lastCompletedDay?: number;
    readonly lastCompletedYearIndex?: number;
  };
  readonly calibration?: readonly MachineCalibrationView[];
}

/** One seeded auction estimate: hammer, commission, transport and net. */
export interface MachineAuctionEstimateView {
  /** Engine book value the hammer was priced from. */
  readonly bookCents: number;
  /** Seeded hammer estimate for the current market day. */
  readonly hammerCents: number;
  readonly commissionCents: number;
  readonly transportCents: number;
  readonly netCents: number;
  /** Flat relist fee charged if the reserve is missed and the lot relists. */
  readonly relistFeeCents?: number;
  /** Market-day noise applied to the book basis, as a fraction. */
  readonly noisePct: number;
  /** Crop-year day the estimate was priced for, so the card is dated. */
  readonly marketDay: number;
  readonly marketYearIndex: number;
}

/** One priced repair option from the engine repair-quote authority. */
export interface MachineRepairOptionView {
  readonly vendor: 'yard' | 'dealer';
  readonly express: boolean;
  readonly conditionGainApplied: number;
  readonly conditionAfter: number;
  readonly partsCents: number;
  readonly labourCents: number;
  readonly totalCents: number;
  readonly days: number;
  readonly resaleBeforeCents: number;
  readonly resaleAfterCents: number;
  readonly valueGainCents: number;
  readonly netNavCents: number;
  readonly partsInStock: boolean;
}

export interface MachineCalibrationView {
  readonly kind: string;
  readonly lastCalibratedDayOrdinal: number;
  /** Days between routines for this kind, from the engine calibration table. */
  readonly intervalDays?: number;
  /** Day ordinal the next routine is due on. */
  readonly dueDayOrdinal?: number;
  /** True when the engine's calibration debit applies on the current day. */
  readonly overdue?: boolean;
}

/** One engine calibration routine offered even before a machine is stamped. */
export interface MachineCalibrationKindView {
  readonly kind: string;
  readonly intervalDays: number;
}

/** One shop parts line as a machine's repair detail reads it. */
export interface MachinePartView {
  readonly partId: string;
  readonly label: string;
  readonly quantity: number;
  readonly onHand: number;
  readonly inbound: number;
  readonly arrivesDay?: number;
  readonly arrivesYearIndex?: number;
}

/** One workshop job bound to a machine, with its quoted price and gain. */
export interface MachineWorkshopJobView {
  readonly jobId: string;
  readonly kind: 'repair' | 'service';
  readonly complete: boolean;
  readonly quoteCents: number;
  readonly labourHours: number;
  readonly conditionGain: number;
  readonly readyDay: number;
  readonly readyYearIndex: number;
  /** Crop-year day the job was opened, so timing can be compared. */
  readonly openedDay?: number;
  readonly openedYearIndex?: number;
  readonly partId?: string;
}

/** One field's bounded crop history and rotation readouts. */
export interface FieldHistoryView {
  readonly fieldId: string;
  readonly seasons: readonly {
    readonly cropId: string;
    readonly yearIndex: number;
    readonly yieldPerAcre?: number;
  }[];
  readonly distinctCrops: number;
  readonly diversityIndex?: number;
  /** Crop-years with no recorded crop between the earliest and latest season. */
  readonly gapYears?: readonly number[];
  readonly rotation?: RotationAcceptanceView;
}

/** Engine rotation verdict for the next planting on a field. */
export interface RotationAcceptanceView {
  readonly cropId: string;
  readonly accepted: boolean;
  readonly rejected?: boolean;
  readonly yearsSince?: number | null;
  readonly requiredIntervalYears: number;
  readonly consecutiveYears: number;
  readonly penaltyFactor: number;
  readonly reasons: readonly string[];
  readonly advice?: string;
}

/** Active market-moving event with its remaining window. */
export interface MarketEventView {
  readonly id: string;
  readonly eventId: string;
  readonly name: string;
  readonly severity: 'low' | 'medium' | 'high';
  /** Engine event magnitude the shock prices with, from events-breadth. */
  readonly magnitude?: number;
  /** Unshocked engine close per crop, so the event can show a list-price comparison. */
  readonly preSpikeCloseCents?: Readonly<Record<string, number>>;
  readonly startDay?: number;
  readonly expiresDay?: number;
  readonly phasesRemaining?: number;
  readonly affectedSystems: readonly string[];
}

/** One realized market close, newest last. */
export interface MarketCloseView {
  readonly yearIndex: number;
  readonly day: number;
  readonly pricesCents: Readonly<Record<string, number>>;
}

/** One ledger cost line behind a flower enterprise budget. */
export interface FlowerCostLineView {
  readonly line: string;
  readonly amountCents: number;
  /** Ledger postings that produced this line, when the engine recorded them. */
  readonly ledgerPostingIds?: readonly string[];
  /** Persisted cut-labour posting keys behind a labour line. */
  readonly labourPostingKeys?: readonly string[];
}

/** One cut's bunch, revenue and cost row inside a flower crop budget. */
export interface FlowerCutRowView {
  readonly cut: number;
  readonly bunches: number;
  readonly revenueCents: number;
  readonly costCents: number;
}

/** Aggregate of the flower-cut labour postings for the observed crop year. */
export interface FlowerCutLabourView {
  readonly postings: number;
  readonly hours: number;
  readonly payCents: number;
  readonly heatExposed: number;
}

/** One rung of the florist grade ladder with its published haircut. */
export interface FlowerGradeLadderView {
  readonly grade: string;
  /** Share of the reference price docked at this grade, in percent. */
  readonly haircutPct: number;
}

/** One flower crop's enterprise budget for a year. */
export interface FlowerCropBudgetView {
  readonly cropId: string;
  readonly yearIndex: number;
  readonly revenueCents: number;
  /** Realised grading value premium (other income credit), cents. */
  readonly gradingValueCents?: number;
  readonly labourCents: number;
  readonly coolerCents: number;
  readonly packingCents: number;
  readonly cullLossCents: number;
  readonly transplantCents?: number;
  readonly protectedCents?: number;
  readonly irrigationCents?: number;
  readonly pollinationCents?: number;
  readonly postharvestCents?: number;
  readonly cutterCents?: number;
  readonly seedCents?: number;
  readonly fertilizerCents?: number;
  readonly limeCents?: number;
  readonly cropProtectionCents?: number;
  readonly machineryCents?: number;
  readonly costCents: number;
  readonly marginCents: number;
  readonly cutCount: number;
  readonly costPerCutCents?: number;
  /** Labour cost per bunch, from the persisted cut postings' bunch counts. */
  readonly costPerBunchCents?: number;
  readonly bunchesOnHand: number;
  readonly cullBunches: number;
  readonly cullSharePct: number;
  readonly demandCapBunches: number;
  readonly settledBunches: number;
  readonly headroomBunches: number;
  /** Bounded ledger cost lines (labour, cooler, packing, cull loss). */
  readonly costStack: readonly FlowerCostLineView[];
  /** Per-cut revenue and cost rows; sums reconcile to the crop totals. */
  readonly cuts?: readonly FlowerCutRowView[];
}

/** Flower enterprise budget rows and totals. */
/** One flower cooler's capacity, service state and spoilage factor. */
export interface FlowerCoolerView {
  readonly structureId: string;
  readonly assetId: string;
  readonly conditionPct: number;
  readonly failed: boolean;
  readonly capacityBunches: number;
  readonly heldBunches: number;
  readonly remainingBunches: number;
  readonly holdingTempC?: number | null;
  readonly holdingRhPct?: number | null;
  /** Engine spoilage multiplier applied to lots held in this cooler. */
  readonly spoilageFactor: number;
  readonly enablingTool: string;
}

export interface FlowerEnterpriseView {
  readonly revenueCents: number;
  /** Realised grading value premium (other income credit), cents. */
  readonly gradingValueCents?: number;
  readonly labourCents: number;
  /** Per-cut crew applications booked this crop year, from the postings seam. */
  readonly flowerCutLabour?: FlowerCutLabourView;
  readonly coolerCents: number;
  readonly packingCents: number;
  readonly cullLossCents: number;
  readonly transplantCents?: number;
  readonly protectedCents?: number;
  readonly irrigationCents?: number;
  readonly pollinationCents?: number;
  readonly postharvestCents?: number;
  readonly cutterCents?: number;
  readonly seedCents?: number;
  readonly fertilizerCents?: number;
  readonly limeCents?: number;
  readonly cropProtectionCents?: number;
  readonly machineryCents?: number;
  readonly costCents: number;
  readonly marginCents: number;
  readonly costPerCutCents?: number;
  readonly cullSharePct: number;
  readonly demandCapBunches: number;
  readonly settledBunches: number;
  readonly headroomBunches: number;
  /** Tools that move the budget, as the engine names them. */
  readonly enablingTools?: readonly string[];
  /**
   * The canonical florist grade ladder with each rung's haircut. It carries no
   * per-grade price: a lot's settled price also applies the market quote and
   * its own quality.
   */
  readonly gradeLadder?: readonly FlowerGradeLadderView[];
  readonly byCrop: readonly FlowerCropBudgetView[];
}

/** One pest profile relevant to a field's standing crop. */
export interface FieldPestView {
  readonly profileId: string;
  readonly name: string;
  readonly kind: string;
  readonly actionThreshold: number;
  readonly maxYieldLossPct: number;
  readonly provisional: boolean;
  /** Published product + application cost per acre, cents. */
  readonly treatmentCostCentsPerAcre?: number;
  /** Share of preventable loss the treatment removes, 0..1. */
  readonly treatmentEfficacy?: number;
  /** Growth stages where the pest is economically relevant. */
  readonly susceptibleStages?: readonly string[];
  /** Degree-days before the population becomes damaging. */
  readonly degreeDayThreshold?: number;
  /** Leaf-wetness hours per day needed for disease infection. */
  readonly leafWetnessThresholdHours?: number;
  /** True when scouting pressure on this field currently points at this profile. */
  readonly present?: boolean;
}

/** Bounded baled-forage lot with moisture, quality and combustion risk. */
export interface ForageLotView {
  readonly lotId: string;
  readonly inventoryLotId: string;
  readonly fieldId: string;
  readonly cropId: string;
  readonly moisturePct: number;
  readonly qualityPct: number;
  readonly quantityKg: number;
  readonly valueCentsPerKg: number;
  readonly heatingRisk?: boolean;
  readonly combustionRiskPct?: number;
  readonly unsaleable?: boolean;
  /** Engine storage kind the lot is stacked in (barn, field, bag, bunker). */
  readonly storageId?: string;
  /** Matching farm storage structure id, when one exists for the storage kind. */
  readonly storageStructureId?: string;
  readonly storageLabel?: string;
  /** Engine monthly spoilage authority for the storage kind. */
  readonly storageMonthlyLossPct?: number;
  readonly storageCapacityKg?: number;
  readonly harvestedYearIndex?: number;
  readonly harvestedDay?: number;
  /** Days since harvest, from the persisted lot day and the run clock. */
  readonly daysStored?: number;
  /** Inventory lot grade (hay grade) the lot was baled at, when published. */
  readonly grade?: string;
  /** Engine sale-block reason, when the lot refuses sale. */
  readonly saleBlockedReason?: string;
  /** Lab relative feed value, when a test result is persisted. */
  readonly testedRfv?: number;
  /** Applied early-cut/delay/rain pricing multiplier. */
  readonly foragePriceFactor?: number;
  readonly depleted?: boolean;
}

/** Bounded curing-windrow projection: moisture band, quality and bale window. */
export interface ForageWindrowView {
  readonly fieldId: string;
  readonly cropId: string;
  readonly status: string;
  readonly moisturePct: number;
  readonly qualityPct: number;
  readonly rainHits: number;
  readonly cutDay: number;
  readonly cutAcres?: number;
  readonly daysCuring: number;
  readonly targetMoisturePct: number;
  readonly safeMoistureMinPct: number;
  readonly safeMoistureMaxPct: number;
  readonly moistureBandReason: string;
  readonly cureAdvice: string;
  /** Estimated days to the safe bale band; null when not dry in the horizon. */
  readonly daysToBaleWindow: number | null;
  readonly rainRiskDays: number;
  readonly horizonDays: number;
}

/** One published 80% band for a forecast variable. */
export interface WeatherDayBandView {
  readonly p10: number;
  readonly p50: number;
  readonly p90: number;
}

/** Convective-cell centroid and intensity drawn for one weather day. */
export interface WeatherConvectiveCellView {
  readonly xM: number;
  readonly yM: number;
  readonly intensity: number;
}

export interface WeatherDayView {
  readonly offset: number;
  readonly day: number;
  readonly tMinC: number;
  readonly tMaxC: number;
  readonly precipMm: number;
  readonly windMs: number;
  readonly relativeHumidityPct: number;
  /** Leaf-wetness hours the engine derives from rain, dew and humidity. */
  readonly leafWetnessHours?: number;
  readonly solarMj: number;
  /** Present on every future day: a seeded forecast, never a settled reading. */
  readonly estimate?: true;
  /** Where the row's numbers come from, so the UI can label them honestly. */
  readonly basis: 'settled' | 'engine-band' | 'seeded-outlook';
  /**
   * Published heat-spike uplift in °C for this day, from the engine's seeded
   * summer draw. Absent when the day is outside months 6-8 (or when unknown).
   */
  readonly heatSpikeUpliftC?: number;
  /** Seeded convective cell centroid and intensity for the day's spatial rain. */
  readonly convectiveCell?: WeatherConvectiveCellView;
  /**
   * Engine 80% bands, present only for days the engine forecast covers.
   * A row without a band must be shown as "uncertainty not published".
   */
  readonly band?: {
    readonly tMinC?: WeatherDayBandView;
    readonly tMaxC?: WeatherDayBandView;
    readonly precipMm?: WeatherDayBandView;
  };
}

export interface WeatherView {
  readonly today: WeatherTodayView | null;
  readonly days: readonly WeatherDayView[];
}

/** Diversified-enterprise counts carried in the ecology slice. */
export interface DiversifiedDeskView {
  readonly events: number;
  readonly energySites: number;
  readonly digesters: number;
  /** Fields converted to energy sites; crop actions refuse them. */
  readonly energySiteFieldIds?: readonly string[];
  /** Published contract and liability terms before conversion. */
  readonly contractTerms?: {
    readonly contractedFloorShare: number;
    readonly gridExportShare: number;
    readonly settlementDueDay: number;
    readonly windReferenceMs: number;
    readonly decommissionShare: number;
    readonly resaleShare: number;
    readonly decommissionDischargeTrigger: 'retire_enterprise';
    readonly decommissionLiabilityCents: number;
  };
  /** Digester status and revenue terms, published outside the sales budget. */
  readonly digesterStatus?: {
    readonly installed: boolean;
    readonly digesterId: string | null;
    readonly herdHead: number;
    readonly requiredHead: number;
    readonly headShortfall: number;
    readonly gateMet: boolean;
    readonly annualRevenueCents: number;
    readonly settledThisYear: boolean;
    readonly lastSettledYearIndex: number | null;
    readonly settlementDueDay: number;
    readonly feedstockRequiredKg: number;
    readonly herdManureKg: number;
    readonly feedstockReady: boolean;
    readonly digestateKgPerHeadPerSeason: number;
    readonly digestateRateKgPerAcre: number;
    readonly enablingTool: string;
  };
  /** Bounded per-site settled state for year-end reconciliation. */
  readonly energySiteStatus?: readonly {
    readonly id: string;
    readonly fieldId: string;
    readonly technology: string;
    readonly financing: string;
    readonly condition: number;
    readonly capacityKw: number;
    readonly performanceRatio: number;
    readonly conditionFactor: number;
    readonly contractedFloorShare: number;
    readonly gridExportShare: number;
    readonly settlementDueDay: number;
    readonly lastSettledYearIndex: number | null;
    readonly lastSettledSolarMjTotal: number | null;
    readonly lastSettledWindMultiplier: number | null;
    readonly lastSettledKwhGenerated: number | null;
    readonly lastSettledConditionFactor: number | null;
    readonly prospectiveWindMultiplier?: number | null;
    readonly settledThisYear?: boolean;
    readonly decommissionLiabilityCents: number;
    readonly enablingTool: string | null;
  }[];
  /** Unsettled annual energy contracts waiting on the settlement day. */
  readonly energySettlementDue?: {
    readonly siteIds: readonly string[];
    readonly settlementDueDay: number;
    readonly daysUntilDue: number;
    readonly dueNow: boolean;
    readonly enablingTool: 'settle_energy_contracts';
  };
  /** An export-meter receivable the agent can claim once. */
  readonly powerExportDue?: {
    readonly exportMeterKwh: number;
    readonly tariffCentsPerKwh: number;
    readonly creditCents: number;
    readonly gridDown: boolean;
    readonly enablingTool: 'sell_power_export' | 'get_power_status';
  };
  /** Engine conversion quotes per field and technology. */
  readonly energyQuotes?: readonly {
    readonly fieldId: string;
    readonly technology: string;
    readonly acres: number;
    readonly capitalCents: number;
    readonly annualRevenueCents: number;
    readonly paybackYears: number;
    readonly paybackBasis?: 'catalog' | 'metered';
    readonly capacityKw: number;
    readonly affordable: boolean;
    readonly minStageAcres?: number;
    readonly minCapitalCents?: number;
    readonly affordableAcres?: number;
    readonly financing?: string;
    readonly leaseCapitalCents?: number;
    readonly leaseAnnualRevenueCents?: number;
    readonly leaseAffordable?: boolean;
    readonly financingModes?: readonly string[];
  }[];
}

/** Calendar position of the current turn, derived from the engine clock. */
export interface CalendarView {
  readonly yearIndex: number;
  readonly day: number;
  /** Absolute run day that does not reset at the crop-year boundary. */
  readonly runDay?: number;
  readonly phase: Phase;
  readonly season: 'spring' | 'summer' | 'fall' | 'winter';
  readonly month: number;
  readonly dayOfMonth: number;
  readonly weekday: string;
}

/** One farm entity an inbox result touched, as the receipt links it. */
export interface InboxEntityRefView {
  readonly kind: string;
  readonly id: string;
}

export interface InboxEntryView {
  readonly id: string;
  readonly tool: string;
  readonly code: string;
  /** Outcome of the call; absent on entries written before this field existed. */
  readonly ok?: boolean;
  readonly text: string;
  readonly at: string;
  readonly details?: Record<string, string | number | boolean>;
  readonly raw?: string;
  /** Whole-state hash after the call; links the entry to its journal row. */
  readonly stateHash?: string;
  /** NAV after the call in cents, when the envelope published it. */
  readonly navCents?: number;
  /**
   * Farm entities the result names, resolved against the live record index at
   * capture time. Absent when nothing matched; never guessed from text.
   */
  readonly entityRefs?: readonly InboxEntityRefView[];
}

/** One poultry lifecycle batch as the herd page timeline reads it. */
export interface PoultryBatchView {
  readonly id: string;
  readonly kind: string;
  readonly phase: string;
  readonly eggsSet: number;
  readonly hatched: number;
  readonly birdCount: number;
  readonly setYearIndex?: number;
  readonly setDay?: number;
  readonly hatchYearIndex?: number;
  readonly hatchDay?: number;
  readonly placementYearIndex?: number;
  readonly placementDay?: number;
  readonly photoperiodHours?: number;
  readonly moltYearIndex?: number;
  readonly moltDay?: number;
  readonly shellQualityPct?: number;
}

/**
 * Recorded ration readout for one herd: completeness against the species
 * card, the acidosis switch clock and feed cover. Engine-shaped; the UI never
 * recomputes these values.
 */
export interface RationView {
  readonly rationId?: string;
  readonly phase?: string;
  readonly components: readonly string[];
  readonly missing: readonly string[];
  readonly complete: boolean;
  readonly completeness: number;
  readonly substituteOnly: boolean;
  readonly outputMultiplier: number;
  readonly code?: string;
  readonly forbidden?: readonly string[];
  readonly rationOutputDebitPct?: number;
  readonly bunkCmPerHead?: number;
  readonly feedDaysRemaining: number;
  readonly feedValueCentsPerKg: number;
  readonly switchPenalty?: {
    readonly active: boolean;
    readonly daysOnRation: number;
    readonly daysLeft: number;
    readonly endsYearIndex: number;
    readonly endsDay: number;
    readonly healthPenaltyPerDay: number;
  };
}

/**
 * Bounded copper safety projection for one herd: species tolerance, the
 * copper dose against the toxic threshold, the withdrawal clock and the
 * withdrawal sale gate. Engine-shaped; the UI never recomputes these values.
 */
export interface MineralCopperView {
  readonly speciesId: string;
  readonly sensitive: boolean;
  readonly toxicMgPerHead: number | null;
  readonly copperMgPerKg: number;
  readonly mineralInventoryKg: number;
  readonly dailyNeedKg: number;
  readonly doseMgPerHead: number;
  readonly severityPct: number;
  readonly marginMgPerHead: number | null;
  readonly recommendedProductId: string | null;
  /** Persisted copper dose stamps held against the dose-stamp cap. */
  readonly doseStamps?: number;
  readonly doseStampCap?: number;
  readonly provisional: boolean;
  readonly note: string;
  readonly withdrawal: {
    readonly active: boolean;
    readonly copperCause: boolean;
    readonly ticksRemaining: number;
    readonly daysRemaining: number;
    readonly untilYearIndex: number;
    readonly untilDay: number;
  };
  readonly saleGate: {
    readonly allowed: boolean;
    readonly code: string;
    readonly attributionCapped: boolean;
    readonly attributionCapHead: number;
  };
}

/** Mineral deficiency flags plus the bounded copper projection. */
export interface MineralView {
  readonly deficiencyFlags: readonly string[];
  readonly copperBand: string;
  readonly copper?: MineralCopperView;
}

// @lat: [[livestock#Livestock and apiary#Herds#Herd detail and withdrawal chain]]
/**
 * Typed herd detail projection. Every member is a subset of the herd row, so
 * the detail can never add engine truth; absent members stay absent.
 */
export interface HerdDetailView {
  readonly id: string;
  readonly speciesId: string;
  readonly head: number;
  readonly healthPct?: number;
  readonly feedReserveKg?: number;
  readonly productUnits?: number;
  readonly beddingDry?: boolean;
  readonly heatDanger?: boolean;
  readonly thermalThreshold?: number;
  readonly heatCeilingC?: number;
  readonly heatFertilityCeilingC?: number;
  readonly welfare?: {
    readonly score: number;
    readonly band: string;
    readonly premiumMultiplier: number;
    readonly eligible: boolean;
  };
  readonly breeding?: unknown;
  readonly calvingDue?: unknown;
  /** Sale-gate withdrawal summary: the longest outstanding treatment clock. */
  readonly withdrawal?: {
    readonly ticksRemaining?: number;
    readonly blocked?: boolean;
    readonly treatmentId?: string | null;
    readonly product?: string | null;
    readonly startedTick?: number;
    readonly withdrawalUntilTick?: number;
    readonly daysRemaining?: number;
    readonly [key: string]: unknown;
  };
  readonly withdrawalClocks?: readonly {
    readonly treatmentId: string;
    readonly product: string;
    readonly startedTick: number;
    readonly withdrawalUntilTick: number;
    readonly ticksRemaining: number;
    readonly daysRemaining: number;
    readonly animalIds?: readonly string[];
  }[];
  readonly capacityHead?: number;
  readonly poultryBatches?: readonly PoultryBatchView[];
  readonly standstill?: {
    readonly daysRemaining: number;
    readonly quarantined: boolean;
  };
  readonly mineral?: MineralView;
  readonly ration?: RationView;
  readonly nutrition?: {
    readonly conditionScore: number | null;
    readonly feedDaysRemaining: number;
    readonly waterDaysRemaining: number;
    readonly frozenWaterFraction: number;
    readonly readyForMarket: boolean | null;
  };
  readonly eggLay?: {
    readonly uncollectedEggs: number;
    readonly layingHead: number;
    readonly layMultiplier: number;
    /** Derived from the catalog lay rate and the layer multiplier. */
    readonly eggsPerHenPerDay?: number;
    /** Housing-driven egg price premium (1.12 free-range, 1 indoor). */
    readonly eggPremiumMultiplier?: number;
    readonly housingKind?: string;
    readonly housingGradeLabel?: string;
    readonly enablingTool: string;
    readonly enablingId: string;
    readonly data: {
      readonly choreId: string;
      readonly action: string;
    };
  };
  readonly flock?: {
    readonly registered: boolean;
    readonly photoperiodHours: number;
    /** Photoperiod at which the lay curve flattens (engine stimulatory point). */
    readonly stimulatoryHours?: number;
    readonly daysToMolt: number | null;
    readonly moltRecoveryRemaining: number;
    readonly enablingTool: string;
  };
  /** Milk components from the last dairy test; absent until tested. */
  readonly milk?: {
    readonly fatPct?: number;
    readonly proteinPct?: number;
    readonly testedYearIndex?: number;
    readonly testedDay?: number;
  };
  /** Dairy milk hold dated at the current tick; present for dairy herds. */
  readonly milkHold?: {
    readonly active: boolean;
    readonly untilTick: number | null;
    readonly remainingTicks: number;
    readonly daysRemaining: number;
  };
  /** Wool clip grade and fleece age; present for sheep herds. */
  readonly wool?: {
    readonly grade: 'A' | 'B' | 'C';
    readonly daysSinceShear: number | null;
    readonly clipTakenThisYear: boolean;
    readonly clipLb?: number;
    readonly priceCentsPerLb?: number;
    readonly clipValueCents?: number;
  };
}

/**
 * One herd row on the wire. The typed members are the ones the Animals desk
 * reads; every other engine-shaped member stays readable through the index
 * signature instead of being silently dropped.
 */
export interface HerdView {
  readonly id: string;
  readonly speciesId: string;
  readonly head: number;
  /** Current premises id, defaulted the same way the movement tools read it. */
  readonly premisesId?: string;
  readonly healthPct?: number;
  readonly feedReserveKg?: number;
  readonly waterReserveL?: number;
  readonly productUnits?: number;
  readonly avgWeightKg?: number;
  readonly lactationDay?: number;
  readonly capacityHead?: number;
  readonly thi?: number;
  readonly heatDanger?: boolean;
  readonly thermalThreshold?: number;
  readonly heatCeilingC?: number;
  readonly heatFertilityCeilingC?: number;
  readonly coldDanger?: boolean;
  readonly beddingDry?: boolean;
  readonly welfare?: unknown;
  readonly nutrition?: unknown;
  readonly mineral?: MineralView;
  readonly ration?: RationView;
  readonly breeding?: unknown;
  /** Gestation length for the herd's breeding class, from the engine window table. */
  readonly gestationDays?: number;
  /** Body-condition trend from the persisted score buffer, when one is tracked. */
  readonly bcsTrend?: {
    readonly direction: 'rising' | 'steady' | 'falling';
    readonly slopePerEntry: number;
    readonly entries: number;
    readonly note: string;
  };
  /** Oldest-first condition scores behind the trend, bounded by the engine. */
  readonly conditionHistory?: readonly number[];
  readonly calvingDue?: unknown;
  /** Sale-gate withdrawal summary: the longest outstanding treatment clock. */
  readonly withdrawal?: {
    readonly ticksRemaining?: number;
    readonly blocked?: boolean;
    readonly treatmentId?: string | null;
    readonly product?: string | null;
    readonly startedTick?: number;
    readonly withdrawalUntilTick?: number;
    readonly daysRemaining?: number;
    readonly [key: string]: unknown;
  };
  /** Persisted standstill-evasion marker, when an unreported move was logged. */
  readonly evasion?: {
    readonly pathogen: string;
    readonly movementId: string;
  };
  /** Every active treatment clock for this herd, longest remainder first. */
  readonly withdrawalClocks?: readonly {
    readonly treatmentId: string;
    readonly product: string;
    readonly startedTick: number;
    readonly withdrawalUntilTick: number;
    readonly ticksRemaining: number;
    readonly daysRemaining: number;
    readonly animalIds?: readonly string[];
  }[];
  readonly standstill?: unknown;
  readonly eggLay?: unknown;
  readonly flock?: unknown;
  readonly milk?: unknown;
  readonly milkHold?: unknown;
  readonly poultryBatches?: readonly PoultryBatchView[];
  /** Poultry floor litter: condition, age and nightly health debit. */
  readonly litter?: {
    readonly conditionPct: number;
    readonly lowThresholdPct: number;
    readonly decayPerNight: number;
    readonly healthPenaltyPerDay: number;
    readonly ageDays?: number;
  };
  /** Guardian-dog walk freshness from the last recorded walk. */
  readonly guardianWalk?: {
    readonly recorded: boolean;
    readonly lastYearIndex?: number;
    readonly lastDay?: number;
    readonly daysSince?: number;
  };
  readonly predationRiskBand?: string;
  readonly predationProtectionPct?: number;
  /** Bounded 0..3 lameness score from the husbandry helper, and its band. */
  readonly lamenessScore?: number;
  readonly lamenessBand?: 'clear' | 'watch' | 'cull';
  /** Most recent movement record and its certificate id, when the herd moved. */
  readonly movementCertificate?: {
    readonly movementId: string;
    readonly kind: string;
    readonly head: number;
    readonly certificateId?: string;
    readonly hasCertificate: boolean;
    readonly premisesId?: string;
    readonly counterpartyId?: string;
    readonly yearIndex: number;
    readonly day: number;
    readonly daysSince: number;
  };
  /** Cooler capacity in °C/tick for a dairy herd with a working cooler. */
  readonly coolerCapacityCPerTick?: number;
  /** Feedlot pen condition band from the same helper the nightly gain uses. */
  readonly penConditionBand?: 'clean' | 'wet' | 'muddy' | 'frozen';
  /** Barn ammonia in ppm for a feedlot, from ammoniaPpmForHerd. */
  readonly ammoniaPpm?: number;
  /** Dam-side calving risk for a bred herd, from the same helper get_herd_status uses. */
  readonly dystociaRisk?: {
    readonly sireWeightKnown: boolean;
    readonly severity: 'routine' | 'watch' | 'severe';
    readonly score: number;
    readonly reasons: readonly string[];
  };
  /** Newborn colostrum window and feeding counts, from colostrumStatus. */
  readonly colostrum?: {
    readonly windowOpen: boolean;
    readonly reserveL: number;
    readonly calvesFed: number;
    readonly calvesMissed: number;
    readonly newborns: number;
    readonly ageDays: number | null;
  };
  /** Brooder reading for a poultry flock, from assessBrooder. */
  readonly brooder?: {
    readonly tempC: number;
    readonly targetC: number;
    readonly code: 'BROODER_COLD' | 'BROODER_OK' | 'BROODER_HOT';
    readonly healthPenalty: number;
    readonly note: string;
  };
  /** Poultry floor litter condition; below the low band costs health. */
  readonly litterConditionPct?: number;
  readonly detail?: HerdDetailView;
  readonly [key: string]: unknown;
}

/** One livestock species the shop can sell, from the run's animal catalog. */
export interface LivestockSpeciesView {
  readonly speciesId: string;
  readonly name: string;
  readonly units?: string;
  readonly starterHead?: number;
  readonly housing?: string;
  readonly cycle?: string;
  readonly products: readonly string[];
  readonly purchasePriceCentsPerHead?: number;
  readonly purchaseAgeDays?: number;
  readonly dailyFeedKgPerHead?: number;
  readonly dailyWaterLPerHead?: number;
}

/** One next-step chip the poultry lifecycle publishes. */
export interface PoultryNextActionView {
  readonly id: string;
  readonly kind: string;
  readonly message: string;
  readonly severity: string;
  readonly enablingTool: string;
}

/** One dairy herd's milkings, qualified crew and bulk-tank readout. */
export interface ParlourCrewView {
  readonly herdId: string;
  readonly milkingsDue: number;
  readonly milkingsDone: number;
  readonly milkingsMissed: number;
  readonly tankTempC: number;
  readonly scc: number | null;
  /** Active mastitis cases in the herd, from the persisted herd state. */
  readonly mastitisCases: number;
  readonly withdrawalTicks: number;
  readonly qualifiedCrew: number;
  readonly enablingTool: string;
  /** Bound milking-parlor machine condition, repair and lay-up state. */
  readonly parlorMachine?: {
    readonly machineId: string;
    readonly equipmentId?: string;
    readonly conditionPct: number;
    readonly outOfService: boolean;
    readonly maintenanceScheduled: boolean;
    readonly serviceDue: boolean;
    readonly laidUp: boolean;
    readonly layUpRequested: boolean;
    readonly repairEnablingTool: string;
    readonly layUpEnablingTool: string;
  };
}

/** One engine notice as the journal feed reads it. */
export interface NoticeView {
  readonly id: string;
  readonly code: string;
  readonly message: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly phase: string;
  /** Calendar date resolved from the run clock for this notice. */
  readonly date?: {
    readonly yearIndex: number;
    readonly runDay: number;
    readonly month: number;
    readonly calendarDay: number;
    readonly iso: string;
    readonly weekday: string;
    readonly season: string;
    readonly phase: string;
    readonly daylightHours: number;
  };
  /** Published severity band; lets callers rank notices before slicing. */
  readonly severity?: 'low' | 'medium' | 'high';
  readonly enablingTool?: string;
}

/**
 * One profit-opportunity card as the Opportunity Board reads it. The slice is
 * the engine's bounded, relevance-ordered selection; `available` is membership
 * in the engine's own available set, never a UI re-check.
 */
export interface OpportunityView {
  readonly id: string;
  readonly label: string;
  readonly tool: string;
  readonly requires: string;
  readonly enablingTool?: string;
  readonly available: boolean;
  /** Engine rank inside the published slice, 1-based. */
  readonly rank: number;
}

/** One field zone as the Field desk's Zone Board reads it. */
export interface ZoneView {
  readonly id: string;
  readonly acres: number;
  readonly standStage?: string;
  readonly gddAccrued?: number;
  readonly gddTarget?: number;
  readonly status?: string;
}

/** One zone's strip allocation as the Zone strips table reads it. */
export interface SpatialZoneStripView {
  readonly zoneId: string;
  readonly acres: number;
  /** Zone acres as a share of the field, in percent. */
  readonly sharePct?: number;
  readonly rows: number;
  readonly cells: number;
  readonly strips: readonly {
    readonly startRow: number;
    readonly startCol: number;
    readonly rows: number;
    readonly cols: number;
  }[];
  /** True when the zone rounded to zero rows: neutral in roll-ups. */
  readonly neutral: boolean;
}

/** One declared raster layer or quality channel by name. */
export interface SpatialLayerView {
  readonly name: string;
  /** True for the six Night-close quality channels rather than soil layers. */
  readonly channel: boolean;
  /** Unit of the layer's values, from the engine's layer registry. */
  readonly unit?: string;
  /** Quality channel this layer closes, when it is one of the six. */
  readonly channelId?: string;
  /**
   * `advanced` when the tick writes this layer by default, `seed only` when it
   * is allocated and hashed but only advances under the reserved-kernel seam.
   */
  readonly status?: 'advanced' | 'seed only';
}

/** One layer's bounded statistics across a field's cells. Never per-cell. */
export interface SpatialLayerRangeView {
  readonly min: number;
  readonly mean: number;
  readonly max: number;
}

/** One quality channel's mean across the cells a Night close settled. */
export interface SpatialDayCloseChannelView {
  readonly id: string;
  readonly mean: number;
}

/** One sampled closed cell: index, channel means, quality and fallback flag. */
export interface SpatialDayCloseCellView {
  readonly cellIndex: number;
  readonly qDay: number;
  readonly thermalFallback: boolean;
  readonly channels: Readonly<Record<string, number>>;
}

/**
 * Bounded receipt of the last Night close, copied from the engine's own
 * receipt: per-channel means, thermal fallback usage and a few sampled cells.
 * Never the full per-cell arrays.
 */
export interface SpatialDayCloseView {
  readonly cellsClosed: number;
  readonly channels: readonly SpatialDayCloseChannelView[];
  readonly thermalFallbackCells: number;
  /** Total GDD weight the closed cells carried; 0 means a zero-GDD day. */
  readonly gddWeight: number;
  readonly zeroGdd: boolean;
  readonly sampledCells: readonly SpatialDayCloseCellView[];
}

/**
 * One field's live grid telemetry as the Grid drawer reads it. Every value is
 * the engine's own: the run-scoped grid entry, the last tick stats and the
 * settled quality seam. A field absent from a map simply has no value yet.
 */
export interface SpatialFieldView {
  readonly fieldId: string;
  /** Allocated cell size; absent until the first raster exists. */
  readonly cellM?: number;
  readonly cells?: number;
  readonly chunks?: number;
  /** Geometry stored on the field before any raster is allocated. */
  readonly requestedCellM?: number;
  readonly widthCells?: number;
  readonly heightCells?: number;
  readonly chunkCells?: number;
  readonly lodDegraded?: boolean;
  readonly lodWarning?: string;
  readonly lodPhase?: string;
  readonly qDay?: number;
  /** Settled per-zone quality mean, keyed by zone id. */
  readonly qDayByZone?: Readonly<Record<string, number>>;
  readonly checksum?: string;
  readonly lastNightClosed?: {
    readonly yearIndex: number;
    readonly day: number;
  };
  /** Per-zone strip geometry from the live grid's own zone allocation. */
  readonly strips?: readonly SpatialZoneStripView[];
  /** Zone acreage weights keyed by zone id, for an honest weighted mean. */
  readonly zoneAcres?: Readonly<Record<string, number>>;
  /** Number of zones the field declared before any strip cap. */
  readonly zonesTotal?: number;
  /** True when the strip list was cut by the projection's array cap. */
  readonly stripsTruncated?: boolean;
  /** Sorted dirty chunk ids the last tick started from (bounded). */
  readonly dirtyChunkIds?: readonly number[];
  /** Sorted dirty chunk ids the last Night close closed (bounded). */
  readonly closedChunkIds?: readonly number[];
  /** Rows no zone strip covers (headland plus unassigned remainder). */
  readonly headlandRows?: number;
  readonly headlandCells?: number;
  readonly fieldCells?: number;
  /** True only when zone cells + headland cells equal the field cells. */
  readonly stripsReconcile?: boolean;
  /** Why strip geometry could not be read, when it could not. */
  readonly stripsUnavailable?: string;
  /** Phase of the last grid tick the stats below come from. */
  readonly lastTickPhase?: string;
  readonly dirtyBefore?: number;
  /** Dirty chunks the last Night close actually closed. */
  readonly closedChunks?: number;
  /** Where qDay came from: the settled seam or the last tick's stats. */
  readonly qualitySource?: 'settled' | 'last-tick';
  /** Night-close nutrient quality per zone (already includes burn factors). */
  readonly nutrientQByZone?: Readonly<Record<string, number>>;
  /** Bounded receipt of the last Night close: channels, fallback, samples. */
  readonly dayClose?: SpatialDayCloseView;
  /** Bounded burn summary from the Night close that settled qDay. */
  readonly burn?: SpatialBurnSummaryView;
  /** Recorded application passes on this field, newest first, bounded. */
  readonly applications?: readonly SpatialApplicationView[];
  /** Layer-count memory estimate versus the allocated SoA bytes, in MB. */
  readonly estimateMB?: number;
  /** Effective memory ceiling the LOD guard applied, in MB. */
  readonly maxGridMB?: number;
  /** Field-wide mean of each named raster layer, keyed by layer name. */
  readonly layerMeans?: Readonly<Record<string, number>>;
  /** Bounded min/mean/max per layer, keyed by layer name. Never per-cell. */
  readonly layerRanges?: Readonly<Record<string, SpatialLayerRangeView>>;
}

/** One zone's burn summary from the Night close, never per-cell. */
export interface SpatialBurnZoneView {
  readonly zoneId: string;
  readonly cells: number;
  readonly burnedCells: number;
  readonly floorCells: number;
  /** Lowest N/P/K burn factor in the zone; 1 means no burn. */
  readonly worstFactor: number;
}

/**
 * Bounded burn summary for one field: totals across its zones plus one row
 * per zone. A cell counts as burned when any N/P/K factor is below 1 and as
 * at the floor when any factor is pinned at its floor.
 */
export interface SpatialBurnSummaryView {
  readonly cells: number;
  readonly burnedCells: number;
  readonly floorCells: number;
  readonly worstFactor: number;
  readonly byZone: readonly SpatialBurnZoneView[];
}

/**
 * One recorded application pass as the Burn card reads it. `appliedRate` is
 * the rate the zone kernel actually used (already coverage-capped);
 * `wholeFieldRate` is the requested rate spread over the whole field at the
 * same total product, so `parity` settles whether the worked cells received
 * what a whole-field pass would have.
 */
export interface SpatialApplicationView {
  readonly orderId: string;
  readonly zoneId: string;
  readonly productId: string;
  readonly kind: string;
  readonly rateUnit: string;
  /** Rate the order requested, before the coverage cap. */
  readonly requestedRate?: number;
  readonly appliedRate: number;
  /** Share of the zone the pass worked, as the engine recorded it. */
  readonly workedFraction?: number;
  readonly wholeFieldRate?: number;
  readonly parity?: 'match' | 'differs';
  readonly day: number;
  readonly yearIndex: number;
}

/** One quality channel and the sensitivity weight the Night close applies. */
export interface SpatialChannelWeightView {
  readonly id: string;
  /** Raster layer name the channel accumulates into. */
  readonly layer: string;
  readonly weight: number;
}

/** One per-cell burn threshold row, published verbatim from the engine. */
export interface SpatialBurnThresholdView {
  readonly name: string;
  readonly value: string;
  readonly scope: string;
}

/**
 * World-scoped spatial telemetry. The roll-up cache scope is the world's only
 * stable identity today; `GridWorld` carries no separate id.
 */
export interface SpatialView {
  readonly worldScope?: string;
  readonly cacheVersion?: number;
  readonly cacheEntries?: number;
  readonly cacheBumps?: number;
  readonly lastBumpReason?: string;
  /** Live checksum over every raster, accumulator and closed cell. */
  readonly liveChecksum?: string;
  /** Every declared layer and quality channel, in allocation order. */
  readonly layers?: readonly SpatialLayerView[];
  /**
   * What the checksum covers, in the dashboard's words: every named layer and
   * channel plus the tick weights, running-day accumulators, closed cells and
   * dirty bits. Present only when a live checksum could be computed.
   */
  readonly checksumCovers?: string;
  /** Quality channel weights the Night close applies. */
  readonly qualityChannels?: readonly SpatialChannelWeightView[];
  /** Layer count the memory estimate assumes versus the named inventory. */
  readonly estimateLayers?: number;
  readonly namedLayers?: number;
  /** Work-order cell-mask caps; resolution is not one of them. */
  readonly coverageCaps?: {
    readonly runCap: number;
    readonly cellCap: number;
  };
  /** Per-cell nutrient burn thresholds, copied from the engine table. */
  readonly burnThresholds?: readonly SpatialBurnThresholdView[];
  /** Every field with grid telemetry before the projection's array cap. */
  readonly fieldsTotal?: number;
  /** True when the field list was cut by the projection's array cap. */
  readonly fieldsTruncated?: boolean;
  readonly fields: readonly SpatialFieldView[];
}

/**
 * The engine's settled record of the previous day, as the Night brief and
 * morning receipt read it. Values are copied from the observation, never
 * recomputed.
 */
/** One per-category night-close settlement row from the previous day's postings. */
export interface NightSettlementRowView {
  readonly postingId: string;
  readonly category:
    | 'insurance'
    | 'payroll'
    | 'tax'
    | 'obligation'
    | 'upkeep'
    | 'interest';
  readonly memo: string;
  /** Cash paid out on this row (cents); 0 when the posting was a receipt. */
  readonly paidCents: number;
  readonly onceKey?: string;
}

/** One work order whose status or priority the Night pass changed. */
export interface NightOrderChangeView {
  readonly orderId: string;
  readonly kind:
    | 'auto-resumed'
    | 'auto-cancelled'
    | 'cancelled'
    | 'paused'
    | 'completed'
    | 'priority-bump';
  readonly detail?: string;
}

export interface NightCloseView {
  readonly yearIndex: number;
  readonly day: number;
  readonly postingCount: number;
  readonly revenueCents: number;
  readonly expensesCents: number;
  readonly netCents: number;
  /** Per-category settlement rows from the previous day's postings. */
  readonly settlementRows?: readonly NightSettlementRowView[];
  /** Work orders whose status or priority the Night pass changed. */
  readonly orderChanges?: readonly NightOrderChangeView[];
  readonly events: readonly {
    readonly id: string;
    readonly name: string;
    readonly phase: string;
    readonly severity?: string;
  }[];
  readonly notices: readonly NoticeView[];
  readonly completedWorkOrders: readonly {
    readonly id: string;
    readonly operation: string;
    readonly fieldId: string;
    readonly acres: number;
    readonly areaRateAcH?: number;
    readonly lastProgressHours?: number;
    readonly cropId?: string;
    readonly seedUnits?: number;
    readonly seedUnit?: string;
    readonly seedExpenseCents?: number;
    readonly terminalTick?: number;
    readonly terminalDay?: number;
    readonly terminalPhase?: string;
    readonly receiptId?: string;
  }[];
  readonly failedWorkOrders?: readonly {
    readonly id: string;
    readonly operation: string;
    readonly fieldId: string;
    readonly reason: string | null;
  }[];
  readonly cancelledWorkOrders?: readonly {
    readonly id: string;
    readonly operation: string;
    readonly fieldId: string;
    readonly reason: string | null;
  }[];
  readonly pausedWorkOrders?: readonly {
    readonly id: string;
    readonly operation: string;
    readonly fieldId: string;
    readonly status: string;
    readonly reason: string | null;
  }[];
  readonly dueYesterday?: readonly {
    readonly id: string;
    readonly kind: string;
    readonly dueDay: number;
    readonly amountCents: number | null;
  }[];
  readonly harvestsYesterday?: readonly {
    readonly cropId: string;
    readonly bushels: number;
    readonly acres: number;
    /** Bushels lost to harvest exposure (moisture/delay/shatter) at completion. */
    readonly exposureLossBushels?: number;
  }[];
}

/** One scheduled input delivery the farm is waiting on. */
export interface PendingInputView {
  readonly productId: string;
  readonly quantity: number;
  readonly dueDay: number;
  readonly dueYearIndex: number;
}

/** Engine 14-day cash-flow projection, an estimate until items settle. */
export interface CashFlowView {
  readonly horizonDays: number;
  readonly payableCents: number;
  readonly overdueCents: number;
  readonly runwayDays: number | null;
  readonly critical: boolean;
}

/** Crew and machine capacity as the engine scheduler reports it. */
export interface CapacityView {
  readonly active: number;
  readonly queued: number;
  readonly paused: number;
  readonly machineSlots: number;
  readonly crewSlots: number;
  readonly serviceableTrucks: number;
  /** Current phase the capacity slice was computed for. */
  readonly phase?: 'morning' | 'afternoon' | 'evening' | 'night';
  /** Phase-window hours and the daylight/field hours inside it. */
  readonly windowHours?: number;
  readonly daylightHours?: number;
  readonly fieldHours?: number;
  readonly overtimeHours?: number;
  /** Budgeted hours per resource for the current phase. */
  readonly crewHours?: number;
  readonly machineHours?: number;
  readonly truckHours?: number;
  /** Truck fleet slots: serviceable count, bound count and free remainder. */
  readonly truckSlots?: number;
  readonly truckSlotsBound?: number;
  readonly truckSlotsFree?: number;
  /** Per-phase capacity boards, one entry per simulated phase. */
  readonly phases?: readonly {
    readonly phase: 'morning' | 'afternoon' | 'evening' | 'night';
    readonly windowHours: number;
    readonly daylightHours: number;
    readonly fieldHours: number;
    readonly overtimeHours: number;
    readonly crewHours: number;
    readonly machineHours: number;
    readonly truckHours: number;
  }[];
  /** Published overhead reserve for the current phase, crew-hours. */
  readonly overheadReserveHours?: number;
  /** Published daily overhead reserve, crew-hours per day. */
  readonly overheadReserveHoursPerDay?: number;
  /** Machine fleet readout behind the machine slot count. */
  readonly totalMachines?: number;
  readonly outOfServiceMachines?: number;
  readonly lowConditionMachines?: number;
}

/** One booked herd-work session as the Animals desk reads it. */
export interface HerdWorkSessionView {
  readonly id: string;
  readonly herdId: string;
  readonly kind: string;
  readonly scheduledYearIndex: number;
  readonly scheduledDay: number;
  readonly costCents: number;
  readonly complete: boolean;
  readonly completedPhaseKey?: string;
}

/** Mustered herd work: sessions, the vaccine cold chain and drench resistance. */
export interface HerdWorkDeskView {
  readonly sessions: readonly HerdWorkSessionView[];
  readonly fridgeTempC: number;
  readonly fridgeExcursions: number;
  readonly vaccineEfficacy: number;
  readonly drenchResistance: readonly {
    readonly herdId: string;
    readonly resistance: number;
  }[];
  readonly enablingTool: string;
  /** Wagon-mixed ration condition per TMR lot, from the persisted lot mix. */
  readonly tmrMixing?: TmrMixingView;
  /** Quarantined feed lots and the alert naming the feed-safety tool. */
  readonly feedHazard?: FeedHazardView;
  /** Procedure score and the sale multiplier it applies, per herd. */
  readonly procedure?: readonly HerdProcedureView[];
  /** Weaned-head premium still carried by live heads and inventory. */
  readonly weanedHeadPremiumCents?: number;
}

/** One TMR ration lot's composition, calibration and pad condition. */
export interface TmrMixingView {
  readonly lotCount: number;
  readonly frozenFeedCount: number;
  readonly untrafficablePadCount: number;
  readonly lots: readonly {
    readonly lotId: string;
    readonly components: readonly string[];
    readonly grainSharePct: number;
    readonly calibrationDebitPct: number;
    readonly frozenSilage: boolean;
    readonly soakedHay: boolean;
    readonly waterFraction: number | null;
    readonly temperatureC: number | null;
    readonly trafficOverride: boolean;
  }[];
  readonly enablingTool: string;
  readonly truncated?: boolean;
}

/** Quarantined feed lots with the bounded engine alerts naming them. */
export interface FeedHazardView {
  readonly quarantinedLotIds: readonly string[];
  readonly alerts: readonly DeskAlertView[];
  readonly enablingTool?: string;
  readonly truncated?: boolean;
}

/** One herd's procedure welfare score and the sale multiplier it carries. */
export interface HerdProcedureView {
  readonly herdId: string;
  readonly procedureScore: number;
  readonly procedureSaleMultiplier: number;
  /** Clean routine procedures in the last 365 days. */
  readonly cleanProcedures?: number;
  /** Routine procedures that recorded a complication in the last 365 days. */
  readonly complicatedProcedures?: number;
  /** Preventive-health tasks the engine marked missed. */
  readonly missedTasks?: number;
}

/** One registered sprayer's tank residue and last cleanout. */
export interface SprayerMachineView {
  readonly machineId: string;
  readonly residueProductId?: string;
  readonly residueMode?: string;
  readonly loggedYearIndex?: number;
  readonly loggedDay?: number;
  readonly lastCleanoutYearIndex?: number;
  readonly lastCleanoutDay?: number;
  /**
   * The engine changeover code for a registered stored product of another
   * mode of action, or null when the tank is clean to load the first product.
   */
  readonly changeoverRequirement?: string | null;
}

/**
 * One stored pesticide lot. These are storage records, not purchased
 * inventory: buying is the only way to add stock.
 */
export interface SprayerStorageView {
  readonly productId: string;
  readonly quantityL: number;
  readonly expiryYearIndex: number;
  readonly expiryDay: number;
  readonly daysToExpiry: number;
  readonly expired: boolean;
  /** Settled shelf-life factor the spray will carry, engine-derived. */
  readonly efficacy: number;
}

/** One pollinator notice with its published 30-day window state. */
export interface PollinatorNoticeView {
  readonly id: string;
  readonly fieldId: string;
  readonly apiaryId: string;
  readonly issuedYearIndex: number;
  readonly issuedDay: number;
  readonly ageDays: number;
  readonly daysRemaining: number;
  readonly expired: boolean;
}

/** One rinsate disposal: the legal paid path or the detected illegal dump. */
export interface RinsateRecordView {
  readonly id: string;
  readonly machineId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly legal: boolean;
  readonly detected: boolean;
  readonly costCents: number;
  readonly fineCents: number;
}

/** Persisted spray-efficacy debit for one field, optionally per machine. */
export interface SprayerContaminationView {
  readonly fieldId: string;
  readonly machineId?: string;
  readonly efficacyDebit: number;
}

/** One boom-spill release and whether it was contained. */
export interface BoomSpillView {
  readonly id: string;
  readonly machineId: string;
  readonly fieldId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly contained: boolean;
  readonly containedYearIndex?: number;
  readonly containedDay?: number;
}

/**
 * The Sprayer care card: residue by machine, stored product, pollinator
 * notices, rinsate records and contamination. Fields the engine does not
 * publish to the dashboard are listed in `unpublished` with their reason.
 */
export interface SprayerHygieneView {
  readonly machines: readonly SprayerMachineView[];
  readonly storage: readonly SprayerStorageView[];
  readonly notices: readonly PollinatorNoticeView[];
  readonly rinsate: readonly RinsateRecordView[];
  readonly contamination: readonly SprayerContaminationView[];
  readonly boomSpills: readonly BoomSpillView[];
  /** The observation's published label inputs for the first field. */
  readonly labelCheck?: SprayLabelCheckView;
  /** Per-field label gate rows, one decision point per relevant field. */
  readonly labelCheckRows?: readonly FieldLabelGateRowView[];
  readonly cleanoutCostCents: number;
  /** Priced cleanout detail the engine charges: crew hours and water. */
  readonly cleanoutLabourHours: number;
  readonly cleanoutWaterLitres: number;
  readonly rinsateDisposalCostCents: number;
  readonly illegalRinsateFineCents: number;
  readonly rinsateDetectionProbability: number;
  readonly noticeValidDays: number;
  readonly enablingTool: string;
  readonly unpublished: readonly UnpublishedFieldView[];
}

/** Label pre-flight inputs the observation publishes for the first field. */
export interface SprayLabelCheckView {
  readonly stage?: string;
  readonly productId?: string;
  readonly rateLbPerAcre: number;
  readonly annualAppliedLbPerAcre: number;
  readonly distanceToSensitiveM?: number;
  readonly bufferM: number;
  readonly harvestDay?: number;
  readonly hoursSinceApplication?: number;
  readonly plantBackElapsedDays?: number;
  readonly plantBackRequiredDays?: number;
  readonly modeOfAction?: string;
  readonly strict: boolean;
  readonly reasons: readonly string[];
  readonly enablingTool: string;
  /** Gate names whose value is synthetic/withheld, never a published value. */
  readonly notPublished?: readonly string[];
}

/**
 * One field's label decision point. Null means the engine publishes no value;
 * `notPublished` names those gates so the client can show "not published"
 * instead of a fabricated zero or a client-side threshold.
 */
export interface FieldLabelGateRowView {
  readonly fieldId: string;
  readonly cropId: string | null;
  readonly stage: string | null;
  readonly productId: string | null;
  readonly rateLbPerAcre: number | null;
  readonly maxRateLbPerAcre: number | null;
  readonly annualAppliedLbPerAcre: number | null;
  readonly annualMaxRateLbPerAcre: number | null;
  readonly bufferM: number | null;
  readonly distanceToSensitiveM: number | null;
  readonly windMaxMph: number | null;
  readonly observedWindMph: number | null;
  readonly reiHours: number | null;
  readonly hoursSinceApplication: number | null;
  readonly phiDays: number | null;
  readonly harvestDay: number | null;
  readonly plantBackDays: number | null;
  readonly plantBackElapsedDays: number | null;
  readonly modeOfAction: string | null;
  readonly reasons: readonly string[];
  /** Engine policy, never a client guess. */
  readonly strict: boolean;
  readonly enablingTool: string;
  readonly notPublished: readonly string[];
}

/** One seed lot on the Seed board with its identity and purity gates. */
export interface SeedLotView {
  readonly lotId: string;
  readonly productId: string;
  readonly quantity: number;
  readonly unit: string;
  readonly valueCents: number;
  readonly seedLotKey: string;
  readonly variety?: string;
  readonly varietyApproved?: boolean;
  readonly approvedSkuId?: string;
  readonly skuApproved?: boolean;
  readonly purity?: number;
  readonly germinationPct?: number;
  readonly vigor?: number;
  readonly certified?: boolean;
  readonly contaminationKind: string;
  readonly contaminationSharePct: number;
  readonly isolationMeasuredM?: number;
  readonly isolationRequiredM?: number;
  readonly isolationMet?: boolean;
  readonly refugeAcres?: number;
  readonly refugeTotalAcres?: number;
  readonly refugeRequiredPct: number;
  readonly refugeMet?: boolean;
  readonly offTypePct?: number;
  readonly offTypeMet?: boolean;
  readonly traitLicensed: boolean;
  readonly savedSeed: boolean;
  readonly stewardshipBlocked: boolean;
  /** Published fine for a saved trait seed lot, 0 when licensed. */
  readonly fineCents: number;
  readonly licensingReceipt?: string;
  readonly cleanoutHoursLogged?: number;
  readonly cleanoutHoursRequired?: number;
  readonly fieldId?: string;
  readonly programmeId?: string;
  readonly sampledYearIndex?: number;
  readonly sampledDay?: number;
}

/**
 * One signed specialty seed programme contract as the Seed ticket reads it.
 * The premium and shortfall rate come from the same engine helpers settlement
 * uses; the final net is priced at delivery and is not shown here.
 */
export interface SeedTicketView {
  readonly contractId: string;
  readonly programmeId: string;
  readonly status: string;
  readonly committedQuantity?: number;
  /** Programme settlement unit: `bu` for seed programmes, `bunch` for florist. */
  readonly unit: string;
  /** Engine programme premium per settlement unit. */
  readonly premiumCentsPerBu: number;
  readonly deliveryDay?: number;
  readonly deliveryYearIndex?: number;
  readonly deliverySlot?: string;
  /** Cents charged per undelivered unit; absent when the programme charges none. */
  readonly shortfallPenaltyCentsPerUnit?: number;
  readonly settledLots: number;
  readonly enablingTool: string;
}

/**
 * The Seed board: identity, purity gates and saved-seed holds for every
 * inventory seed lot, plus the Seed ticket for signed seed contracts. Values
 * the engine keeps private are listed in `unpublished` with their reason
 * instead of being guessed.
 */
export interface SeedDeskView {
  readonly lots: readonly SeedLotView[];
  readonly tickets: readonly SeedTicketView[];
  readonly savedSeedHolds: number;
  readonly purityBreaches: number;
  readonly fineCents: number;
  readonly enablingTool: string;
  readonly unpublished: readonly UnpublishedFieldView[];
}

/** One work order as the Work Orders desk reads it. */
export interface WorkOrderView {
  readonly id: string;
  readonly operation: string;
  readonly fieldId: string;
  readonly status: string;
  readonly progressPct: number;
  readonly priority: number;
  /** Priority before the nightly overdue bumps, and the bump budget. */
  readonly basePriority?: number;
  readonly overdueBumps?: number;
  readonly bumpCap?: number;
  readonly bumpsRemaining?: number;
  /** Priority the next nightly overdue bump would reach, or null at the cap. */
  readonly nextBumpPriority?: number | null;
  /** Seed identity, amount, cost and settlement flag for a planting order. */
  readonly cropId?: string;
  readonly seedUnits?: number;
  readonly seedUnit?: string;
  readonly seedExpenseCents?: number;
  readonly seedSettled?: boolean;
  /** Rated field capacity, last-tick hours and the tick it ran on. */
  readonly areaRateAcH?: number;
  /** Condition-scaled effective field capacity for the bound machine/implement. */
  readonly effectiveAreaRateAcH?: number;
  readonly lastProgressHours?: number;
  readonly lastProgressTick?: number | null;
  readonly totalDistanceKm?: number;
  readonly remainingDistanceKm?: number;
  readonly dueDay: number | null;
  readonly dueYearIndex?: number | null;
  readonly pausedReason: string | null;
  readonly pausedDay: number | null;
  readonly machineId: string | null;
  readonly operatorId: string | null;
  readonly acres: number;
  /** Enterprise the order belongs to, when the engine attributed one. */
  readonly enterpriseId?: string;
  /** Tick the order was created; the fairness queue age is measured from it. */
  readonly createdTick?: number;
  /** Calendar day of year the order was created, derived from createdTick. */
  readonly createdDay?: number;
  /** Crop year the order was created in, derived from createdTick. */
  readonly createdYearIndex?: number;
  readonly startedTick?: number | null;
  /**
   * Queued-order fairness from the scheduler's own age function: ticks
   * waited, the starvation threshold, and whether this is the oldest order.
   */
  readonly fairness?: {
    readonly waitTicks: number;
    readonly waitDays?: number;
    readonly starvationWaitTicks: number;
    readonly longestWaiting: boolean;
  };
  readonly zoneId?: string;
  /** Per-zone completion percent the engine records while a pass runs. */
  readonly zoneProgress?: Readonly<Record<string, number>>;
  /** Zones whose commit bits the engine recorded for this order. */
  readonly committedZones?: readonly string[];
  readonly doneAcres?: number;
  /** Encoded coverage runs the engine persisted for the order's mask. */
  readonly coverageRuns?: number;
  /** Bounded coverage map note: state, cap reason and cap value; never cells. */
  readonly coverageNote?: {
    readonly mapState: 'full' | 'simplified' | 'unavailable' | 'unknown';
    readonly reason?: 'run-cap' | 'cell-cap' | 'unsupported-resolution';
    readonly capValue?: number;
  };
  /** Result of the engine's own coverage invariant check on this order. */
  readonly coverageInvariants?: 'pass' | 'fail';
  readonly coverageInvariantsError?: string;
  readonly operatorQualified?: boolean;
  readonly daylightLegal?: boolean;
  readonly machineServiceDue?: boolean;
  readonly stale?: boolean;
  /**
   * Split-N staging for a fertilize order, from the engine's own planner:
   * warnings plus whether a second layer counts as a genuine split.
   */
  readonly splitStaging?: {
    readonly warnings: readonly string[];
    readonly note?: string;
    /** Share of applied N that stays available (0.67, 0.75 or 1). */
    readonly efficacyFactor?: number;
    /** True when two distinct stages secure the full rate. */
    readonly genuineSplit?: boolean;
  };
}

/** Day, phase and tick the served context was built from. */
export interface ContextBuiltAtView {
  readonly day: number;
  readonly phase: string;
  readonly tick: number;
}

/** One tool's identical-failure count and whether the phase locked it. */
export interface GuardLockView {
  readonly tool: string;
  readonly failures: number;
  readonly locked: boolean;
  /** Phase the lock clears in, from the engine's phase cycle. */
  readonly clearingPhase: string;
}

/** Standing guard state for the strike meter and the integrity desk. */
export interface GuardStateView {
  readonly locks: readonly GuardLockView[];
}

/** Settlement-basis disclosure: which published ids may settle cash. */
export interface SettlementBasisView {
  readonly basis: string;
  readonly persistedIds: readonly string[];
  readonly projectionIds: readonly string[];
  readonly forecastIds: readonly string[];
  readonly projectionsExcludedFromSettlement: boolean;
  readonly truncated?: boolean;
}

/** Advisory label carried by projection-only field and herd values. */
export interface AdvisoryProjectionDisclosureView {
  readonly basis: string;
  readonly settlementInput: boolean;
  readonly fieldIds: readonly string[];
  readonly herdIds: readonly string[];
  readonly forecastFieldIds: readonly string[];
  readonly note: string;
  readonly truncated?: boolean;
}

/** Basis chips: what is persisted settlement input and what is advisory. */
export interface BasisDisclosureView {
  readonly settlement?: SettlementBasisView;
  readonly advisory?: AdvisoryProjectionDisclosureView;
}

/**
 * One worker on the People desk. `workerId` and `name` are the identity the
 * desk reads; the remaining members mirror the labour readiness projection when
 * it reports them, and an absent member means the engine did not publish it
 * (never zero).
 */
export interface WorkerView {
  readonly workerId?: string;
  readonly name?: string;
  readonly role?: string;
  readonly skill?: number;
  readonly wageCentsPerHour?: number;
  readonly fatigue?: number;
  readonly morale?: number;
  readonly certifications?: readonly string[];
  readonly timeOffDays?: number;
  readonly injured?: boolean;
  readonly ill?: boolean;
  /** Active injury record behind the injured flag with its recovery days. */
  readonly injury?: {
    readonly kind: string;
    readonly severity: string;
    readonly daysRemaining: number;
  };
  /** Active illness recovery countdown behind the ill flag. */
  readonly illness?: { readonly daysRemaining: number };
  readonly specialty?: string;
  readonly qualifiedOperations?: readonly string[];
  readonly hoursUsedToday?: number;
  readonly hoursBudget?: number;
  readonly shiftHours?: number;
  /** Multiple paid for hours above the hand's shift (engine chore overtime band). */
  readonly overtimeMultiplier?: number;
  readonly overtimeHours?: number;
  readonly noShowProb?: number;
  /** Engine resignation probability from fatigue and late pay, 0..1. */
  readonly resignationRisk?: number;
  readonly managerId?: string;
  readonly payAccruedCents?: number;
  readonly withheldPayCents?: number;
  readonly withheldReason?: string;
  readonly withheldTaskId?: string | null;
  readonly withheldReleaseTool?: string;
  readonly spanUsed?: number;
  readonly spanLimit?: number;
  readonly dutyStatus?: string;
  /** PPE stock state the flower-cut gate reads. */
  readonly ppeEligible?: boolean;
  readonly ppeFactor?: number;
  readonly ppeStocked?: boolean;
  readonly certAttempts?: number;
  readonly nextAttemptDay?: number | null;
  /**
   * Pre-exam pass probability per unheld certification id, from
   * `certExamPassProbability(certification, worker.skill)`. Absent when the
   * worker publishes no skill.
   */
  readonly certExamPassProbabilities?: Readonly<Record<string, number>>;
  readonly spendLimitCents?: number;
  readonly stockChoresQualified?: readonly string[];
  readonly specialtyNote?: string;
  readonly dutyCount?: number;
  readonly overdueDutyIds?: readonly string[];
  readonly blockedCapabilities?: readonly string[];
  readonly alternatives?: readonly string[];
  readonly parlorQualified?: boolean;
  readonly cdlExemptMiles?: number;
  /** True when specialty and skill qualify this hand for an ornamental flower cut. */
  readonly flowerCutQualified?: boolean;
  /** Herd chores this hand's skill and specialty qualify them to bind. */
  readonly qualifiedCareTasks?: readonly string[];
  /** Active haul load bound to this operator, with weight and queue idle cost. */
  readonly activeLoad?: {
    readonly orderId: string;
    readonly bushels: number;
    readonly weightLb: number;
    readonly dest: string;
    readonly usableFuelL?: number;
    readonly queueWaitHours?: number;
    readonly queueIdleCostCents?: number;
  } | null;
  /** Queued or proposed haul orders bound to this operator. */
  readonly queuedHauls?: readonly {
    readonly orderId: string;
    readonly bushels: number;
    readonly dest: string;
    readonly status: string;
  }[];
  /** Paused hauls bound to this operator with their gate reason and next tool. */
  readonly blockedHauls?: readonly {
    readonly orderId: string;
    readonly code: string;
    readonly reasons: readonly string[];
    readonly enablingTool: string;
  }[];
  /** Standing duties this hand is rostered to. */
  readonly standingDuties?: readonly {
    readonly id: string;
    readonly task: string;
    readonly intervalDays: number;
    readonly dueDay?: number;
    readonly enablingTool?: string;
  }[];
  /** True for the owner: the certification gates do not bind the owner. */
  readonly certificationExempt?: boolean;
  readonly payrollOverdueDays?: number;
  readonly rampDaysRemaining?: number;
  readonly nightExposureCount?: number;
  readonly owner?: boolean;
  readonly directReports?: number;
  readonly stress?: number;
  readonly sleepDebt?: number;
  readonly wellbeingBand?: string;
  readonly restDayRecommended?: boolean;
  readonly [key: string]: unknown;
}

export interface ProductView {
  readonly productId: string;
  readonly name: string;
  readonly category?: string;
  readonly basePriceCents?: number;
  readonly unit?: string;
  readonly supplierId?: string;
  readonly stockQuantity?: number;
  /** Seed-order deposit share published by the engine input market. */
  readonly seedDepositPct?: number;
  /** Seed-order restocking fee share, equal to the deposit share. */
  readonly seedRestockingFeePct?: number;
}

export interface TurnContext {
  readonly turnId: string;
  readonly session: SessionView;
  readonly observation: unknown;
  readonly weather: WeatherView;
  readonly calendar?: CalendarView;
  readonly alerts: readonly unknown[];
  readonly deadlines: readonly unknown[];
  /** Bounded notice slice plus the truthful total it was cut from. */
  readonly notices?: readonly NoticeView[];
  readonly noticeCount?: number;
  readonly noticesDropped?: number;
  /** Notices carrying an enabling read/action tool, across the whole feed. */
  readonly actionableNotices?: number;
  /** Active enterprise domains the engine derived from state presence. */
  readonly domains?: readonly string[];
  /** Bounded, relevance-ordered opportunity slice with its engine totals. */
  readonly opportunities?: readonly OpportunityView[];
  /** Available candidate levers the slice was cut from. */
  readonly opportunityCandidates?: number;
  /** Levers in the engine's closed catalog, available or not. */
  readonly opportunityCatalog?: number;
  /** Input deliveries scheduled but not yet received. */
  readonly pendingInputs?: readonly PendingInputView[];
  /** Engine cash-flow projection; an estimate, never settled cash. */
  readonly cashFlow?: CashFlowView;
  /** Day/phase/tick the served context was built at, for the freshness stamp. */
  readonly builtAt?: ContextBuiltAtView;
  /** Live grid telemetry: world scope, roll-up cache and per-field grids. */
  readonly spatial?: SpatialView;
  /** The engine's settled record of the previous day, for the Night brief. */
  readonly nightClose?: NightCloseView;
  /**
   * Per-domain state-invariant boundary verdicts for the current state, so
   * the integrity desk can show a pass/fail row per boundary domain instead
   * of stating that no verdict is published.
   */
  readonly boundaryVerdicts?: readonly RunBoundaryVerdictView[];
  /** Per-collection uniqueness checks for the current state, count and outcome. */
  readonly uniquenessChecks?: readonly RunUniquenessCheckView[];
  /** Engine-evaluated probe/audit rows for the current state. */
  readonly probeAudit?: readonly RunProbeAuditView[];
  /** Critical delegated work still awaiting a manager review. */
  readonly reviewBacklog?: {
    readonly criticalUnreviewed: number;
    readonly taskIds: readonly string[];
  };
  readonly fields: readonly unknown[];
  readonly herds: readonly HerdView[];
  readonly poultryNextActions?: readonly PoultryNextActionView[];
  readonly parlourCrew?: readonly ParlourCrewView[];
  readonly livestock?: readonly LivestockSpeciesView[];
  readonly workOrders: readonly WorkOrderView[];
  readonly capacity?: CapacityView;
  readonly machines: readonly MachineView[];
  readonly workers: readonly WorkerView[];
  readonly housings: readonly unknown[];
  readonly inventory: readonly unknown[];
  readonly crops: readonly unknown[];
  readonly products: readonly ProductView[];
  readonly records: readonly EntityRecordView[];
  readonly marketPrices: readonly MarketPriceView[];
  readonly finance: FinanceView;
  /** Bounded domain projections for the Farm Office desks. */
  readonly desks?: DeskViews;
  /** Basis chips: which published ids settle and which are advisory only. */
  readonly basis?: BasisDisclosureView;
  readonly tools: readonly ToolView[];
  readonly roundBudget: {
    readonly used: number;
    readonly left: number;
    readonly max: number;
  };
  /** Identical-failure counts and phase locks, for the strike meter. */
  readonly guards?: GuardStateView;
}

/**
 * Per-tool preview and receipt payload published on a tool envelope: what the
 * call would (or did) change, its preview digest, and the bounded primitive
 * detail lines the action dialog preview and settlement preview render.
 */
export interface ToolPreviewPayload {
  /** True when the call would change farm state. */
  readonly stateChanged?: boolean;
  /** Top-level state sections the call changed. */
  readonly changedSections?: readonly string[];
  /** Digest of the previewed state; never the state itself. */
  readonly previewDigest?: string;
  /** Bounded primitive detail lines the receipt itemizes. */
  readonly details?: Readonly<Record<string, string | number | boolean>>;
}

export interface ToolEnvelopeSummary {
  readonly ok: boolean;
  readonly name?: string;
  readonly code?: string;
  readonly message?: string;
  readonly ignoredArgs?: readonly string[];
  /** Engine status for the row: ok, queued, partial, rejected or error. */
  readonly status?: string;
  /** Whole-state hash after the call (canonical, engine-computed). */
  readonly stateHash?: string;
  /** Hash before the call, present only when the call left state unchanged. */
  readonly stateHashBefore?: string;
  /** NAV after the call, in cents; an engine-settled value. */
  readonly navCents?: number;
  /** NAV before the call, present only when the state was unchanged. */
  readonly navCentsBefore?: number;
  /** Batch dedupe outcome: fresh execution or a cached replay. */
  readonly dedupeOutcome?: 'fresh' | 'cached' | 'conflict';
  /** True when the batch rolled this row back after a later call failed. */
  readonly rolledBack?: boolean;
  /** True when the call succeeded and its state change was kept. */
  readonly kept?: boolean;
  /** Zero-based index of the call that failed the batch. */
  readonly failedIndex?: number;
  /** Bounded primitive result fields so the receipt can itemize the outcome. */
  readonly details?: Readonly<Record<string, string | number | boolean>>;
  /**
   * Per-tool preview/receipt payload: the state sections a call changed, its
   * preview digest and the bounded detail lines the action dialog and
   * settlement preview render.
   */
  readonly preview?: ToolPreviewPayload;
  /** Schema/argument checks the engine published for a rejected call. */
  readonly issues?: readonly {
    readonly path: string;
    readonly message: string;
  }[];
}

export interface TurnResultView {
  readonly turnId: string;
  readonly ok: boolean;
  readonly code: string;
  readonly roundsUsed: number;
  readonly roundsLeft: number;
  readonly results: readonly ToolEnvelopeSummary[];
}

export interface PreviewResult {
  readonly name: string;
  readonly ok: boolean;
  readonly code: string;
  readonly stateChanged: boolean;
  readonly changedSections: readonly string[];
  readonly message?: string;
  readonly details?: Record<string, string | number | boolean>;
  /** Digest of the isolated preview state; never the state itself. */
  readonly previewDigest?: string;
  /** Hash of the live state the preview started from. */
  readonly stateHashBefore?: string;
}

/** One bounded, redacted call in the Session Console. */
export interface ConsoleCallView {
  readonly index: number;
  readonly tool: string;
  readonly ok: boolean;
  readonly at: string;
  readonly state: 'pending' | 'complete';
  readonly code?: string;
  /** Primitive, redacted argument keys and values only. */
  readonly args?: Readonly<Record<string, string | number | boolean>>;
  /** Bounded primitive result fields so a receipt can be itemized. */
  readonly result?: Readonly<Record<string, string | number | boolean>>;
}

/**
 * Honest save state for a session. `unsaved` means the live state hash differs
 * from the latest persisted snapshot; a missing snapshot is "not published",
 * never a claim that everything was saved.
 */
export interface SessionPersistenceView {
  readonly state: 'persisted' | 'in-memory' | 'not published';
  readonly saved: boolean;
  readonly unsaved: boolean;
  readonly snapshotCount: number;
  readonly lastSavedStateHash?: string;
  readonly liveStateHash?: string;
}

/** Bounded observability slice for the Session Console. */
export interface SessionConsoleView {
  readonly calls: readonly ConsoleCallView[];
  readonly callsDropped: number;
  readonly persistence: SessionPersistenceView;
  /** Strike/lock status, shared with the integrity desk. */
  readonly guards?: GuardStateView;
}

export interface SessionDetail {
  readonly session: SessionView;
  readonly context?: TurnContext;
  readonly inbox?: readonly InboxEntryView[];
  readonly console?: SessionConsoleView;
}

export type JobEvent =
  | {
      readonly kind: 'job_started';
      readonly jobId: string;
      readonly at: string;
    }
  | {
      readonly kind: 'log';
      readonly jobId: string;
      readonly stream: 'stdout' | 'stderr';
      readonly line: string;
      readonly at: string;
    }
  | {
      readonly kind: 'progress';
      readonly jobId: string;
      readonly progress: JobProgressView;
      readonly at: string;
    }
  | {
      readonly kind: 'job_finished';
      readonly jobId: string;
      readonly status: JobStatus;
      readonly exitCode?: number;
      readonly at: string;
    };

export type SessionEvent =
  | { readonly kind: 'session_started'; readonly sessionId: string }
  | {
      readonly kind: 'turn_requested';
      readonly sessionId: string;
      readonly turnId: string;
    }
  | {
      readonly kind: 'turn_resolved';
      readonly sessionId: string;
      readonly turnId: string;
    }
  | {
      readonly kind: 'state_changed';
      readonly sessionId: string;
      readonly session: SessionView;
    }
  | {
      readonly kind: 'phase_advanced';
      readonly sessionId: string;
      readonly phase: Phase;
      readonly day: number;
    }
  | {
      readonly kind: 'day_advanced';
      readonly sessionId: string;
      readonly day: number;
    }
  | {
      readonly kind: 'session_completed';
      readonly sessionId: string;
      readonly runRef: string;
      readonly outcome: FarmOutcome;
    }
  | {
      readonly kind: 'session_failed';
      readonly sessionId: string;
      readonly message: string;
    }
  | { readonly kind: 'stream_closed'; readonly sessionId: string };

export interface RunFilter {
  readonly outcome?: FarmOutcome;
  readonly provider?: string;
  readonly seasonId?: string;
  readonly limit: number;
  readonly offset: number;
}

export interface ReplayQuery {
  readonly offset: number;
  readonly limit: number;
  readonly diffFrom?: number;
  readonly diffTo?: number;
}

// --- Route schemas for the OpenAPI document -------------------------------
// The handlers keep parsing `new URL(request.url)` themselves, so query
// schemas stay open and add no numeric bounds: a value the handler clamps must
// not become a rejection here. String lengths mirror the limits queryString
// already enforced.

/** Success envelope shared by the dashboard JSON routes. */
export const ApiOkEnvelopeSchema = <T extends TSchema>(data: T) =>
  Type.Object({
    kind: Type.Literal('api_ok'),
    schemaVersion: Type.Literal(SCHEMA_VERSION),
    requestId: Type.String(),
    data,
  });

/** Browser-safe operator session state; mirrors {@link AuthSessionView}. */
export const AuthSessionViewSchema = Type.Object({
  authenticated: Type.Boolean(),
  tokenRequired: Type.Boolean(),
  idleTimeoutSeconds: Type.Optional(Type.Number()),
});

/** Query objects stay open: handlers ignore unknown parameters. */
const OpenQuery = <T extends Parameters<typeof Type.Object>[0]>(
  properties: T,
) => Type.Object(properties, { additionalProperties: true });

/**
 * Integer query value. Query strings arrive as text, so the schema accepts
 * canonical decimal text - including an empty value, which the handlers treat
 * as absent - as well as a real integer. Handlers still parse and clamp it.
 */
const QueryInt = Type.Union([
  Type.Integer(),
  Type.String({ pattern: '^(-?[0-9]+)?$' }),
]);

export const SessionIdParamsSchema = Type.Object({
  sessionId: BoundedString(128),
});

export const JobIdParamsSchema = Type.Object({
  jobId: BoundedString(128),
});

export const RunRefParamsSchema = Type.Object({
  runRef: BoundedString(1024),
});

export const SeasonIdParamsSchema = Type.Object({
  seasonId: BoundedString(256),
});

export const ProviderParamsSchema = Type.Object({
  provider: BoundedString(64),
});

/** GET /api/runs filters and page window. */
export const RunsQuerySchema = OpenQuery({
  provider: Type.Optional(Type.String({ maxLength: 128 })),
  outcome: Type.Optional(Type.String({ maxLength: 64 })),
  seasonId: Type.Optional(Type.String({ maxLength: 256 })),
  offset: Type.Optional(QueryInt),
  limit: Type.Optional(QueryInt),
});

/** GET /api/runs/:runRef/replay page window and optional frame diff. */
export const ReplayQuerySchema = OpenQuery({
  offset: Type.Optional(QueryInt),
  limit: Type.Optional(QueryInt),
  diffFrom: Type.Optional(QueryInt),
  diffTo: Type.Optional(QueryInt),
});

/** GET /api/runs/:runRef/replay/state frame selector. */
export const ReplayStateQuerySchema = OpenQuery({
  tick: Type.Optional(QueryInt),
});

/** GET /api/compare run references. */
export const CompareQuerySchema = OpenQuery({
  left: Type.Optional(Type.String({ maxLength: 1024 })),
  right: Type.Optional(Type.String({ maxLength: 1024 })),
});

/** GET /api/sessions status filter. */
export const SessionsQuerySchema = OpenQuery({
  status: Type.Optional(Type.String({ maxLength: 32 })),
});

/** GET /api/sessions/:sessionId/tools tool filters. */
export const SessionToolsQuerySchema = OpenQuery({
  domain: Type.Optional(Type.String({ maxLength: 128 })),
  phase: Type.Optional(Type.String({ maxLength: 64 })),
  available: Type.Optional(Type.String({ maxLength: 8 })),
});

/** GET /api/sessions/:sessionId/history page window. */
export const SessionHistoryQuerySchema = OpenQuery({
  offset: Type.Optional(QueryInt),
  limit: Type.Optional(QueryInt),
});

/** GET /api/models provider selector and refresh flag. */
export const ModelsQuerySchema = OpenQuery({
  provider: Type.Optional(Type.String({ maxLength: 32 })),
  refresh: Type.Optional(Type.String({ maxLength: 8 })),
});

/** GET /api/jobs status filter. */
export const JobsQuerySchema = OpenQuery({
  status: Type.Optional(Type.String({ maxLength: 32 })),
});

/** GET /api/seasons/:seasonId/progress event offset. */
export const SeasonProgressQuerySchema = OpenQuery({
  offset: Type.Optional(QueryInt),
});
