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

export interface RunReportView {
  readonly item: RunListItem;
  readonly manifest?: RunManifestView;
  readonly score?: FarmScoreView;
  readonly provenance?: Record<string, string | number | boolean>;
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
}

export interface MarketPriceView {
  readonly productId: string;
  readonly priceCents: number;
  readonly changeCents?: number;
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

export interface InboxEntryView {
  readonly id: string;
  readonly tool: string;
  readonly code: string;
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
  readonly alerts: readonly unknown[];
  readonly deadlines: readonly unknown[];
  readonly fields: readonly unknown[];
  readonly herds: readonly unknown[];
  readonly workOrders: readonly unknown[];
  readonly machines: readonly unknown[];
  readonly workers: readonly unknown[];
  readonly housings: readonly unknown[];
  readonly inventory: readonly unknown[];
  readonly crops: readonly unknown[];
  readonly products: readonly unknown[];
  readonly records: readonly EntityRecordView[];
  readonly marketPrices: readonly MarketPriceView[];
  readonly finance: FinanceView;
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
