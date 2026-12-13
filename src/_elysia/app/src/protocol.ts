import { type Static, Type } from '@sinclair/typebox';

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
  readonly details?: Record<string, unknown>;
}

export type ApiResponse<T> = ApiSuccessEnvelope<T> | ApiErrorEnvelope;

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
export type SeedMode = 'random' | 'fixed';
export type Phase = 'morning' | 'afternoon' | 'evening' | 'night';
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

export interface ConfigView {
  readonly dataDir: string;
  readonly seedMode: SeedMode;
  readonly logLevel: LogLevel;
  readonly providerConfigured: {
    readonly openrouter: boolean;
    readonly opencode: boolean;
    readonly ollama: boolean;
  };
  readonly ollamaBaseUrl: string;
  readonly maxParallelRuns: number;
  readonly observability: ObservabilityLevel | null;
  readonly perturbation: PerturbationProfileId | null;
  readonly stance: string | null;
  readonly validateAlways: boolean;
  readonly version: string;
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
  readonly navCents?: number;
  readonly navBasis?: 'holding' | 'forced';
  readonly profitable?: boolean;
  readonly createdAt?: string;
  readonly status?: 'running' | 'completed' | 'failed';
  readonly hasResultCard: boolean;
  readonly hasManifest: boolean;
  readonly hasArchive: boolean;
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
}

export interface RunsPage {
  readonly items: readonly RunListItem[];
  readonly total: number;
}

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
  readonly stateHash: string;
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

export interface ValiditySummaryView {
  readonly rows: readonly ValidityGateRowView[];
  readonly releaseReady: boolean;
  readonly note?: string;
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
}

export interface TranscriptEntryView {
  readonly seq: number;
  readonly tick: number;
  readonly phase: string;
  readonly round: number;
  readonly toolCalls: readonly string[];
  readonly errorCode: string | null;
}

export interface TranscriptView {
  readonly entries: readonly TranscriptEntryView[];
  readonly total: number;
  readonly providerTurnCount: number;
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
  readonly entries: readonly HumanLeaderboardEntryView[];
  readonly practiceRuns: number;
}

