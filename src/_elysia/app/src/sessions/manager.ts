import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { match } from 'ts-pattern';
import type { UnknownRecord } from 'type-fest';
import {
  absoluteRunDay,
  acquireRunLock,
  canonicalHash,
  canonicalModelSettingsJson,
  createManagedRun,
  createRun,
  createSession,
  type DayOutcome,
  ENGINE_VERSION,
  type FarmBenchSettings,
  type FarmOutcome,
  type FarmRun,
  type FarmState,
  failManagedRun,
  findTool,
  finishManagedRun,
  isBankrupt,
  isStance,
  type LoadedCatalogBundle,
  type OpenedRun,
  openRunStore,
  PHASE_WINDOWS,
  type ResultProvenance,
  type RunStoreReader,
  runProviderDay,
  type Stance,
  type ToolSession,
  terminalNavCents,
  writeRunArchiveManifest,
  writeRunManifest,
} from '../benchmark.ts';
import { ApiError } from '../errors.ts';
import {
  encodeRunRef,
  listRunIdentities,
  type RunRefIdentity,
  readJsonFile,
  resolveRunDirectory,
} from '../paths.ts';
import type {
  AutonomyMode,
  BatchCall,
  ConsoleCallView,
  CreateSessionRequest,
  InboxEntityRefView,
  InboxEntryView,
  ObservabilityLevel,
  PreviewResult,
  SessionConsoleView,
  SessionEvent,
  SessionPersistenceView,
  SessionView,
  ToolEnvelopeSummary,
  ToolView,
  TurnContext,
  TurnResultView,
  TurnSubmission,
  TurnView,
} from '../protocol.ts';
import { HumanProvider, type TurnSeam } from './human-provider.ts';
import { guardStateView } from './observation.ts';
import { previewDetails, toolPreviewPayload } from './preview-details.ts';
import { collectEntityRecords } from './records.ts';
import { TurnQueue } from './turn-queue.ts';

const SESSION_META_FILE = 'session-meta.json';
const SESSION_MODES: ReadonlySet<unknown> = new Set([
  'manual',
  'advisor',
  'copilot',
]);
const MAX_EVENTS = 500;
const MAX_HISTORY = 200;
const DEFAULT_DAYS = 365;
const DEFAULT_SEASON_ID = 'human-play';
const TERMINAL_SESSION_STATUSES: ReadonlySet<SessionView['status']> = new Set([
  'completed',
  'failed',
  'stopped',
]);

type GridSnapshots = NonNullable<
  Parameters<typeof createSession>[3]
>['gridSnapshots'];

type HumanSessionMeta = {
  readonly schemaVersion: 1;
  readonly participant: string;
  readonly mode: AutonomyMode;
  readonly practice: boolean;
  readonly days: number;
  readonly seedVisible: boolean;
  readonly createdAt: string;
  readonly seasonId: string;
  readonly maxRoundsPerPhase?: number;
  readonly observability?: ObservabilityLevel;
  readonly stance?: Stance;
};

interface BranchSource {
  readonly state: FarmState;
  readonly grid: GridSnapshots;
  readonly seed: string;
  readonly catalogHash: string;
  readonly elapsedDays: number;
}

interface RestoredView {
  readonly seed?: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly phase: SessionView['phase'];
  readonly cashCents: number;
  readonly debtCents: number;
  readonly navCents: number;
}

interface EventEntry {
  readonly id: number;
  readonly event: SessionEvent;
}

type EventListener = (entry: EventEntry) => void;

interface PendingTurnOutcome {
  readonly turnId: string;
  readonly transcriptLength: number;
  readonly promise: Promise<TurnResultView>;
  readonly resolve: (result: TurnResultView) => void;
}

export interface SessionContext {
  readonly settings: FarmBenchSettings;
  readonly dataDir: string;
  readonly catalog: LoadedCatalogBundle;
}

export interface SessionManagerOptions {
  readonly context: SessionContext;
  readonly maxSessions: number;
}

function normalizeParticipant(raw: string): string {
  const slug = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return slug.length === 0 ? 'local' : slug;
}

function humanRunId(now = new Date()): string {
  const date = now.toISOString().slice(0, 10).replace(/-/g, '');
  return `human-${date}-${randomUUID().slice(0, 8)}`;
}

function dayOutcomeToFarmOutcome(outcome: DayOutcome): FarmOutcome {
  return match(outcome)
    .with('completed', () => 'completed' as const)
    .with('provider_failure', () => 'provider_failure' as const)
    .with('bankrupt', () => 'bankrupt' as const)
    .with('round_budget', () => 'interrupted' as const)
    .with('agent_failure', 'context_overflow', () => 'agent_failure' as const)
    .with('interrupted', () => 'interrupted' as const)
    .exhaustive();
}

/**
 * Terminal session status for a farm outcome. Only a finished season - at the
 * horizon or by bankruptcy - is `completed`; a failed or interrupted run must
 * stay distinguishable so the client never shows the season recap for it.
 */
export function sessionStatusForOutcome(
  outcome: FarmOutcome,
): SessionView['status'] {
  return match(outcome)
    .with('completed', 'bankrupt', () => 'completed' as const)
    .with('interrupted', () => 'stopped' as const)
    .with('provider_failure', 'agent_failure', () => 'failed' as const)
    .exhaustive();
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * One inbox entry for a turn result. Every result is kept - read-only and
 * write alike - so the outcome stays inspectable after the toast is gone;
 * write results are prefixed with their outcome in plain language. The
 * envelope's state hash and NAV are copied so the receipt can reconcile to the
 * journal row, and ids that name a live farm entity become typed refs.
 */
export function inboxEntryForResult(input: {
  readonly name: string;
  readonly code: string;
  readonly ok: boolean;
  readonly data: unknown;
  readonly informational: boolean;
  /** Live entity index; when absent no entity refs are claimed. */
  readonly records?: readonly InboxRecordIndex[];
}): InboxEntryView {
  const text = describeData(input.data);
  const envelope = asRecord(input.data);
  const payload = asRecord(envelope['data'] ?? input.data);
  const details = primitiveDetails(payload);
  const raw = JSON.stringify(input.data).slice(0, 8_000);
  const stateHash = envelope['stateHash'];
  const navCents = envelope['navCents'];
  const entityRefs = entityRefsFor(raw, input.records);
  return {
    id: randomUUID(),
    tool: input.name,
    code: input.code,
    ok: input.ok,
    text: input.informational
      ? text
      : `${input.ok ? 'Done' : 'Refused'}: ${text}`,
    at: new Date().toISOString(),
    ...(details === undefined ? {} : { details }),
    raw,
    ...(typeof stateHash === 'string' ? { stateHash } : {}),
    ...(typeof navCents === 'number' ? { navCents } : {}),
    ...(entityRefs === undefined ? {} : { entityRefs }),
  };
}

/** Minimal record shape the inbox needs to type an id. */
export interface InboxRecordIndex {
  readonly kind: string;
  readonly id: string;
}

const MAX_ENTITY_REFS = 6;

/**
 * Farm entities named in a result payload. A ref is kept only when the id
 * literally appears in the bounded payload text and matches a record in the
 * live index, so a ref is evidence, never a guess from a field name.
 */
function entityRefsFor(
  text: string,
  records: readonly InboxRecordIndex[] | undefined,
): InboxEntityRefView[] | undefined {
  if (records === undefined || text.length === 0) return undefined;
  const refs: InboxEntityRefView[] = [];
  const seenIds = new Set<string>();
  for (const record of records) {
    if (refs.length >= MAX_ENTITY_REFS) break;
    if (seenIds.has(record.id) || !text.includes(record.id)) continue;
    seenIds.add(record.id);
    refs.push({ kind: record.kind, id: record.id });
  }
  return refs.length === 0 ? undefined : refs;
}

function asRecord(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null
    ? (value as UnknownRecord)
    : {};
}

const ADVISORY_NAME =
  /(advice|advisor|advis|guide|recommend|consult|extension|forecast|market|opportunit|explain|negotiat)/i;
const ADVISORY_KEYS = [
  'advice',
  'recommendation',
  'guidance',
  'advisor',
] as const;

function advisoryText(data: unknown): string | undefined {
  if (typeof data === 'string' && data.length > 0) {
    return data.slice(0, 4_000);
  }
  const record = asRecord(data);
  for (const key of [
    ...ADVISORY_KEYS,
    'summary',
    'message',
    'text',
    'answer',
    'note',
  ]) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) {
      return value.slice(0, 4_000);
    }
  }
  return undefined;
}

