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
    | 'not-reported';
  readonly detail?: string;
}

export interface ValiditySummaryView {
  readonly rows: readonly ValidityGateRowView[];
  readonly releaseReady: boolean;
  readonly note?: string;
}

export interface RunReportView {
  readonly item: RunListItem;
  readonly manifest?: RunManifestView;
  readonly score?: FarmScoreView;
  readonly provenance?: Record<string, string | number | boolean>;
  readonly validity?: ValiditySummaryView;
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
  readonly marginCallRisk: boolean;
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
  readonly availableUnits?: number;
}

export interface ElevatorView {
  readonly slots: readonly ElevatorSlotView[];
  readonly capacityUnits: number;
  readonly bookedUnits: number;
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
}

export interface BuyerTermsView {
  readonly standingBand: string | null;
  readonly blacklisted: readonly string[];
  readonly priceMultiplier: number;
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
  /** Engine-shaped slices kept off the typed wire contract, still bounded. */
  readonly parkedOrders?: unknown;
  readonly credentials?: unknown;
  readonly auctions?: unknown;
  readonly culls?: unknown;
  readonly disposal?: unknown;
  readonly programHints?: unknown;
  readonly customHire?: unknown;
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
  readonly storageStructureId: string;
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
  readonly mycotoxinRiskIndex?: number;
  readonly sampleGradeSuspected?: boolean;
  readonly siloHeatingRisk?: boolean;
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
}

export interface ContractorServiceQuoteView {
  readonly firstWeek: number;
  readonly weeks: readonly ContractorWeekQuoteView[];
  readonly nextWeekWithCapacity?: number | null;
  readonly nextAvailableWeek?: number | null;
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
}

export interface ContractorDeskView {
  readonly bookings: readonly ContractorBookingView[];
  readonly quotes?: {
    readonly spraying?: ContractorServiceQuoteView;
    readonly combineHarvest?: ContractorServiceQuoteView;
    readonly till?: ContractorServiceQuoteView;
    readonly drill?: ContractorServiceQuoteView;
  };
  readonly contractorScore?: number;
  readonly contractorBand?: string;
  readonly bookingsRemainingCapacityPct?: number;
  readonly npcContractorCapacityPct: number;
}

/**
 * Bounded, redacted projections of the engine observation for Farm Office
 * desks. Typed slices are the wire contract; `unknown` slices are bounded
 * engine-shaped payloads the UI may render generically.
 */
export interface DeskViews {
  readonly sales?: SalesDeskView;
  readonly storage?: StorageDeskView;
  readonly finance?: unknown;
  readonly infrastructure?: unknown;
  readonly apiary?: unknown;
  readonly community?: {
    readonly reputation?: unknown;
    readonly regulatorStanding?: unknown;
    readonly coop?: unknown;
  };
  readonly contractor?: ContractorDeskView;
  readonly information?: unknown;
  readonly marketReport?: unknown;
  readonly ecology?: {
    readonly wildlife?: unknown;
    readonly diversified?: unknown;
  };
  readonly valueAdded?: unknown;
  readonly postharvest?: unknown;
  readonly ponds?: unknown;
  readonly lender?: unknown;
  readonly farmPlan?: unknown;
  readonly carryover?: unknown;
  readonly readiness?: unknown;
  readonly protectedLand?: unknown;
  readonly crop?: CropDeskView;
  readonly market?: MarketDeskView;
  readonly flowerEnterprise?: FlowerEnterpriseView;
  readonly pest?: PestDeskView;
  readonly equipment?: EquipmentDeskView;
}

export interface CropDeskView {
  readonly fieldHistory: readonly FieldHistoryView[];
}

export interface MarketDeskView {
  readonly events: readonly MarketEventView[];
  readonly recentCloses: readonly MarketCloseView[];
  readonly spikeMultiplier?: number;
  readonly futuresCurve: readonly FuturesCurveView[];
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
  readonly dryer?: DryerAssetView;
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
  readonly changeCents?: number;
}

/** Bounded machine detail for the equipment desk and care wizard. */
export interface MachineView {
  readonly machineId: string;
  readonly name: string;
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

/** Flower enterprise budget rows and totals. */
export interface FlowerEnterpriseView {
  readonly revenueCents: number;
  readonly costCents: number;
  readonly marginCents: number;
  readonly cullSharePct: number;
  readonly demandCapBunches: number;
  readonly settledBunches: number;
  readonly headroomBunches: number;
  readonly byCrop: readonly {
    readonly cropId: string;
    readonly yearIndex: number;
    readonly revenueCents: number;
    readonly costCents: number;
    readonly marginCents: number;
    readonly cutCount: number;
    readonly bunchesOnHand: number;
    readonly cullBunches: number;
    readonly settledBunches: number;
  }[];
}

/** One pest profile relevant to a field's standing crop. */
export interface FieldPestView {
  readonly profileId: string;
  readonly name: string;
  readonly kind: string;
  readonly actionThreshold: number;
  readonly maxYieldLossPct: number;
  readonly provisional: boolean;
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

export interface WeatherDayView {
  readonly offset: number;
  readonly day: number;
  readonly tMinC: number;
  readonly tMaxC: number;
  readonly precipMm: number;
  readonly windMs: number;
  readonly relativeHumidityPct: number;
  readonly solarMj: number;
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
}

export interface TurnContext {
  readonly turnId: string;
  readonly session: SessionView;
  readonly observation: unknown;
  readonly weather: WeatherView;
  readonly calendar?: CalendarView;
  readonly alerts: readonly unknown[];
  readonly deadlines: readonly unknown[];
  readonly fields: readonly unknown[];
  readonly herds: readonly unknown[];
  readonly workOrders: readonly unknown[];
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
}

export interface ToolEnvelopeSummary {
  readonly ok: boolean;
  readonly name?: string;
  readonly code?: string;
  readonly message?: string;
  readonly ignoredArgs?: readonly string[];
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