export interface SeasonReportView {
  readonly seasonId: string;
  readonly generatedAt: string;
  readonly sealStatus: 'sealed' | 'legacyUnsealed';
  readonly totals: unknown;
  readonly failures: Record<string, number>;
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

export const JobRequestSchema = Type.Union([
  Type.Object(
    {
      kind: Type.Literal('run'),
      driver: Type.Union([
        Type.Literal('noop_loop'),
        Type.Literal('scripted_farm_year'),
        Type.Literal('ai'),
      ]),
      seed: Type.Optional(BoundedString(128)),
      years: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
      provider: Type.Optional(BoundedString(64)),
      model: Type.Optional(BoundedString(128)),
      observability: Type.Optional(ObservabilitySchema),
      perturbation: Type.Optional(PerturbationSchema),
    },
    { additionalProperties: false },
  ),
  Type.Object(
    {
      kind: Type.Literal('season'),
      seasonId: Type.Optional(BoundedString(256)),
      provider: Type.Union([
        Type.Literal('mock'),
        Type.Literal('scripted'),
        Type.Literal('openrouter'),
        Type.Literal('opencode'),
        Type.Literal('ollama'),
      ]),
      models: Type.Array(BoundedString(128), { minItems: 1, maxItems: 32 }),
      seeds: Type.Optional(Type.Array(BoundedString(128), { maxItems: 101 })),
      runs: Type.Optional(Type.Integer({ minimum: 1, maximum: 101 })),
      days: Type.Optional(Type.Integer({ minimum: 1, maximum: 3650 })),
      maxParallel: Type.Optional(
        Type.Integer({ minimum: 1, maximum: 1_000_000 }),
      ),
      observability: Type.Optional(ObservabilitySchema),
      perturbation: Type.Optional(PerturbationSchema),
      difficulty: Type.Optional(DifficultySchema),
      resume: Type.Optional(Type.Boolean()),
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

export const PreviewRequestSchema = Type.Object(
  { calls: Type.Array(BatchCallSchema, { maxItems: 12 }) },
  { additionalProperties: false },
);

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
  readonly observability?: string;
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
  readonly inputSchema: Record<string, unknown>;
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

export interface EntityRecordView {
  readonly kind: string;
  readonly id: string;
  readonly label?: string;
  readonly detail?: string;
  readonly fields?: Readonly<Record<string, string | number | boolean>>;
  /** Ids this record references (or is referenced by) in the farm state. */
  readonly links?: readonly string[];
}

/** One saleable lot with the engine's payable quote and quality factors. */
export interface SaleableLotView {
  readonly lotId: string;
  readonly cropId: string;
  readonly quantity: number;
  readonly unit: string;
  readonly grade: string | null;
  readonly basePriceCentsPerUnit: number;
  readonly netQuoteCentsPerUnit: number;
  readonly spotQuoteCentsPerUnit?: number;
  readonly spotQuoteSource?: 'lot-value' | 'market-grade';
  readonly gradeDiscountRate?: number;
  readonly buyerStandingMultiplier?: number;
  readonly moisturePct: number | null;
  readonly projectedMoisturePct?: number | null;
  readonly moistureDiscountCents?: number | null;
  readonly testWeightLbPerBu: number | null;
  /** Catalog typical test weight for this crop, the honest gauge scale. */
  readonly typicalTestWeightLbPerBu?: number | null;
  readonly proteinPct?: number | null;
  readonly mycotoxinRiskIndex?: number | null;
  readonly dockagePct?: number;
  readonly crackedGrainPct?: number | null;
  readonly binMixingDockagePct?: number;
  readonly wetHoldingHours: number;
  readonly wetHoldingLimitHours: number | null;
  readonly inspectionRecommended?: boolean;
  readonly phiViolated: boolean;
  readonly sampleGradeSuspected: boolean;
  readonly traceable?: boolean;
  readonly provenanceLotId?: string;
  readonly priceSourceId?: string;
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
  readonly expiresDay?: number;
  readonly expiresYearIndex?: number;
  readonly pnlCents?: number;
  readonly marginFloorCents?: number;
}

export interface MarketPositionsView {
  readonly futures: readonly FuturesPositionView[];
  readonly options: readonly OptionPositionView[];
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
}

/** One NPC competitor's share of the pooled elevator bookings. */
export interface ElevatorOwnerUnitsView {
  readonly ownerId: string;
  readonly bookedUnits: number;
  readonly sharePct: number;
}

export interface ElevatorView {
  readonly slots: readonly ElevatorSlotView[];
  readonly capacityUnits: number;
  readonly bookedUnits: number;
  readonly bookedUnitsByOwner?: readonly ElevatorOwnerUnitsView[];
  readonly queueDays: number;
  readonly handlingCentsPerBu?: number;
  readonly freightCentsPerKm: number;
  readonly queueCostCentsPerHour: number;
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
  readonly signalRef: string;
}

export interface ForecastView {
  readonly id: string;
  readonly topic: string;
  readonly subjectId: string;
  readonly forecastValue: number;
  /** Forecast interval bounds, when the engine published both. */
  readonly p10?: number;
  readonly p90?: number;
  readonly horizonDays: number;
  readonly resolved: boolean;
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
  /** Values the plan asks for that the engine does not publish, with reasons. */
  readonly unpublished?: readonly UnpublishedFieldView[];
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

/** One persisted elevator settlement posting. */
export interface SettlementReceiptView {
  readonly ticketId: string;
  readonly lotId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly netCents: number;
  readonly workOrderId?: string;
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

/** Bounded market and settlement facing projection. */
export interface SalesDeskView {
  readonly saleableLots?: readonly SaleableLotView[];
  readonly marketPositions?: MarketPositionsView;
  readonly buyerStanding?: BuyerStandingView;
  readonly elevator?: ElevatorView;
  readonly marketing?: MarketingView;
  readonly contracts?: ContractTermsView;
  readonly buyerTerms?: BuyerTermsView;
  /** Persisted post-commit settlement receipts for the sale spine. */
  readonly settlementReceipts?: SettlementReceiptBoardView;
  /** Engine-shaped slices kept off the typed wire contract, still bounded. */
  readonly parkedOrders?: unknown;
  readonly credentials?: unknown;
  readonly auctions?: unknown;
  readonly culls?: unknown;
  readonly disposal?: unknown;
  readonly programHints?: unknown;
  readonly customHire?: CustomHireDeskView;
  readonly assetSales?: unknown;
  readonly energyExport?: unknown;
  readonly ecosystem?: unknown;
  readonly coopPatronage?: unknown;
}

export interface StorageStructureView {
  readonly id: string;
  readonly name: string;
  readonly capacity: number;
  readonly capacityUnit: string;
  readonly used: number;
  readonly free: number;
  readonly condition: number;
  readonly riskSummary?: {
    readonly heating: boolean;
    readonly sampleGradeSuspected: boolean;
    readonly wetHolding: boolean;
  };
  readonly stormDamagePct?: number;
  readonly floodProtected?: boolean;
  readonly prepFreshDaysRemaining?: number;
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
  readonly grade?: string | null;
  readonly storability?: number;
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
  /** Grain temperature the engine scored; absent when no lot probe exists. */
  readonly grainTemperatureC?: number;
  /** Persisted clamp condition for root lots (e.g. protected). */
  readonly clampCondition?: string;
  readonly flowerGrade?: string | null;
  readonly vaseLifeDaysRemaining?: number | null;
  readonly turgorPct?: number | null;
  readonly damagePct?: number | null;
  readonly flowerUnit?: string;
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
}

/** One week of contractor capacity and its quoted rate. */
export interface ContractorWeekQuoteView {
  readonly weekIndex: number;
  readonly remainingCapacityPct: number;
  readonly quotedRateCents: number;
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
}

export interface ContractorDeskView {
  readonly bookings: readonly ContractorBookingView[];
  readonly quotes?: {
    readonly spraying?: ContractorServiceQuoteView;
    readonly combineHarvest?: ContractorServiceQuoteView;
    readonly till?: ContractorServiceQuoteView;
    readonly drill?: ContractorServiceQuoteView;
    readonly plant?: ContractorServiceQuoteView;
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
  readonly openLoans?: readonly EmergencyLoanDeskView[];
  readonly defaultReceipt?: {
    readonly loanId: string;
    readonly outstandingCents: number;
    readonly lenderStanding: number;
    readonly creditRating: string;
    readonly enablingTool: string;
  };
}

/** Finance desk projection: ledger balances plus the emergency loan slice. */
export interface FinanceDeskView {
  readonly cashCents?: number;
  readonly debtCents?: number;
  readonly operatingLineCents?: number;
  readonly navCents?: number;
  readonly emergencyLoan?: EmergencyLoanDeskSlice;
}

/** One enterprise's planned acres in the filed whole-farm plan. */
export interface FarmPlanAcreageView {
  readonly enterpriseId: string;
  readonly acres: number;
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
  readonly enforcementActive: boolean;
  readonly nextCovenantCheckDay: number;
  readonly enablingTool?: string;
  readonly payoffEnablingTool?: string;
}

/**
 * Tax slice for the year to date: income, tax due, prepaid and balance, plus
 * whether the return and extension are on file. The engine owns the numbers;
 * the desk never estimates a tax liability.
 */
export interface TaxDeskView {
  readonly incomeCents: number;
  readonly taxDueCents: number;
  readonly prepaidCents: number;
  readonly balanceDueCents: number;
  readonly filedThisYear: boolean;
  readonly extensionThisYear: boolean;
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
export interface LabourDeskView {
  readonly assessedPenaltyCents: number;
  readonly penaltyNoticeCount: number;
  readonly lastPenaltyNight?: LabourNightView;
  readonly unfiledMarkers: readonly string[];
  readonly reserveBondCents: number;
  readonly onCallHead: number;
  readonly reserveConfigured: boolean;
  readonly reserveLastDraw?: LabourNightView;
  readonly enablingTool?: string;
  readonly reserveEnablingTool?: string;
  readonly freshAsOfDay: number;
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
  readonly pastureAcres: number;
  readonly densityAuHa: number;
  readonly sustainableAuHa: number;
  readonly conditionPenalty: number;
  readonly mortalityUplift: number;
  readonly overstocked: boolean;
  readonly basis: string;
  readonly enablingTool: string;
}

/** Stored-forage reserve standing beside the grazed pasture. */
export interface PastureReserveView {
  readonly pastureAcres: number;
  readonly estimatedHayKg: number;
  readonly silageQualityScore: number;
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
}

/** Pasture rotation board, stocking card, reserves card and lease sheet. */
export interface PastureDeskView {
  readonly paddocks: readonly PasturePaddockView[];
  readonly stocking: readonly PastureStockingView[];
  readonly reserve?: PastureReserveView;
  readonly leases: readonly PastureLeaseView[];
  readonly pastureAcres: number;
  /** Grazing acres carried by one animal-unit-month. */
  readonly acresPerAum: number;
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
  readonly ruleKind: string | null;
  readonly ruleBound: boolean;
  readonly linkedId: string | null;
  readonly hoursSavedPerDay: number;
  readonly hoursStillRequiredPerDay: number;
  readonly enablingTool: string;
  readonly lastRun: {
    readonly applied: boolean;
    readonly reason: string;
  } | null;
}

/** Installed automation, its load and the last Night's executions. */
export interface AutomationDeskView {
  readonly assets: readonly AutomationAssetDeskView[];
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

/** The power seam as the infrastructure desk publishes it. */
export interface InfrastructurePowerView {
  readonly gridUp: boolean;
  readonly cause?: string;
  readonly outageDaysRemaining: number;
  readonly generatorFuelL: number;
  /** Installed automation draw the backup generator must carry. */
  readonly installedAutomationLoadKw: number;
  /** Hours the generator runs on its current fuel at the installed load. */
  readonly generatorReserveHours: number;
  readonly pausedAutomation: readonly {
    readonly assetId: string;
    readonly kind: string;
    readonly loadKw: number;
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
    readonly freezing: boolean;
    readonly mudWorkHours: number;
    readonly condition: number;
    readonly grounded: boolean;
    readonly available: boolean;
    readonly layUpStructureId: string | null;
    readonly readyTick?: number;
    readonly enablingTool?: string;
  }[];
  readonly structures: readonly {
    readonly id: string;
    readonly condition: number;
    readonly resaleValueCents: number;
    readonly stormDamagePct: number;
    readonly floodProtected: boolean;
    readonly cause: string | null;
    readonly enablingTool?: string;
  }[];
  readonly assets: readonly {
    readonly id: string;
    readonly kind: string;
    readonly conditionPct: number;
    readonly dueDay: number;
    readonly failed: boolean;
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
  }[];
  readonly winterisation: {
    readonly deadlineDay: number;
    readonly dueCount: number;
    readonly burstCostEstimateCents: number;
    readonly forecastMinC: number;
    readonly freezeRiskTonight: boolean;
    readonly basis: string;
    readonly settlementInput: boolean;
    readonly projectedFields: readonly string[];
  };
  readonly automation?: AutomationDeskView;
  /** Environmental derived readout, narrowed to the pasture-facing fields. */
  readonly derived?: InfrastructureDerivedView;
}

/**
 * Bounded, redacted projections of the engine observation for Farm Office
 * desks. Typed slices are the wire contract; `unknown` slices are bounded
 * engine-shaped payloads the UI may render generically.
 */
export interface DeskViews {
  readonly sales?: SalesDeskView;
  readonly storage?: StorageDeskView;
  readonly finance?: FinanceDeskView;
  readonly infrastructure?: InfrastructureDeskView;
  readonly apiary?: unknown;
  readonly community?: {
    readonly reputation?: unknown;
    readonly regulatorStanding?: unknown;
    readonly coop?: unknown;
    /** Per-neighbour detail: name, kind, distance, bearing, standing. */
    readonly neighbours?: unknown;
    /** Aggregate standing: average, band, donations and intake. */
    readonly standing?: unknown;
  };
  /** Open incidents with their playbook remainder, deadline and daily loss. */
  readonly incidents?: readonly {
    readonly id: string;
    readonly kind: string;
    readonly status: string;
    readonly remainingActions: readonly string[];
    readonly deadlineDay: number;
    readonly lossPerDayCents: number;
    readonly responseScore?: number;
  }[];
  readonly floodProtected?: {
    readonly machines: number;
    readonly structures: number;
  };
  readonly contractor?: ContractorDeskView;
  /** Trial balance and newest postings for the Money tab. */
  readonly ledger?: LedgerDeskView;
  readonly information?: unknown;
  /** Notebook sections, one bounded archive page and the scratchpad. */
  readonly memory?: MemoryDeskView;
  readonly marketReport?: unknown;
  readonly ecology?: {
    readonly wildlife?: WildlifeCatalogueView;
    readonly diversified?: unknown;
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
  readonly labour?: LabourDeskView;
  /** Negotiation room sessions, with the hidden walk-away band withheld. */
  readonly negotiation?: NegotiationDeskView;
  /** Conservation and hunting easements: enrollments, bands and clawback. */
  readonly landEnterprise?: LandEnterpriseDeskView;
  readonly farmPlan?: FarmPlanDeskView;
  readonly carryover?: unknown;
  readonly readiness?: unknown;
  readonly protectedLand?: unknown;
  readonly crop?: CropDeskView;
  readonly market?: MarketDeskView;
  readonly flowerEnterprise?: FlowerEnterpriseView;
  readonly pest?: PestDeskView;
  readonly equipment?: EquipmentDeskView;
  /** Mustered herd-work sessions, cold chain and drench resistance. */
  readonly herdWork?: HerdWorkDeskView;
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
    readonly initialFeePaid: boolean;
    readonly anniversaryMonth: number | null;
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
  readonly unpublished: readonly UnpublishedFieldView[];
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
  readonly processedKg?: number;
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
  readonly seasonStartDay?: number;
  readonly seasonEndDay?: number;
  readonly growthTargetDays?: number;
  readonly inSeason?: boolean;
  readonly lateHarvestMortalityEstimatePct?: number;
  readonly grade?: 'A' | 'B' | 'C';
  readonly gradeBasis?: string;
  readonly gradeSettlementInput?: boolean;
}

/** One species-specific chore the Animals desk can act on. */
export interface SpeciesChoreView {
  readonly id: string;
  readonly choreId: string;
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
  readonly efficacy: number;
  readonly costCentsPerAcre: number;
  readonly persistenceDays: number;
}

export interface BeneficialCatalogueView {
  readonly profiles: readonly BeneficialProfileView[];
  /** Active-release cap per field, from the engine constant. */
  readonly maxActivePerField?: number;
  readonly enablingTool?: string;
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
  readonly damagePerAnimalDay: number;
  readonly economicThreshold: number;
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
}

export interface MarketDeskView {
  readonly events: readonly MarketEventView[];
  readonly recentCloses: readonly MarketCloseView[];
  readonly spikeMultiplier?: number;
  readonly futuresCurve: readonly FuturesCurveView[];
  /** Active input-market supply shocks with their published price effect. */
  readonly supplyShocks?: readonly SupplyShockView[];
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

export interface PestDeskView {
  readonly fieldPests: readonly {
    readonly fieldId: string;
    readonly cropId?: string;
    readonly profiles: readonly FieldPestView[];
  }[];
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
  readonly leaseCentsPerMonth?: number;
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
  /** Catalog price unit for the product, when one is published. */
  readonly unit?: string;
  /** Source id and label behind the base quote, when published. */
  readonly sourceId?: string;
  readonly sourceLabel?: string;
  readonly confidence?: string;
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
  readonly calibration?: readonly MachineCalibrationView[];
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
}

/** One flower crop's enterprise budget for a year. */
export interface FlowerCropBudgetView {
  readonly cropId: string;
  readonly yearIndex: number;
  readonly revenueCents: number;
  readonly labourCents: number;
  readonly coolerCents: number;
  readonly packingCents: number;
  readonly cullLossCents: number;
  readonly costCents: number;
  readonly marginCents: number;
  readonly cutCount: number;
  readonly bunchesOnHand: number;
  readonly cullBunches: number;
  readonly cullSharePct: number;
  readonly demandCapBunches: number;
  readonly settledBunches: number;
  readonly headroomBunches: number;
  /** Bounded ledger cost lines (labour, cooler, packing, cull loss). */
  readonly costStack: readonly FlowerCostLineView[];
}

/** Flower enterprise budget rows and totals. */
export interface FlowerEnterpriseView {
  readonly revenueCents: number;
  readonly labourCents: number;
  readonly coolerCents: number;
  readonly packingCents: number;
  readonly cullLossCents: number;
  readonly costCents: number;
  readonly marginCents: number;
  readonly cullSharePct: number;
  readonly demandCapBunches: number;
  readonly settledBunches: number;
  readonly headroomBunches: number;
  /** Tools that move the budget, as the engine names them. */
  readonly enablingTools?: readonly string[];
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

export interface WeatherDayView {
  readonly offset: number;
  readonly day: number;
  readonly tMinC: number;
  readonly tMaxC: number;
  readonly precipMm: number;
  readonly windMs: number;
  readonly relativeHumidityPct: number;
  readonly solarMj: number;
  /** Present on every future day: a seeded forecast, never a settled reading. */
  readonly estimate?: true;
  /** Where the row's numbers come from, so the UI can label them honestly. */
  readonly basis: 'settled' | 'engine-band' | 'seeded-outlook';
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
  readonly today: unknown;
  readonly days: readonly WeatherDayView[];
}

/** Calendar position of the current turn, derived from the engine clock. */
export interface CalendarView {
  readonly yearIndex: number;
  readonly day: number;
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
  readonly welfare?: {
    readonly score: number;
    readonly band: string;
    readonly premiumMultiplier: number;
    readonly eligible: boolean;
  };
  readonly breeding?: unknown;
  readonly calvingDue?: unknown;
  readonly withdrawal?: unknown;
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
    readonly daysToMolt: number | null;
    readonly moltRecoveryRemaining: number;
    readonly enablingTool: string;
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
  readonly healthPct?: number;
  readonly feedReserveKg?: number;
  readonly waterReserveL?: number;
  readonly productUnits?: number;
  readonly avgWeightKg?: number;
  readonly lactationDay?: number;
  readonly capacityHead?: number;
  readonly thi?: number;
  readonly heatDanger?: boolean;
  readonly coldDanger?: boolean;
  readonly beddingDry?: boolean;
  readonly welfare?: unknown;
  readonly nutrition?: unknown;
  readonly mineral?: MineralView;
  readonly ration?: RationView;
  readonly breeding?: unknown;
  readonly calvingDue?: unknown;
  readonly withdrawal?: unknown;
  readonly standstill?: unknown;
  readonly eggLay?: unknown;
  readonly flock?: unknown;
  readonly poultryBatches?: readonly PoultryBatchView[];
  readonly predationRiskBand?: string;
  readonly predationProtectionPct?: number;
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
  readonly withdrawalTicks: number;
  readonly qualifiedCrew: number;
  readonly enablingTool: string;
}

/** One engine notice as the journal feed reads it. */
export interface NoticeView {
  readonly id: string;
  readonly code: string;
  readonly message: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly phase: string;
  readonly enablingTool?: string;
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
  readonly fields: readonly SpatialFieldView[];
}

/**
 * The engine's settled record of the previous day, as the Night brief and
 * morning receipt read it. Values are copied from the observation, never
 * recomputed.
 */
export interface NightCloseView {
  readonly yearIndex: number;
  readonly day: number;
  readonly postingCount: number;
  readonly revenueCents: number;
  readonly expensesCents: number;
  readonly netCents: number;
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
}

/** One work order as the Work Orders desk reads it. */
export interface WorkOrderView {
  readonly id: string;
  readonly operation: string;
  readonly fieldId: string;
  readonly status: string;
  readonly progressPct: number;
  readonly priority: number;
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
  readonly startedTick?: number | null;
  /**
   * Queued-order fairness from the scheduler's own age function: ticks
   * waited, the starvation threshold, and whether this is the oldest order.
   */
  readonly fairness?: {
    readonly waitTicks: number;
    readonly starvationWaitTicks: number;
    readonly longestWaiting: boolean;
  };
  readonly zoneId?: string;
  /** Per-zone completion percent the engine records while a pass runs. */
  readonly zoneProgress?: Readonly<Record<string, number>>;
  /** Zones whose commit bits the engine recorded for this order. */
  readonly committedZones?: readonly string[];
  readonly doneAcres?: number;
  readonly operatorQualified?: boolean;
  readonly daylightLegal?: boolean;
  readonly machineServiceDue?: boolean;
  readonly stale?: boolean;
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
  readonly workers: readonly unknown[];
  readonly housings: readonly unknown[];
  readonly inventory: readonly unknown[];
  readonly crops: readonly unknown[];
  readonly products: readonly unknown[];
  readonly records: readonly EntityRecordView[];
  readonly marketPrices: readonly MarketPriceView[];
  readonly finance: FinanceView;
  /** Bounded domain projections for the Farm Office desks. */
  readonly desks?: DeskViews;
  readonly tools: readonly ToolView[];
  readonly roundBudget: {
    readonly used: number;
    readonly left: number;
    readonly max: number;
  };
  /** Identical-failure counts and phase locks, for the strike meter. */
  readonly guards?: GuardStateView;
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
  /** Zero-based index of the call that failed the batch. */
  readonly failedIndex?: number;
  /** Bounded primitive result fields so the receipt can itemize the outcome. */
  readonly details?: Readonly<Record<string, string | number | boolean>>;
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

export interface SessionDetail {
  readonly session: SessionView;
  readonly context?: TurnContext;
  readonly inbox?: readonly InboxEntryView[];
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