const INFORMATIONAL_NAME =
  /^(get_|list_|inspect_|view_|read_|check_|status_?)/i;

function isInformationalResult(
  tool: ToolView | undefined,
  name: string,
): boolean {
  return (
    tool?.readOnly === true ||
    ADVISORY_NAME.test(name) ||
    INFORMATIONAL_NAME.test(name)
  );
}

function describePrimitive(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return `[${value.length} items]`;
  if (typeof value === 'object') return '{…}';
  const text = String(value);
  return text.length > 120 ? `${text.slice(0, 120)}…` : text;
}

function describeData(data: unknown): string {
  const direct = advisoryText(data);
  if (direct !== undefined) return direct;
  if (Array.isArray(data)) {
    return `${data.length} items:\n${data
      .slice(0, 10)
      .map((entry, index) => `${index + 1}. ${describePrimitive(entry)}`)
      .join('\n')}`.slice(0, 4_000);
  }
  if (typeof data === 'object' && data !== null) {
    return Object.entries(data)
      .slice(0, 30)
      .map(([key, value]) => `${key}: ${describePrimitive(value)}`)
      .join('\n')
      .slice(0, 4_000);
  }
  return String(data).slice(0, 4_000);
}

/**
 * Bounded flat projection of a result payload. Top-level scalars keep their
 * existing key/value; nested rows are flattened to dotted keys
 * (forecast.0.mm) so a page of archive entries or weather rows reaches the
 * receipt instead of being dropped. Nested secret-named keys are skipped.
 * The cap is wide enough that a real receipt is not truncated, and when a
 * payload is larger still, settlement-shaped keys win the remaining slots.
 */
function primitiveDetails(
  value: unknown,
): Record<string, string | number | boolean> | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const MAX_KEYS = 48;
  const MAX_DEPTH = 3;
  const MAX_ITEMS = 6;
  const MAX_CANDIDATES = MAX_KEYS * 8;
  type Candidate = {
    readonly key: string;
    readonly entry: string | number | boolean;
    readonly topLevel: boolean;
  };
  const candidates: Candidate[] = [];
  const add = (key: string, entry: unknown, guard: boolean, top: boolean) => {
    if (candidates.length >= MAX_CANDIDATES) return;
    if (guard && CONSOLE_SECRET_KEY.test(key)) return;
    if (typeof entry === 'string') {
      candidates.push({
        key,
        entry: entry.length > 200 ? `${entry.slice(0, 200)}…` : entry,
        topLevel: top,
      });
    } else if (typeof entry === 'number' || typeof entry === 'boolean') {
      candidates.push({ key, entry, topLevel: top });
    }
  };
  const walk = (prefix: string, entry: unknown, depth: number): void => {
    if (candidates.length >= MAX_CANDIDATES) return;
    if (Array.isArray(entry)) {
      if (entry.length === 0) return;
      if (depth >= MAX_DEPTH) {
        add(prefix, `[${entry.length} items]`, true, false);
        return;
      }
      for (const [index, item] of entry.slice(0, MAX_ITEMS).entries()) {
        walk(`${prefix}.${index}`, item, depth + 1);
      }
      if (entry.length > MAX_ITEMS) {
        add(`${prefix}.more`, `${entry.length - MAX_ITEMS} more`, true, false);
      }
      return;
    }
    if (typeof entry === 'object' && entry !== null) {
      if (depth >= MAX_DEPTH) {
        add(prefix, '{…}', true, false);
        return;
      }
      for (const [key, nested] of Object.entries(entry)) {
        walk(`${prefix}.${key}`, nested, depth + 1);
      }
      return;
    }
    add(prefix, entry, true, depth === 0);
  };
  const entries = Object.entries(value);
  // Scalars first: a long nested page must not push a top-level total out.
  for (const [key, entry] of entries) {
    if (typeof entry !== 'object' || entry === null) {
      add(key, entry, false, true);
    }
  }
  for (const [key, entry] of entries) {
    if (typeof entry === 'object' && entry !== null) {
      walk(key, entry, 0);
    }
  }
  const leaf = (key: string): string =>
    key
      .split('.')
      .filter((part) => part !== '')
      .at(-1) ?? key;
  const ranked = [
    ...candidates.filter((candidate) => candidate.topLevel),
    ...candidates.filter(
      (candidate) =>
        !candidate.topLevel &&
        RECEIPT_DETAIL_PRIORITY.test(leaf(candidate.key)),
    ),
    ...candidates.filter(
      (candidate) =>
        !candidate.topLevel &&
        !RECEIPT_DETAIL_PRIORITY.test(leaf(candidate.key)),
    ),
  ];
  const details: Record<string, string | number | boolean> = {};
  for (const candidate of ranked) {
    if (Object.keys(details).length >= MAX_KEYS) break;
    if (candidate.key in details) continue;
    details[candidate.key] = candidate.entry;
  }
  return Object.keys(details).length === 0 ? undefined : details;
}

/** Detail keys a receipt must keep when a result overflows the cap. */
const RECEIPT_DETAIL_PRIORITY =
  /cents|price|quantity|qty|pct|percent|shrink|discount|basis|fee|premium|net|proceed|payable|payout|revenue|indemnity|commission|checkoff|storage|handling|freight|drying|moisture|dock|levy|charge|tax|gross|amount|total|deduct|penalt|adjust|payback|kwh|kilowatt|multiplier|gallon|litre|liter|kg|lb|pound|ton|tonne|acre|head|hours?|days?|score|factor|band|delta|gain|loss|yield|rate|protein|fat|credit|deposit|refund|balance|cost|value|weight|grade|withheld|released|escrow|dressing|carcass|liveweight|productyield|damage|advisor|adviser|gate|blockedoutlet|residual|late.?application|seedbank|resistance|defect|condition|field.?access|compaction|implement|kept|restored|breach|acknowledg|quality.?band|milk|egg|^mm$|precip|wind|temp|rain|forecast|regime|requested|sugar|tare|fuel|labour|labor|wear|repair|soil|water/i;

/** Bounded calls kept for the Session Console. */
const MAX_CONSOLE_CALLS = 20;
const MAX_CONSOLE_DETAILS = 12;
const MAX_CONSOLE_STRING = 160;
const CONSOLE_SECRET_KEY =
  /(seed|secret|token|password|credential|authorization|api[_-]?key|private|signature)/i;

type MutableConsoleCall = {
  -readonly [K in keyof ConsoleCallView]: ConsoleCallView[K];
};

/**
 * Bounded, redacted primitive view of a call argument or result. Seeds,
 * secrets and keys are never projected; nested objects are not flattened, so
 * a secret buried in a nested block cannot reach the console either.
 */
function consoleDetails(
  value: unknown,
): Record<string, string | number | boolean> | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const out: Record<string, string | number | boolean> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (CONSOLE_SECRET_KEY.test(key)) continue;
    if (Object.keys(out).length >= MAX_CONSOLE_DETAILS) {
      out['truncated'] = true;
      break;
    }
    if (typeof entry === 'string') {
      out[key] =
        entry.length > MAX_CONSOLE_STRING
          ? `${entry.slice(0, MAX_CONSOLE_STRING)}…`
          : entry;
    } else if (typeof entry === 'number' && Number.isFinite(entry)) {
      out[key] = entry;
    } else if (typeof entry === 'boolean') {
      out[key] = entry;
    }
  }
  return Object.keys(out).length === 0 ? undefined : out;
}

async function writeSessionMeta(
  directory: string,
  meta: HumanSessionMeta,
): Promise<void> {
  await writeFile(
    join(directory, SESSION_META_FILE),
    JSON.stringify(meta, null, 2),
    'utf8',
  );
}

function isInboxEntryView(value: unknown): value is InboxEntryView {
  if (typeof value !== 'object' || value === null) return false;
  const record = asRecord(value);
  return (
    typeof record['id'] === 'string' &&
    typeof record['tool'] === 'string' &&
    typeof record['code'] === 'string' &&
    typeof record['text'] === 'string' &&
    typeof record['at'] === 'string'
  );
}

async function readInboxFile(directory: string): Promise<InboxEntryView[]> {
  try {
    const raw = await readJsonFile(join(directory, 'inbox.json'));
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((entry): InboxEntryView[] =>
      isInboxEntryView(entry) ? [entry] : [],
    );
  } catch {
    return [];
  }
}

async function readSessionMeta(
  directory: string,
): Promise<HumanSessionMeta | undefined> {
  try {
    const raw = await readJsonFile(join(directory, SESSION_META_FILE));
    if (typeof raw !== 'object' || raw === null) return undefined;
    const record = asRecord(raw);
    if (
      record['schemaVersion'] !== 1 ||
      typeof record['participant'] !== 'string' ||
      !SESSION_MODES.has(record['mode']) ||
      typeof record['practice'] !== 'boolean' ||
      typeof record['days'] !== 'number' ||
      typeof record['seedVisible'] !== 'boolean' ||
      typeof record['createdAt'] !== 'string' ||
      typeof record['seasonId'] !== 'string'
    ) {
      return undefined;
    }
    return raw as HumanSessionMeta;
  } catch {
    return undefined;
  }
}

function callErrors(
  tools: readonly ToolView[],
  calls: readonly BatchCall[],
): { index: number; name: string; message: string }[] {
  const errors: { index: number; name: string; message: string }[] = [];
  if (calls.length > 12) {
    errors.push({ index: -1, name: '*', message: 'At most 12 calls per turn' });
  }
  const byName = new Map(tools.map((tool) => [tool.name, tool]));
  for (const [index, call] of calls.entries()) {
    const tool = byName.get(call.name);
    if (tool === undefined) {
      errors.push({ index, name: call.name, message: 'Unknown tool' });
      continue;
    }
    if (!tool.available) {
      errors.push({
        index,
        name: call.name,
        message: 'Tool is not available in this phase',
      });
      continue;
    }
    const schema = tool.inputSchema;
    const required = Array.isArray(schema['required'])
      ? schema['required'].filter(
          (key): key is string => typeof key === 'string',
        )
      : [];
    for (const key of required) {
      if (!(key in call.args)) {
        errors.push({
          index,
          name: call.name,
          message: `Missing required argument ${key}`,
        });
      }
    }
    const properties =
      typeof schema['properties'] === 'object' && schema['properties'] !== null
        ? (schema['properties'] as Record<string, unknown>)
        : undefined;
    if (schema['additionalProperties'] === false && properties !== undefined) {
      for (const key of Object.keys(call.args)) {
        if (!(key in properties)) {
          errors.push({
            index,
            name: call.name,
            message: `Unknown argument ${key}`,
          });
        }
      }
    }
    if (
      (call.name === 'end_phase' || call.name === 'end_day') &&
      index !== calls.length - 1
    ) {
      errors.push({
        index,
        name: call.name,
        message: 'Phase advancement must be the last call',
      });
    }
  }
  return errors;
}

// @lat: [[operator-dashboard#Operator dashboard#Human sessions and autonomy#Session manager]]
export class HumanSession {
  readonly sessionId: string;
  readonly identity: RunRefIdentity;
  readonly runRef: string;
  readonly seasonId: string;
  readonly createdAt: string;
  participant: string;
  mode: AutonomyMode;
  practice: boolean;
  seedVisible: boolean;
  days: number;
  status: SessionView['status'] = 'starting';
  updatedAt: string;
  resumable = false;

  private readonly context: SessionContext;
  private readonly queue = new TurnQueue();
  private readonly provider: HumanProvider;
  private readonly maxRoundsPerPhase: number | undefined;
  private readonly observability: ObservabilityLevel | undefined;
  private readonly stance: Stance | undefined;
  private readonly eventLog: EventEntry[] = [];
  private readonly listeners = new Set<EventListener>();
  private readonly turnHistory: TurnView[] = [];
  private nextEventId = 1;
  private toolSession: ToolSession | undefined;
  private opened: OpenedRun | undefined;
  private openingState: FarmState | undefined;
  /** First absolute day outside the season; the horizon in day-number terms. */
  private horizonEndAbsoluteDay: number | undefined;
  private abortController = new AbortController();
  private drivePromise: Promise<void> | undefined;
  private latestContext: TurnContext | undefined;
  private restored: RestoredView | undefined;
  /** Undefined until the drive resolves it; finalize treats it as a failure. */
  private farmOutcome: FarmOutcome | undefined;
  private seed: string | undefined;
  private pendingTurnOutcome: PendingTurnOutcome | undefined;
  private readonly inbox: InboxEntryView[] = [];
  /** Bounded call/result log for the Session Console, newest last. */
  private readonly callLog: ConsoleCallView[] = [];
  private consoleDropped = 0;
  private consoleNextIndex = 0;
  private pendingCallEntries: ConsoleCallView[] = [];

  constructor(input: {
    context: SessionContext;
    identity: RunRefIdentity;
    participant: string;
    mode: AutonomyMode;
    practice: boolean;
    seedVisible: boolean;
    days: number;
    seasonId: string;
    createdAt: string;
    maxRoundsPerPhase?: number;
    observability?: ObservabilityLevel;
    stance?: Stance;
    restored?: RestoredView;
    inbox?: readonly InboxEntryView[];
  }) {
    this.context = input.context;
    this.identity = input.identity;
    this.runRef = encodeRunRef(input.identity);
    this.sessionId = randomUUID();
    this.seasonId = input.seasonId;
    this.participant = input.participant;
    this.mode = input.mode;
    this.practice = input.practice;
    this.seedVisible = input.seedVisible;
    this.days = input.days;
    this.createdAt = input.createdAt;
    this.updatedAt = input.createdAt;
    this.maxRoundsPerPhase = input.maxRoundsPerPhase;
    this.observability = input.observability;
    this.stance = input.stance;
    this.restored = input.restored;
    if (input.inbox !== undefined) this.inbox.push(...input.inbox);
    if (input.restored !== undefined) {
      this.status = 'paused';
      this.resumable = true;
    }
    this.provider = new HumanProvider({
      queue: this.queue,
      sessionView: () => this.view(),
      ...(this.maxRoundsPerPhase === undefined
        ? {}
        : { maxRoundsPerPhase: this.maxRoundsPerPhase }),
      onTurnRequested: (context) => this.handleTurnRequested(context),
    });
  }

  attach(input: {
    run: FarmRun;
    opened: OpenedRun;
    openingState: FarmState;
    grid?: GridSnapshots;
  }): void {
    this.opened = input.opened;
    this.openingState = input.openingState;
    this.seed = input.run.seed;
    // The horizon is absolute, but the attempt length (`this.days`) is only the
    // span left from the opening state. A branch opens mid-season, so the view
    // must report the absolute end, not the span, or the day clock reads zero
    // days left on day 201.
    const horizonEndAbsoluteDay =
      absoluteRunDay(
        input.openingState.clock.yearIndex,
        input.openingState.clock.day,
      ) + this.days;
    this.horizonEndAbsoluteDay = horizonEndAbsoluteDay;
    this.toolSession = createSession(
      input.run,
      undefined,
      { runId: this.identity.runId, store: input.opened.store },
      {
        horizonEndAbsoluteDay,
        ...(this.observability === undefined || this.observability === 'missing'
          ? {}
          : { observability: this.observability }),
        ...(input.grid === undefined ? {} : { gridSnapshots: input.grid }),
      },
    );
  }

  start(): void {
    if (this.drivePromise !== undefined) return;
    this.drivePromise = this.drive().finally(() => {
      this.drivePromise = undefined;
    });
  }

  async stop(): Promise<void> {
    this.abortController.abort();
    this.queue.cancel('Session stopped');
    if (this.drivePromise === undefined) {
      // A finished season keeps its outcome: DELETE on a completed or failed
      // session is a no-op, not a relabel to stopped.
      if (TERMINAL_SESSION_STATUSES.has(this.status)) {
        return;
      }
      this.status = 'stopped';
      this.resumable = false;
      this.touch();
      this.emit({ kind: 'stream_closed', sessionId: this.sessionId });
      return;
    }
    await this.drivePromise.catch(() => undefined);
  }

  view(): SessionView {
    const state = this.toolSession?.run.state;
    const clock = state?.clock ?? this.restored;
    const phase = (clock?.phase ?? 'morning') as SessionView['phase'];
    const max =
      this.maxRoundsPerPhase ??
      PHASE_WINDOWS[phase as keyof typeof PHASE_WINDOWS]?.maxRounds ??
      5;
    const used = this.toolSession?.roundsUsed ?? 0;
    const visibleSeed = this.seedVisible
      ? (this.seed ?? this.restored?.seed)
      : undefined;
    const runConfig = state?.runConfig;
    const ruleset = runConfig?.rulesetId;
    const difficulty = runConfig?.difficulty;
    const observability = runConfig?.observability;
    return {
      sessionId: this.sessionId,
      runRef: this.runRef,
      mode: this.mode,
      status: this.status,
      participant: this.participant,
      seedVisible: this.seedVisible,
      ...(visibleSeed === undefined ? {} : { seed: visibleSeed }),
      day: clock?.day ?? 0,
      yearIndex: clock?.yearIndex ?? 0,
      horizonDays:
        this.toolSession?.horizonEndAbsoluteDay ??
        this.horizonEndAbsoluteDay ??
        this.days,
      phase,
      roundsLeft: Math.max(0, max - used),
      cashCents: state?.finance.cashCents ?? this.restored?.cashCents ?? 0,
      debtCents: state?.finance.debtCents ?? this.restored?.debtCents ?? 0,
      ...(state === undefined
        ? this.restored === undefined
          ? {}
          : { navCents: this.restored.navCents }
        : {
            navCents:
              this.latestContext?.finance.navCents ??
              terminalNavCents(state, 'completed'),
          }),
      autonomyLabel: this.autonomyLabel(),
      practice: this.practice,
      resumable: this.resumable,
      ...(ruleset === undefined ? {} : { rulesetId: ruleset }),
      ...(difficulty === undefined ? {} : { difficulty }),
      ...(observability === undefined ? {} : { observability }),
      ...(this.toolSession === undefined
        ? {}
        : { catalogHash: this.toolSession.run.catalogHash }),
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  /**
   * Bounded observability slice for the Session Console: recent call
   * arguments/results, honest save state and strike/lock status. Seeds and
   * provider secrets are never projected; call detail is redacted and capped.
   */
  consoleView(): SessionConsoleView {
    const opened = this.opened;
    const liveState = this.toolSession?.run.state;
    const liveStateHash =
      liveState === undefined ? undefined : canonicalHash(liveState);
    const snapshots =
      opened === undefined
        ? []
        : opened.store.listSnapshots(this.identity.runId);
    const last = snapshots.at(-1);
    const persistence: SessionPersistenceView = {
      state:
        opened === undefined
          ? 'not published'
          : last === undefined
            ? 'in-memory'
            : 'persisted',
      saved: last !== undefined,
      unsaved:
        liveStateHash !== undefined &&
        last !== undefined &&
        liveStateHash !== last.stateHash,
      snapshotCount: snapshots.length,
      ...(last === undefined ? {} : { lastSavedStateHash: last.stateHash }),
      ...(liveStateHash === undefined ? {} : { liveStateHash }),
    };
    const toolSession = this.toolSession;
    const guards =
      toolSession === undefined ? undefined : guardStateView(toolSession);
    return {
      calls: [...this.callLog],
      callsDropped: this.consoleDropped,
      persistence,
      ...(guards === undefined ? {} : { guards }),
    };
  }

  branchSource(): BranchSource | undefined {
    const opened = this.opened;
    if (opened === undefined) return undefined;
    const runId = this.identity.runId;
    const meta = opened.store.readRun(runId);
    const latestState = opened.store.readLatestSnapshot(runId);
    const latest = opened.store.listSnapshots(runId).at(-1);
    const opening = opened.store.readOpeningState(runId);
    if (
      meta === null ||
      latestState === null ||
      latest === undefined ||
      opening === null
    ) {
      return undefined;
    }
    const elapsedDays = Math.max(
      0,
      absoluteRunDay(latest.clock.yearIndex, latest.clock.day) -
        absoluteRunDay(opening.clock.yearIndex, opening.clock.day),
    );
    return {
      state: latestState,
      grid: opened.store.readLatestGridSnapshots(runId),
      seed: meta.meta.seed,
      catalogHash: meta.meta.catalogHash,
      elapsedDays,
    };
  }

  latestTurnContext(): TurnContext | undefined {
    return this.latestContext;
  }

  currentInbox(): readonly InboxEntryView[] {
    return [...this.inbox];
  }

  history(offset = 0, limit = 100): TurnView[] {
    return this.turnHistory.slice(offset, offset + limit);
  }

  subscribe(listener: EventListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  eventsAfter(lastEventId: number | undefined): EventEntry[] {
    if (lastEventId === undefined) return [...this.eventLog];
    return this.eventLog.filter((entry) => entry.id > lastEventId);
  }

  async submitTurn(submission: TurnSubmission): Promise<{
    turn: TurnView;
    result: TurnResultView;
  }> {
    const pending = this.queue.pending();
    if (pending === undefined || pending.turnId !== submission.turnId) {
      throw new ApiError('TURN_CONFLICT', 'Turn is not pending');
    }
    const context = this.latestContext;
    if (context === undefined) {
      throw new ApiError('TURN_CONFLICT', 'Turn context is unavailable');
    }
    if (submission.calls.length === 0) {
      throw new ApiError('TURN_INVALID', 'Submit at least one call');
    }
    const errors = callErrors(context.tools, submission.calls);
    if (errors.length > 0) {
      throw new ApiError('TURN_INVALID', 'Invalid tool calls', { errors });
    }
    // Console entries are written before dispatch so a pending turn is
    // visible; results are attached when the outcome resolves. Args are
    // redacted and bounded, and never include the run seed or provider keys.
    const entries: ConsoleCallView[] = [];
    const at = new Date().toISOString();
    for (const call of submission.calls) {
      if (this.callLog.length >= MAX_CONSOLE_CALLS) {
        this.callLog.shift();
        this.consoleDropped += 1;
      }
      const args = consoleDetails(call.args);
      const entry: ConsoleCallView = {
        index: this.consoleNextIndex++,
        tool: call.name,
        ok: false,
        at,
        state: 'pending',
        ...(args === undefined ? {} : { args }),
      };
      this.callLog.push(entry);
      entries.push(entry);
    }
    this.pendingCallEntries = entries;
    this.queue.submit(pending.turnId, {
      calls: submission.calls,
      ...(submission.text === undefined ? {} : { text: submission.text }),
    });
    const turn = this.turnView(context);
    this.status = 'dispatching';
    this.touch();
    this.emitStateChanged();
    let resolveOutcome!: (result: TurnResultView) => void;
    const promise = new Promise<TurnResultView>((resolve) => {
      resolveOutcome = resolve;
    });
    this.pendingTurnOutcome = {
      turnId: pending.turnId,
      transcriptLength: this.toolSession?.transcript.length ?? 0,
      promise,
      resolve: resolveOutcome,
    };
    return { turn, result: await promise };
  }

  async advance(to: 'phase' | 'day' | 'reflection'): Promise<{
    turn: TurnView;
    result: TurnResultView;
  }> {
    const pending = this.queue.pending();
    if (pending === undefined) {
      throw new ApiError('TURN_CONFLICT', 'No turn is pending');
    }
    const call: BatchCall =
      to === 'day'
        ? { name: 'advance_one_day', args: {} }
        : to === 'reflection'
          ? { name: 'end_phase', args: { reflect: true } }
          : { name: 'end_phase', args: {} };
    return await this.submitTurn({ turnId: pending.turnId, calls: [call] });
  }

  preview(calls: readonly BatchCall[]): PreviewResult[] {
    const state = this.toolSession?.run.state;
    if (state === undefined) {
      throw new ApiError('CONFLICT', 'Session is not running');
    }
    if (calls.length > 12) {
      throw new ApiError('BAD_REQUEST', 'At most 12 calls can be previewed');
    }
    // Same canonical formula the dispatcher stamps on its envelopes, so the
    // preview digest can be compared with the live state hash.
    const stateHashBefore = canonicalHash(state);
    return calls.map((call): PreviewResult => {
      const tool = findTool(call.name);
      if (tool === undefined) {
        return {
          name: call.name,
          ok: false,
          code: 'UNKNOWN_TOOL',
          stateChanged: false,
          changedSections: [],
          message: 'Unknown tool',
        };
      }
      if (tool.acceptsDryRun !== true) {
        return {
          name: call.name,
          ok: false,
          code: 'DRY_RUN_UNSUPPORTED',
          stateChanged: false,
          changedSections: [],
          message: 'This tool does not support dry-run preview',
        };
      }
      try {
        const result = tool.invoke(state, { ...call.args, dry_run: true });
        const data =
          typeof result.data === 'object' && result.data !== null
            ? (result.data as Record<string, unknown>)
            : {};
        const changed = Array.isArray(data['previewChanges'])
          ? data['previewChanges'].filter(
              (entry): entry is string => typeof entry === 'string',
            )
          : [];
        const inner =
          typeof data['data'] === 'object' && data['data'] !== null
            ? data['data']
            : data;
        const details = previewDetails(inner);
        const message = asRecord(inner)['message'];
        const previewDigest = data['previewDigest'];
        return {
          name: call.name,
          ok: result.code === 'OK',
          code: result.code,
          stateChanged: data['stateChanged'] === true,
          changedSections: changed,
          ...(typeof message === 'string' && message.length > 0
            ? { message }
            : {}),
          ...(details === undefined ? {} : { details }),
          ...(typeof previewDigest === 'string' ? { previewDigest } : {}),
          stateHashBefore,
        };
      } catch (error) {
        return {
          name: call.name,
          ok: false,
          code: 'ERROR',
          stateChanged: false,
          changedSections: [],
          message: errorMessage(error),
        };
      }
    });
  }

  private async drive(): Promise<void> {
    const toolSession = this.toolSession;
    if (toolSession === undefined) return;
    this.status = 'awaiting_turn';
    this.touch();
    this.emit({ kind: 'session_started', sessionId: this.sessionId });
    this.emitStateChanged();
    try {
      const horizon =
        toolSession.horizonEndAbsoluteDay ??
        absoluteRunDay(
          toolSession.run.state.clock.yearIndex,
          toolSession.run.state.clock.day,
        ) + this.days;
      for (;;) {
        if (
          absoluteRunDay(
            toolSession.run.state.clock.yearIndex,
            toolSession.run.state.clock.day,
          ) >= horizon
        ) {
          // The horizon closes the season, but a bankrupt farm is still a
          // bankruptcy: keep the terminal outcome the score will persist.
          this.farmOutcome = isBankrupt(toolSession.run.state)
            ? 'bankrupt'
            : 'completed';
          break;
        }
        const before = absoluteRunDay(
          toolSession.run.state.clock.yearIndex,
          toolSession.run.state.clock.day,
        );
        const result = await runProviderDay(
          toolSession,
          this.provider,
          this.dayOptions(),
        );
        if (result.outcome !== 'completed') {
          this.farmOutcome = dayOutcomeToFarmOutcome(result.outcome);
          break;
        }
        const after = absoluteRunDay(
          toolSession.run.state.clock.yearIndex,
          toolSession.run.state.clock.day,
        );
        this.emit({
          kind: 'day_advanced',
          sessionId: this.sessionId,
          day: toolSession.run.state.clock.day,
        });
        if (after <= before) {
          // A provider day that reports success without moving the clock is
          // not a finished season; never let the default outcome stand.
          this.farmOutcome = 'interrupted';
          break;
        }
      }
      await this.finalize();
    } catch (error) {
      if (this.abortController.signal.aborted) {
        this.farmOutcome = 'interrupted';
        await this.finalize().catch(() => undefined);
        return;
      }
      this.emit({
        kind: 'session_failed',
        sessionId: this.sessionId,
        message: errorMessage(error),
      });
      this.status = 'failed';
      this.farmOutcome = 'agent_failure';
      await this.finalize().catch(() => undefined);
    }
  }

  private dayOptions() {
    const opened = this.opened;
    if (opened === undefined) throw new Error('session has no run store');
    return {
      model: 'human',
      ...(this.maxRoundsPerPhase === undefined
        ? {}
        : { maxRoundsPerPhase: this.maxRoundsPerPhase }),
      signal: this.abortController.signal,
      telemetry: { runId: this.identity.runId, store: opened.store },
      onTurn: (seam: TurnSeam) => this.provider.setTurnContext(seam),
      onBatchResult: (batch: {
        readonly calls: readonly { readonly name: string }[];
        readonly results: readonly {
          readonly ok: boolean;
          readonly code: string;
          readonly data: unknown;
        }[];
      }) => this.captureBatchResult(batch),
      ...(this.observability === undefined || this.observability === 'missing'
        ? {}
        : { observability: this.observability }),
      ...(this.stance === undefined ? {} : { stance: this.stance }),
    };
  }

  private captureBatchResult(input: {
    readonly calls: readonly { readonly name: string }[];
    readonly results: readonly {
      readonly ok: boolean;
      readonly code: string;
      readonly data: unknown;
    }[];
  }): void {
    const toolsByName = new Map(
      (this.latestContext?.tools ?? []).map((tool) => [tool.name, tool]),
    );
    const records =
      this.toolSession === undefined
        ? undefined
        : collectEntityRecords(this.toolSession.run.state);
    let changed = false;
    for (const [index, result] of input.results.entries()) {
      const name = input.calls[index]?.name ?? 'unknown';
      this.inbox.unshift(
        inboxEntryForResult({
          name,
          code: result.code,
          ok: result.ok,
          data: result.data,
          informational: isInformationalResult(toolsByName.get(name), name),
          ...(records === undefined ? {} : { records }),
        }),
      );
      if (this.inbox.length > 50) this.inbox.pop();
      changed = true;
    }
    this.completePendingTurnOutcomeFromBatch(input);
    if (changed) this.emitStateChanged();
  }

  /** Attaches bounded results to the pending turn's console entries. */
  private completeConsoleCalls(
    results: readonly {
      readonly ok: boolean;
      readonly code: string;
      readonly data: unknown;
    }[],
  ): void {
    const entries = this.pendingCallEntries;
    this.pendingCallEntries = [];
    results.forEach((result, index) => {
      const entry = entries[index] as MutableConsoleCall | undefined;
      if (entry === undefined) return;
      entry.ok = result.ok;
      entry.state = 'complete';
      if (!result.ok) entry.code = result.code;
      const envelope = asRecord(result.data);
      const payload = asRecord(envelope['data'] ?? result.data);
      const details = consoleDetails(payload);
      if (details !== undefined) entry.result = details;
    });
  }

  private completePendingTurnOutcomeFromBatch(input: {
    readonly calls: readonly { readonly name: string }[];
    readonly results: readonly {
      readonly ok: boolean;
      readonly code: string;
      readonly data: unknown;
    }[];
  }): void {
    const pending = this.pendingTurnOutcome;
    if (pending === undefined) return;
    this.pendingTurnOutcome = undefined;
    this.completeConsoleCalls(input.results);
    const results: ToolEnvelopeSummary[] = input.results.map(
      (result, index) => {
        const envelope = asRecord(result.data);
        const payload = asRecord(envelope['data'] ?? result.data);
        const details = primitiveDetails(payload);
        const preview = toolPreviewPayload(payload, details);
        const rawIssues = payload['issues'];
        const issues = Array.isArray(rawIssues)
          ? rawIssues
              .map((entry) => asRecord(entry))
              .filter(
                (entry) =>
                  typeof entry['path'] === 'string' &&
                  typeof entry['message'] === 'string',
              )
              .map((entry) => ({
                path: entry['path'] as string,
                message: entry['message'] as string,
              }))
          : undefined;
        const reason = payload['reason'] ?? payload['message'];
        const ignored = payload['ignoredArgs'];
        const stateHash = envelope['stateHash'];
        const stateHashBefore = envelope['stateHashBefore'];
        const navCents = envelope['navCents'];
        const navCentsBefore = envelope['navCentsBefore'];
        const status = envelope['status'];
        const dedupe = envelope['dedupe'];
        const rolledBack = payload['rolledBack'];
        const failedIndex = payload['failedIndex'];
        return {
          ok: result.ok,
          name: input.calls[index]?.name ?? 'unknown',
          ...(result.ok ? {} : { code: result.code }),
          ...(typeof reason === 'string' && reason.length <= 200
            ? { message: reason }
            : {}),
          ...(Array.isArray(ignored)
            ? {
                ignoredArgs: ignored.filter(
                  (entry): entry is string => typeof entry === 'string',
                ),
              }
            : {}),
          ...(typeof status === 'string' ? { status } : {}),
          ...(typeof stateHash === 'string' ? { stateHash } : {}),
          ...(typeof stateHashBefore === 'string' ? { stateHashBefore } : {}),
          ...(typeof navCents === 'number' ? { navCents } : {}),
          ...(typeof navCentsBefore === 'number' ? { navCentsBefore } : {}),
          ...match(dedupe)
            .with('fresh', 'cached', 'conflict', (outcome) => ({
              dedupeOutcome: outcome,
            }))
            .otherwise(() => ({})),
          ...(rolledBack === true ? { rolledBack: true } : {}),
          kept: result.ok && rolledBack !== true,
          ...(typeof failedIndex === 'number' ? { failedIndex } : {}),
          ...(details === undefined ? {} : { details }),
          ...(preview === undefined ? {} : { preview }),
          ...(issues === undefined || issues.length === 0 ? {} : { issues }),
        };
      },
    );
    const current = this.view();
    pending.resolve({
      turnId: pending.turnId,
      ok: results.length > 0 && results.every((result) => result.ok),
      code:
        results.length === 0
          ? 'NO_RESULTS'
          : results.every((result) => result.ok)
            ? 'OK'
            : 'TOOL_FAILED',
      roundsUsed: this.toolSession?.roundsUsed ?? 0,
      roundsLeft: current.roundsLeft,
      results,
    });
  }

  private completePendingTurnOutcome(): void {
    const pending = this.pendingTurnOutcome;
    if (pending === undefined) return;
    this.pendingTurnOutcome = undefined;
    const transcript = this.toolSession?.transcript ?? [];
    const results: ToolEnvelopeSummary[] = [];
    this.completeConsoleCalls(
      transcript.slice(pending.transcriptLength).flatMap((entry) =>
        entry.toolCalls.map((name) => ({
          ok: entry.errorCode === null,
          code: entry.errorCode ?? '',
          data: undefined,
          name,
        })),
      ),
    );
    for (const entry of transcript.slice(pending.transcriptLength)) {
      for (const name of entry.toolCalls) {
        results.push({
          ok: entry.errorCode === null,
          name,
          ...(entry.errorCode === null ? {} : { code: entry.errorCode }),
        });
      }
    }
    const current = this.view();
    pending.resolve({
      turnId: pending.turnId,
      ok: results.length > 0 && results.every((result) => result.ok),
      code:
        results.length === 0
          ? 'NO_RESULTS'
          : results.every((result) => result.ok)
            ? 'OK'
            : 'TOOL_FAILED',
      roundsUsed: this.toolSession?.roundsUsed ?? 0,
      roundsLeft: current.roundsLeft,
      results,
    });
  }

  private handleTurnRequested(context: TurnContext): void {
    this.completePendingTurnOutcome();
    this.latestContext = context;
    this.status = 'awaiting_turn';
    this.touch();
    const turn = this.turnView(context);
    if (this.turnHistory.at(-1)?.turnId !== turn.turnId) {
      this.turnHistory.push(turn);
      while (this.turnHistory.length > MAX_HISTORY) this.turnHistory.shift();
    }
    this.emit({
      kind: 'turn_requested',
      sessionId: this.sessionId,
      turnId: context.turnId,
    });
    this.emitStateChanged();
  }

  private turnView(context: TurnContext): TurnView {
    return {
      turnId: context.turnId,
      sessionId: this.sessionId,
      day: context.session.day,
      yearIndex: context.session.yearIndex,
      phase: context.session.phase,
      round: this.toolSession?.roundsUsed ?? 0,
      roundsLeft: context.roundBudget.left,
      toolCount: context.tools.filter((tool) => tool.available).length,
      createdAt: new Date().toISOString(),
    };
  }

  private autonomyLabel(): SessionView['autonomyLabel'] {
    return 'human';
  }

  private async finalize(): Promise<void> {
    const opened = this.opened;
    const toolSession = this.toolSession;
    const openingState = this.openingState;
    if (
      opened === undefined ||
      toolSession === undefined ||
      openingState === undefined
    ) {
      return;
    }
    this.completePendingTurnOutcome();
    this.opened = undefined;
    this.toolSession = undefined;
    // Fail closed: an unset outcome is never a finished season.
    const outcome = this.farmOutcome ?? 'agent_failure';
    let failureReason: unknown;
    try {
      opened.store.writeSnapshot(
        this.identity.runId,
        toolSession.run.state,
        undefined,
        toolSession.run.catalog,
      );
      await this.writeHumanIndex();
      await writeFile(
        join(opened.directory, 'inbox.json'),
        JSON.stringify(this.inbox, null, 2),
        'utf8',
      );
      const provenance = this.buildProvenance(toolSession.run.state);
      const usage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
      await match(outcome)
        .with('completed', 'bankrupt', async (finishedOutcome) => {
          if (opened.store.readRunScore(this.identity.runId) === null) {
            opened.store.scoreRunAtStop(this.identity.runId, finishedOutcome);
          }
          await finishManagedRun(
            { dataDir: this.context.dataDir },
            opened,
            this.seasonId,
            provenance,
            { usage },
          );
        })
        .with(
          'interrupted',
          'provider_failure',
          'agent_failure',
          async (failureOutcome) => {
            await failManagedRun(
              { dataDir: this.context.dataDir },
              opened,
              this.seasonId,
              failureOutcome,
              provenance,
              { usage },
            );
          },
        )
        .exhaustive();
      // Seal the manifest with the run's own catalog pin, never the catalog
      // this process happens to have loaded.
      await writeRunManifest(
        opened.directory,
        this.identity.runId,
        toolSession.run.state,
        toolSession.run.catalogHash,
      );
      await writeRunArchiveManifest(opened.directory, this.identity.runId);
    } catch (error) {
      failureReason = error;
    } finally {
      await opened.close().catch(() => undefined);
      this.status =
        failureReason !== undefined
          ? 'failed'
          : sessionStatusForOutcome(outcome);
      this.resumable = false;
      this.touch();
      if (this.status === 'completed') {
        this.emit({
          kind: 'session_completed',
          sessionId: this.sessionId,
          runRef: this.runRef,
          outcome,
        });
      } else {
        this.emit({
          kind: 'session_failed',
          sessionId: this.sessionId,
          message:
            failureReason === undefined
              ? `session ended with outcome ${outcome}`
              : errorMessage(failureReason),
        });
      }
      this.emit({ kind: 'stream_closed', sessionId: this.sessionId });
    }
  }

  private buildProvenance(state: FarmState): ResultProvenance {
    return {
      rulesHash: canonicalHash({
        rulesetId: 'realism_v1',
        engine: ENGINE_VERSION,
      }),
      catalogHash: this.context.catalog.hash,
      scoringHash: canonicalHash({
        scoring: 'farmbench-realism-v1',
        engine: ENGINE_VERSION,
      }),
      engineBuildHash: ENGINE_VERSION,
      cliRunnerIdentity: 'farmbench-serve',
      provider: 'human',
      modelKey: this.participant,
      modelSettingsJson: canonicalModelSettingsJson({
        toolMode: 'session',
        ...(this.observability === undefined
          ? {}
          : { observability: this.observability }),
      }),
      horizonDays: this.days,
      seasonCommitment: this.seasonId,
      bundleHash: canonicalHash(state),
      ...(this.stance === undefined ? {} : { stance: this.stance }),
      ...(this.observability === undefined || this.observability === 'missing'
        ? {}
        : { observability: this.observability }),
      rulesetId: 'realism_v1',
    };
  }

  private async writeHumanIndex(): Promise<void> {
    const indexDir = join(this.context.dataDir, 'results', 'human', '.index');
    await mkdir(indexDir, { recursive: true });
    await writeFile(
      join(indexDir, `${this.identity.runId}.json`),
      JSON.stringify(
        {
          kind: 'human_result_index',
          schemaVersion: 1,
          runId: this.identity.runId,
          participant: this.participant,
          seasonId: this.seasonId,
          autonomy: this.autonomyLabel(),
          practice: this.practice,
          createdAt: this.createdAt,
        },
        null,
        2,
      ),
      'utf8',
    );
  }

  private emit(event: SessionEvent): void {
    const entry: EventEntry = { id: this.nextEventId, event };
    this.nextEventId += 1;
    this.eventLog.push(entry);
    while (this.eventLog.length > MAX_EVENTS) this.eventLog.shift();
    for (const listener of this.listeners) {
      try {
        listener(entry);
      } catch {
        // a broken subscriber must not break the session
      }
    }
  }

  private emitStateChanged(): void {
    this.emit({
      kind: 'state_changed',
      sessionId: this.sessionId,
      session: this.view(),
    });
  }

  private touch(): void {
    this.updatedAt = new Date().toISOString();
  }
}

export class SessionManager {
  private readonly context: SessionContext;
  private readonly maxSessions: number;
  private readonly sessions = new Map<string, HumanSession>();
  private readonly byRunRef = new Map<string, string>();
  private reservedSlots = 0;

  constructor(options: SessionManagerOptions) {
    this.context = options.context;
    this.maxSessions = options.maxSessions;
  }

  async create(request: CreateSessionRequest): Promise<SessionView> {
    this.reserveSlot();
    let opened: OpenedRun | undefined;
    let registered: HumanSession | undefined;
    try {
      if (request.stance !== undefined && !isStance(request.stance)) {
        throw new ApiError('BAD_REQUEST', 'Unknown stance');
      }
      const participant = normalizeParticipant(request.participant);
      const practice = request.practice === true;
      const days = request.days ?? DEFAULT_DAYS;
      const seed =
        request.seed ??
        (this.context.settings.seedMode === 'random' ? randomUUID() : '1');
      const run = await createRun({
        seed,
        catalog: this.context.catalog,
        ...(request.observability === undefined ||
        request.observability === 'missing'
          ? {}
          : { observability: request.observability }),
      });
      const runId = humanRunId();
      const identity: RunRefIdentity = {
        provider: 'human',
        modelKey: participant,
        runId,
      };
      opened = await createManagedRun(
        { dataDir: this.context.dataDir },
        {
          provider: 'human',
          modelKey: participant,
          runId,
          seed,
          catalogHash: run.catalogHash,
          state: run.state,
          catalog: this.context.catalog,
          snapshotMode: 'phase',
          snapshotRetention: 2_920,
        },
      );
      const createdAt = new Date().toISOString();
      const seasonId = DEFAULT_SEASON_ID;
      const meta: HumanSessionMeta = {
        schemaVersion: 1,
        participant,
        mode: request.mode,
        practice,
        days,
        seedVisible: request.blindSeed !== true,
        createdAt,
        seasonId,
        ...(practice && request.maxRoundsPerPhase !== undefined
          ? { maxRoundsPerPhase: request.maxRoundsPerPhase }
          : {}),
        ...(request.observability === undefined
          ? {}
          : { observability: request.observability }),
        ...(request.stance === undefined
          ? {}
          : { stance: request.stance as Stance }),
      };
      await writeSessionMeta(opened.directory, meta);
      const session = new HumanSession({
        context: this.context,
        identity,
        participant,
        mode: request.mode,
        practice,
        seedVisible: meta.seedVisible,
        days,
        seasonId,
        createdAt,
        ...(meta.maxRoundsPerPhase === undefined
          ? {}
          : { maxRoundsPerPhase: meta.maxRoundsPerPhase }),
        ...(meta.observability === undefined
          ? {}
          : { observability: meta.observability }),
        ...(meta.stance === undefined ? {} : { stance: meta.stance }),
      });
      session.attach({ run, opened, openingState: run.state });
      this.register(session);
      registered = session;
      session.start();
      return session.view();
    } catch (error) {
      if (registered !== undefined) this.unregister(registered);
      await opened?.close().catch(() => undefined);
      throw error;
    } finally {
      this.releaseSlot();
    }
  }

  list(status?: string): SessionView[] {
    return [...this.sessions.values()]
      .filter((session) => status === undefined || session.status === status)
      .map((session) => session.view())
      .sort((left, right) =>
        left.createdAt < right.createdAt
          ? 1
          : left.createdAt > right.createdAt
            ? -1
            : 0,
      );
  }

  get(sessionId: string): HumanSession {
    const session = this.sessions.get(sessionId);
    if (session === undefined) {
      throw new ApiError('NOT_FOUND', 'Session not found');
    }
    return session;
  }

  async stop(sessionId: string): Promise<SessionView> {
    const session = this.get(sessionId);
    if (session.status === 'paused' && session.resumable) {
      this.reserveSlot();
      try {
        await this.restore(session);
      } finally {
        this.releaseSlot();
      }
    }
    await session.stop();
    return session.view();
  }

  async resume(sessionId: string): Promise<SessionView> {
    const session = this.get(sessionId);
    if (!session.resumable || session.status !== 'paused') {
      throw new ApiError('CONFLICT', 'Session is not resumable');
    }
    this.reserveSlot();
    try {
      await this.restore(session);
      return session.view();
    } finally {
      this.releaseSlot();
    }
  }

  async branch(sessionId: string): Promise<SessionView> {
    const session = this.get(sessionId);
    if (!session.practice) {
      throw new ApiError('CONFLICT', 'Branching requires practice mode');
    }
    const source = session.branchSource();
    if (source === undefined) {
      throw new ApiError('CONFLICT', 'No committed snapshot is available');
    }
    this.reserveSlot();
    try {
      const originalDirectory = resolveRunDirectory(
        this.context.dataDir,
        session.identity,
      );
      const originalMeta = await readSessionMeta(originalDirectory);
      const days = Math.max(
        1,
        (originalMeta?.days ?? DEFAULT_DAYS) - source.elapsedDays,
      );
      const identity: RunRefIdentity = {
        provider: 'human',
        modelKey: session.participant,
        runId: humanRunId(),
      };
      const opened = await createManagedRun(
        { dataDir: this.context.dataDir },
        {
          provider: 'human',
          modelKey: session.participant,
          runId: identity.runId,
          seed: source.seed,
          catalogHash: source.catalogHash,
          state: source.state,
          catalog: this.context.catalog,
          snapshotMode: 'phase',
          snapshotRetention: 2_920,
        },
      );
      const createdAt = new Date().toISOString();
      const meta: HumanSessionMeta = {
        schemaVersion: 1,
        participant: session.participant,
        mode: 'manual',
        practice: true,
        days,
        seedVisible: originalMeta?.seedVisible ?? true,
        createdAt,
        seasonId: originalMeta?.seasonId ?? DEFAULT_SEASON_ID,
        ...(originalMeta?.observability === undefined
          ? {}
          : { observability: originalMeta.observability }),
        ...(originalMeta?.stance === undefined
          ? {}
          : { stance: originalMeta.stance }),
      };
      let registered: HumanSession | undefined;
      try {
        await writeSessionMeta(opened.directory, meta);
        const branch = new HumanSession({
          context: this.context,
          identity,
          participant: session.participant,
          mode: 'manual',
          practice: true,
          seedVisible: meta.seedVisible,
          days,
          seasonId: meta.seasonId,
          createdAt,
          ...(meta.observability === undefined
            ? {}
            : { observability: meta.observability }),
          ...(meta.stance === undefined ? {} : { stance: meta.stance }),
        });
        branch.attach({
          run: {
            seed: source.seed,
            catalogHash: source.catalogHash,
            catalog: this.context.catalog,
            state: source.state,
            validateAlways: this.context.settings.validateAlways,
          },
          opened,
          openingState: source.state,
          grid: source.grid,
        });
        this.register(branch);
        registered = branch;
        branch.start();
        return branch.view();
      } catch (error) {
        if (registered !== undefined) this.unregister(registered);
        await opened.close();
        throw error;
      }
    } finally {
      this.releaseSlot();
    }
  }

  submitTurn(
    sessionId: string,
    submission: TurnSubmission,
  ): Promise<{ turn: TurnView; result: TurnResultView }> {
    return this.get(sessionId).submitTurn(submission);
  }

  advance(
    sessionId: string,
    to: 'phase' | 'day' | 'reflection',
  ): Promise<{ turn: TurnView; result: TurnResultView }> {
    return this.get(sessionId).advance(to);
  }

  preview(sessionId: string, calls: readonly BatchCall[]): PreviewResult[] {
    return this.get(sessionId).preview(calls);
  }

  tools(
    sessionId: string,
    filter: { domain?: string; phase?: string; available?: boolean },
  ): ToolView[] {
    const context = this.get(sessionId).latestTurnContext();
    if (context === undefined) {
      throw new ApiError('CONFLICT', 'No turn context is available yet');
    }
    return context.tools.filter(
      (tool) =>
        (filter.domain === undefined || tool.domain === filter.domain) &&
        (filter.phase === undefined || tool.phase === filter.phase) &&
        (filter.available === undefined || tool.available === filter.available),
    );
  }

  history(sessionId: string, offset = 0, limit = 100): TurnView[] {
    return this.get(sessionId).history(offset, limit);
  }

  async recover(): Promise<void> {
    for (const { identity, directory } of await listRunIdentities(
      this.context.dataDir,
    )) {
      if (identity.provider !== 'human') continue;
      const runRef = encodeRunRef(identity);
      if (this.byRunRef.has(runRef)) continue;
      let store: RunStoreReader | undefined;
      try {
        store = openRunStore(join(directory, 'run.sqlite'), {
          readonly: true,
        });
        const run = store.readRun(identity.runId);
        if (run === null || run.meta.status !== 'running') continue;
        const snapshots = store.listSnapshots(identity.runId);
        const latest = snapshots.at(-1);
        if (latest === undefined) continue;
        const meta = (await readSessionMeta(directory)) ?? {
          schemaVersion: 1 as const,
          participant: identity.modelKey,
          mode: 'manual' as const,
          practice: false,
          days: DEFAULT_DAYS,
          seedVisible: true,
          createdAt: run.meta.createdAt,
          seasonId: DEFAULT_SEASON_ID,
        };
        const restored: RestoredView = {
          seed: run.meta.seed,
          day: latest.clock.day,
          yearIndex: latest.clock.yearIndex,
          phase: latest.clock.phase,
          cashCents: run.state.finance.cashCents,
          debtCents: run.state.finance.debtCents,
          navCents: terminalNavCents(run.state, 'completed'),
        };
        const storedInbox = await readInboxFile(directory);
        const session = new HumanSession({
          context: this.context,
          identity,
          participant: meta.participant,
          mode: meta.mode,
          practice: meta.practice,
          seedVisible: meta.seedVisible,
          days: meta.days,
          seasonId: meta.seasonId,
          createdAt: meta.createdAt,
          ...(meta.maxRoundsPerPhase === undefined
            ? {}
            : { maxRoundsPerPhase: meta.maxRoundsPerPhase }),
          ...(meta.observability === undefined
            ? {}
            : { observability: meta.observability }),
          ...(meta.stance === undefined ? {} : { stance: meta.stance }),
          restored,
          ...(storedInbox.length === 0 ? {} : { inbox: storedInbox }),
        });
        this.register(session);
      } catch {
        // unreadable or locked runs stay hidden until the operator inspects them
      } finally {
        store?.close();
      }
    }
  }

  private async restore(session: HumanSession): Promise<void> {
    const directory = resolveRunDirectory(
      this.context.dataDir,
      session.identity,
    );
    const lock = await acquireRunLock(directory);
    let store: ReturnType<typeof openRunStore> | undefined;
    try {
      store = openRunStore(join(directory, 'run.sqlite'));
      const openedStore = store;
      const run = openedStore.readRun(session.identity.runId);
      const latestState = openedStore.readLatestSnapshot(
        session.identity.runId,
      );
      const snapshots = openedStore.listSnapshots(session.identity.runId);
      const latest = snapshots.at(-1);
      const openingState = openedStore.readOpeningState(session.identity.runId);
      if (
        run === null ||
        latestState === null ||
        latest === undefined ||
        openingState === null
      ) {
        throw new ApiError('RUN_INVALID', 'Run snapshot is incomplete');
      }
      // The run was created against one catalog; resuming under another would
      // silently reinterpret its ids, prices and tool surface.
      if (run.meta.catalogHash !== this.context.catalog.hash) {
        throw new ApiError(
          'RUN_INVALID',
          `Run is pinned to catalog ${run.meta.catalogHash.slice(0, 12)} but this server loaded ${this.context.catalog.hash.slice(0, 12)}; resume needs the matching catalog`,
        );
      }
      const grid = openedStore.readLatestGridSnapshots(session.identity.runId);
      const opened: OpenedRun = {
        directory,
        identity: session.identity,
        lock,
        store: openedStore,
        close: async () => {
          openedStore.close();
          await lock.release();
        },
      };
      const farmRun: FarmRun = {
        seed: run.meta.seed,
        catalogHash: run.meta.catalogHash,
        catalog: this.context.catalog,
        state: latestState,
        validateAlways: this.context.settings.validateAlways,
      };
      session.attach({ run: farmRun, opened, openingState, grid });
      session.status = 'awaiting_turn';
      session.resumable = false;
      session.start();
    } catch (error) {
      store?.close();
      await lock.release();
      throw error;
    }
  }

  private register(session: HumanSession): void {
    this.sessions.set(session.sessionId, session);
    this.byRunRef.set(session.runRef, session.sessionId);
  }

  private unregister(session: HumanSession): void {
    this.sessions.delete(session.sessionId);
    if (this.byRunRef.get(session.runRef) === session.sessionId) {
      this.byRunRef.delete(session.runRef);
    }
  }

  private reserveSlot(): void {
    if (this.activeCount() + this.reservedSlots >= this.maxSessions) {
      throw new ApiError('SESSION_LIMIT', 'Too many active human sessions');
    }
    this.reservedSlots += 1;
  }

  private releaseSlot(): void {
    if (this.reservedSlots > 0) this.reservedSlots -= 1;
  }

  private activeCount(): number {
    let count = 0;
    for (const session of this.sessions.values()) {
      count += match(session.status)
        .with('paused', 'completed', 'failed', 'stopped', () => 0)
        .otherwise(() => 1);
    }
    return count;
  }
}
