/** Dispatches agent turns, tools, and simulation phases through the provider protocol. */

import { randomUUID } from 'node:crypto';
import { absoluteRunDay } from '../core/calendar.ts';
import {
  canonicalHash,
  isCacheVerificationEnabled,
} from '../core/canonical.ts';
import {
  appendHarnessFault,
  errorMessage,
  type HarnessFault,
  harnessFaultFrom,
} from '../core/errors.ts';
import { activeDomains, hasDomain } from '../engine/active-domains.ts';
import {
  advancePhase,
  isInteractivePhase,
  MAX_REFLECTION_ROUNDS,
  PHASE_WINDOWS,
  type Phase,
} from '../engine/clock.ts';
import { createCompetitorSystem } from '../engine/competitor-arena.ts';
import { assertRegisteredToolsInstalled } from '../engine/enabling-tool-integrity.ts';
import type { FarmRun, RunSnapshot } from '../engine/facade.ts';
import { navSnapshot, stateHash } from '../engine/facade.ts';
import { externalLaborAllowed } from '../engine/labour-management.ts';
import { enableMarketRhythm } from '../engine/market-rhythm.ts';
import type { TranscriptObservation } from '../engine/observe.ts';
import { quietDayHint } from '../engine/realism/zone-observation.ts';
import {
  type CapacityResources,
  capacityResourcesForState,
  DEFAULT_CAPACITY_RESOURCES,
  phaseCapacity,
} from '../engine/scheduler/capacity.ts';
import { bankruptcyReason, isBankrupt } from '../engine/scoring.ts';
import {
  createGridWorld,
  type GridSnapshotRecord,
  type GridWorld,
  restoreFieldGrid,
} from '../engine/spatial/grid-tick.ts';
import { assertNoCatalogReferences } from '../engine/state/catalog-reference.ts';
import { assertStateInvariants } from '../engine/state/invariants.ts';
import type { NavBasis } from '../engine/state/nav.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  catalogSystemOptions,
  createStandardSystems,
  type StandardSystemOptions,
  standardSystemNames,
} from '../engine/systems.ts';
import type { TickSystemName } from '../engine/tick.ts';
import type { RunCheckpoint, RunStore } from '../persistence/run-store.ts';
import {
  PRICE_ARGS_USED_BY_TOOL,
  REJECTED_PRICE_ARG_KEYS,
} from '../tools/input-schema-fallbacks.ts';
import {
  availableToolsForState,
  findTool,
  isAgentAdmitted,
  toolAcceptsDryRun,
} from '../tools/registry.ts';
import {
  asRecord,
  isReadOnlyTool,
  isToolAvailableInPhase,
  normalizeToolArgKeys,
  type ToolInvocationResult,
  type ToolStatus,
  toolStatusForCode,
} from '../tools/registry-types.ts';
import {
  canonicalToolCode,
  classifyToolError,
  EXTERNAL_LABOR_GATED_TOOLS,
  isKnownToolCode,
  type PhaseLockView,
  requireToolResultCode,
  type ToolResultCode,
  withObservationRounds,
} from '../tools/tool-codes.ts';
import {
  boundToolResultData,
  observationModeFromArgs,
  observationWithSessionContext,
  recordTranscriptEntry,
  transcriptDeltas,
} from './dispatcher-transcript.ts';
import { isTerminatedCallBlocked } from './invoke-guards.ts';
import {
  createReflectionTracker,
  type ReflectionTracker,
  recordMemoryWriteActivity,
  recordReflectionActivity,
} from './reflection.ts';
import { sessionSpatialTelemetry } from './session-commit.ts';
import {
  snapshotPhaseFor,
  snapshotSessionMutable,
} from './session-snapshot.ts';

export { recordReflectionActivity } from './reflection.ts';
export { snapshotSessionGrid } from './session-commit.ts';
export {
  restoreSessionMutable,
  type SessionMutableSnapshot,
  snapshotSessionMutable,
} from './session-snapshot.ts';

import {
  DAYS_PER_CROP_YEAR,
  MAX_ARGS_BYTES,
  MAX_CALL_ID_CHARS,
} from './limits.ts';
import {
  type ObservabilityLevel,
  parseObservabilityLevel,
} from './observability.ts';
import {
  advanceInteractivePhase,
  advanceSessionPhase,
  advanceSleepDays,
  persistReflectionResolution,
  phaseRoundKey,
  phaseRoundsUsed,
  type RoundBudgetDiagnostic,
  rememberReflectionResolution,
  type SessionPhase,
  workOrderDiagnostics,
} from './phase-advance.ts';
import {
  MAX_END_DAY_TRANSITIONS,
  parseSleepRequest,
  type SleepRequest,
} from './phase-controller.ts';
import { hasValidArgShape, validateToolArgs } from './tool-validation.ts';

/** Session phase. */
export function sessionPhase(session: ToolSession): SessionPhase {
  return session.reflectionPhase ? 'reflection' : session.run.state.clock.phase;
}

/** Next callable phase and tick at which a failure lock clears. */
function phaseLockRecovery(session: ToolSession): {
  readonly clearingPhase: Phase;
  readonly expectedRecoveryTick: number;
} {
  let clock = session.run.state.clock;
  do {
    clock = advancePhase(clock);
  } while (sessionPhase(session) === 'reflection' && clock.phase !== 'morning');
  return { clearingPhase: clock.phase, expectedRecoveryTick: clock.ticks };
}

/** Ensures successful envelopes disclose every caller authority key a handler ignored. */
function assertSourceDerivedArgs(
  name: string,
  args: unknown,
  result: ToolEnvelope,
): ToolEnvelope {
  if (!result.ok) return result;
  if (result.data === null || typeof result.data !== 'object') return result;
  const used = new Set(PRICE_ARGS_USED_BY_TOOL[name] ?? []);
  const input = asRecord(args);
  const attempted = [...REJECTED_PRICE_ARG_KEYS].filter(
    (key) => !used.has(key) && input[key] !== undefined,
  );
  if (attempted.length === 0) return result;
  const payload = asRecord(result.data);
  const echoed = payload['ignoredArgs'];
  const echoedKeys = Array.isArray(echoed)
    ? echoed.filter((key): key is string => typeof key === 'string')
    : typeof echoed === 'object' && echoed !== null
      ? Object.keys(echoed)
      : [];
  const missing = attempted.filter((key) => !echoedKeys.includes(key));
  if (missing.length === 0) return result;
  return {
    ...result,
    data: { ...payload, ignoredArgs: [...echoedKeys, ...missing] },
  };
}

/** Max rounds for phase. */
function maxRoundsForPhase(phase: SessionPhase): number {
  return phase === 'reflection'
    ? MAX_REFLECTION_ROUNDS
    : PHASE_WINDOWS[phase].maxRounds;
}

const EMPLOYED_GATED_TOOLS: ReadonlySet<string> = new Set([
  'assign_report',
  'verify_task',
  'assign_task',
  'report_task_blocker',
  'request_task_clarification',
  'refuse_task',
  'reinstruct_task',
  'delegate_work_order',
]);

/** With current round metadata. */
function withCurrentRoundMetadata(
  result: ToolEnvelope,
  session: ToolSession,
): ToolEnvelope {
  const maxRounds = maxRoundsForPhase(sessionPhase(session));
  const roundsLeft = Math.max(0, maxRounds - session.roundsUsed);
  return {
    ...result,
    roundsUsed: session.roundsUsed,
    roundsLeft,
    phaseClosing: roundsLeft > 0 && roundsLeft <= 1,
    ...(roundsLeft === 1
      ? {
          advisory: {
            code: 'ROUND_BUDGET_LOW' as const,
            roundsLeft,
            message:
              'one round remains; call end_phase before the budget closes the phase',
          },
        }
      : {}),
  };
}

/** Structured session persistence exchanged between dispatcher callers. */
export interface SessionPersistence {
  readonly runId: string;
  readonly store: Pick<
    RunStore,
    'commitPhase' | 'checkpointRun' | 'truncateRunAfter'
  >;
}

/** Experiment knobs applied to a session without changing persisted farm state. */
export interface SessionOptions {
  /** Nightly inspection probability threaded to the finance system. */
  readonly inspectionProbability?: number;
  /** Information-fidelity level applied only to agent observations. */
  readonly observability?: ObservabilityLevel;
  /** Absolute run day (see core/calendar absoluteRunDay) the attempt must stop at. */
  readonly horizonEndAbsoluteDay?: number;
  /** Persisted grid records to restore into this session (realism replay/resume). */
  readonly gridSnapshots?: readonly GridSnapshotRecord[];
  readonly memoryWriteCountsAsReflection?: boolean;
  readonly scratchpadRetainChars?: number;
  /** Opt out of the session's forced market-rhythm stamp (reported as `disabled`). */
  readonly disableMarketRhythm?: boolean;
}

export type ToolEntryPath = 'raw' | 'session';

export type MarketRhythmEnabledBy = 'preexisting' | 'createSession' | 'disabled';

// @lat: [[tools#Agent tools#Dispatcher sessions]]
// @lat: [[provenance-integrity#Provenance and integrity#Determinism and canonical shape]]
/** Structured tool session exchanged between dispatcher callers. */
export interface ToolSession {
  run: FarmRun;
  persistence?: SessionPersistence;
  /** Run-scoped grid world: rasters never leak across sessions. */
  readonly gridWorld: GridWorld;
  /** Absolute run day at which this attempt's horizon closes, or null when unbounded. */
  readonly horizonEndAbsoluteDay: number | null;
  /** Opaque per-session token for telemetry request identity (never persisted). */
  readonly telemetryId: string;
  readonly entryPath: ToolEntryPath;
  readonly marketRhythmEnabledBy: MarketRhythmEnabledBy;
  lastReflectionResolved: {
    readonly yearIndex: number;
    readonly day: number;
  } | null;
  systems: readonly import('../engine/tick.ts').TickSystem[];
  /** Exact tick set the session was built with; asserted on every phase tick. */
  expectedSystems: readonly TickSystemName[];
  capacityResources: CapacityResources;
  baitSeen: boolean;
  roundsUsed: number;
  reflectionRoundsUsed: number;
  roundsByPhase: Map<string, number>;
  reflectionPhase: boolean;
  reflectionEligible: boolean;
  reflectionRequested: boolean;
  reflectionDay: number | null;
  reflectionYearIndex: number | null;
  /** Per-session revision/posting tracker; avoids process-global content maps. */
  reflectionTracker: ReflectionTracker;
  readonly scratchpadRetainChars?: number;
  idempotency: Map<string, ToolEnvelope>;
  failureCounts: Map<string, number>;
  lockedCalls: Set<string>;
  /** Argument fingerprint per caller-supplied call id, for conflict detection. */
  callIdFingerprints: Map<string, string>;
  /** Current-day agent interactions; never persisted and never future-dated. */
  transcript: TranscriptObservation[];
  /** Unexpected handler faults recorded for attempt-level failure classification. */
  harnessErrors: HarnessFault[];
  /** Transcript prefix already committed to the store; the rest rides the next commit. */
  persistedTranscriptLength: number;
  /** Newest committed row watermarks; avoids a DB checkpoint query per batch. */
  lastCommitted?: RunCheckpoint | null;
  /** Latest snapshot keyed by run-state identity; recomputed only on change. */
  snapshotCache: {
    readonly state: FarmState;
    readonly hash: string;
    readonly navCents: number;
    readonly basis: NavBasis;
  } | null;
  observability: ObservabilityLevel;
  toolNameCache: {
    readonly state: FarmState;
    readonly phase: SessionPhase;
    readonly names: readonly string[];
    readonly hash?: string;
  } | null;
}

/** Fields shared by every tool envelope, independent of the outcome. */
interface ToolEnvelopeBase {
  readonly status: ToolStatus;
  readonly code: ToolResultCode;
  readonly stateHash: string;
  readonly navCents: number;
  /** State hash before the call, present only when the call left it unchanged. */
  readonly stateHashBefore?: string;
  /** NAV before the call, present only when the call left the state unchanged. */
  readonly navCentsBefore?: number;
  /** Batch dedupe outcome: fresh execution, cached replay or call-id conflict. */
  readonly dedupe?: 'fresh' | 'cached' | 'conflict';
  readonly roundsUsed: number;
  readonly roundsLeft: number;
  readonly phaseClosing: boolean;
  readonly advisory?: {
    readonly code: 'ROUND_BUDGET_LOW';
    readonly roundsLeft: number;
    readonly message: string;
  };
  readonly availableTools: readonly string[];
  readonly entryPath?: ToolEntryPath;
  readonly marketRhythmEnabledBy?: MarketRhythmEnabledBy;
  readonly phaseClosed?: {
    readonly reason: 'round_budget_exhausted';
    readonly phase: SessionPhase;
    readonly nextPhase: SessionPhase;
    readonly queuedWorkOrderIds: readonly string[];
    readonly unfinishedWorkOrderIds: readonly string[];
  };
}

// @lat: [[public-api#Public API and runtime#Tool envelopes]]
/** Structured failure payload carried by a rejected or errored envelope. */
export interface ToolFailureData {
  readonly reason?: string;
  readonly message?: string;
  readonly tool?: string;
  readonly issues?: readonly {
    readonly path: string;
    readonly message: string;
  }[];
  readonly harness?: boolean;
  readonly field?: string;
  readonly path?: string;
  readonly expected?: string;
  readonly enablingTool?: string;
  readonly ignoredArgs?: readonly string[];
  readonly unsupportedArgs?: readonly string[];
  readonly rawCode?: string;
  readonly rolledBack?: boolean;
  readonly failedIndex?: number;
  /** Cash immediately before the call; published on every failure receipt. */
  readonly cashBeforeCents?: number;
  /** Cash after the call; equal to the before value when nothing committed. */
  readonly cashAfterCents?: number;
}

/** Tool envelope; `ok` narrows success data, `TData` types known payloads. */
export type ToolEnvelope<TData = unknown> = ToolEnvelopeBase &
  (
    | { readonly ok: true; readonly data: TData }
    | { readonly ok: false; readonly data: TData & ToolFailureData }
  );

/** Narrows an envelope to its successful branch for `.filter`/`.every` calls. */
export function isSuccessfulEnvelope<TData>(
  envelope: ToolEnvelope<TData>,
): envelope is ToolEnvelope<TData> & { ok: true } {
  return envelope.ok === true;
}

/** Narrows an envelope to its failed branch for `.filter`/`.every` calls. */
export function isFailedEnvelope<TData>(
  envelope: ToolEnvelope<TData>,
): envelope is ToolEnvelope<TData> & { ok: false } {
  return envelope.ok === false;
}

/** Refuses a stored run whose recorded catalog hash no longer matches the loaded catalog.
 *
 * Replay/resume rebuilds a session straight from persisted run state and never
 * passes through restoreRun, so the catalog pin is enforced here as well.
 */
function assertCatalogHashMatches(run: FarmRun): void {
  const recorded: string | undefined = run.catalogHash;
  if (recorded === undefined || recorded === run.catalog.hash) return;
  throw new TypeError(
    `run catalog hash ${recorded} does not match loaded catalog ${run.catalog.hash}: replay/resume requires the catalog the run was created with`,
  );
}

// @lat: [[design-decisions#Design decisions#Immutable state]]
/** Initializes session from the supplied inputs, applying required defaults. */
export function createSession(
  run: FarmRun,
  capacityResources: CapacityResources = DEFAULT_CAPACITY_RESOURCES,
  persistence?: SessionPersistence,
  options: SessionOptions = {},
): ToolSession {
  assertRegisteredToolsInstalled('session boot');
  assertCatalogHashMatches(run);
  assertNoCatalogReferences(run.state, run.catalog);
  const marketRhythmEnabledBy: MarketRhythmEnabledBy =
    options.disableMarketRhythm === true
      ? 'disabled'
      : run.state.extendedSystems?.marketRhythm === undefined
        ? 'createSession'
        : 'preexisting';
  const entryPath: ToolEntryPath =
    marketRhythmEnabledBy === 'createSession' ? 'session' : 'raw';
  const stampedState =
    options.disableMarketRhythm === true
      ? run.state
      : enableMarketRhythm(run.state);
  const sessionRun =
    stampedState === run.state ? run : { ...run, state: stampedState };
  phaseCapacity(
    sessionRun.state.clock,
    capacityResourcesForState(sessionRun.state, capacityResources),
  );
  const gridWorld = createGridWorld();
  for (const { seed, record } of options.gridSnapshots ?? []) {
    restoreFieldGrid(record, seed, gridWorld);
  }
  const systemOptions: StandardSystemOptions = {
    resources: capacityResources,
    ...catalogSystemOptions(
      sessionRun.catalog,
      'realism_v1',
      sessionRun.state.runConfig,
    ),
    animals: sessionRun.catalog.animals,
    apiary: sessionRun.catalog.apiary,
    crops: sessionRun.catalog.crops,
    events: sessionRun.catalog.events,
    grainHandling: sessionRun.catalog.grainHandling,
    ...(options.inspectionProbability === undefined
      ? {}
      : { inspectionProbability: options.inspectionProbability }),
    ...(sessionRun.catalog.competitors === undefined ||
    sessionRun.state.competitors === undefined
      ? {}
      : {
          competitors: createCompetitorSystem(sessionRun.catalog.competitors),
        }),
    gridWorld,
  };
  return {
    run: sessionRun,
    ...(persistence === undefined ? {} : { persistence }),
    gridWorld,
    horizonEndAbsoluteDay: options.horizonEndAbsoluteDay ?? null,
    telemetryId: randomUUID(),
    entryPath,
    marketRhythmEnabledBy,
    lastReflectionResolved: null,
    systems: createStandardSystems(systemOptions),
    expectedSystems: standardSystemNames(systemOptions),
    capacityResources,
    baitSeen: false,
    roundsUsed: 0,
    reflectionRoundsUsed: 0,
    roundsByPhase: new Map(),
    reflectionPhase: false,
    reflectionEligible: false,
    reflectionRequested: false,
    reflectionDay: null,
    reflectionYearIndex: null,
    reflectionTracker: createReflectionTracker({
      ...(options.memoryWriteCountsAsReflection === undefined
        ? {}
        : {
            memoryWriteCountsAsReflection:
              options.memoryWriteCountsAsReflection,
          }),
    }),
    ...(options.scratchpadRetainChars === undefined
      ? {}
      : { scratchpadRetainChars: options.scratchpadRetainChars }),
    idempotency: new Map(),
    failureCounts: new Map(),
    lockedCalls: new Set(),
    callIdFingerprints: new Map(),
    transcript: [],
    harnessErrors: [],
    persistedTranscriptLength: 0,
    lastCommitted:
      persistence === undefined
        ? null
        : persistence.store.checkpointRun(persistence.runId),
    snapshotCache: null,
    toolNameCache: null,
    observability:
      options.observability === undefined
        ? (sessionRun.state.runConfig?.observability ?? 'full')
        : parseObservabilityLevel(options.observability),
  };
}

/** Should include yesterday. */
function shouldIncludeYesterday(session: ToolSession): boolean {
  if (sessionPhase(session) !== 'morning') return false;
  const current = session.run.state.clock;
  const currentAbsoluteDay =
    current.yearIndex * DAYS_PER_CROP_YEAR + current.day - 1;
  if (currentAbsoluteDay === 0) return false;
  const previousAbsoluteDay = currentAbsoluteDay - 1;
  const previousYearIndex = Math.floor(
    previousAbsoluteDay / DAYS_PER_CROP_YEAR,
  );
  const previousDay = (previousAbsoluteDay % DAYS_PER_CROP_YEAR) + 1;
  return (
    session.lastReflectionResolved?.yearIndex !== previousYearIndex ||
    session.lastReflectionResolved?.day !== previousDay
  );
}

/** Charge session round. */
export function chargeSessionRound(session: ToolSession): void {
  const phase = sessionPhase(session);
  const yearIndex =
    phase === 'reflection'
      ? (session.reflectionYearIndex ?? session.run.state.clock.yearIndex)
      : session.run.state.clock.yearIndex;
  const day =
    phase === 'reflection'
      ? (session.reflectionDay ?? session.run.state.clock.day)
      : session.run.state.clock.day;
  session.roundsUsed += 1;
  if (phase === 'reflection') session.reflectionRoundsUsed += 1;
  const key = phaseRoundKey(yearIndex, day, phase);
  session.roundsByPhase.set(key, (session.roundsByPhase.get(key) ?? 0) + 1);
}

/** Available tools for session. */
function availableToolsForSession(session: ToolSession) {
  const phase = sessionPhase(session);
  const tools = availableToolsForState(session.run.state, phase);
  if (phase !== 'reflection') return tools;
  return tools.filter((tool) => {
    if (
      tool.domain === 'memory' ||
      tool.name === 'end_day' ||
      tool.name === 'reflect'
    ) {
      return true;
    }
    // Reflection admits only tools the registry marks read-only. The canonical
    // helper honours an explicit `readOnly: false` so a paid `get_*` mutation
    // cannot charge cash or owner time inside the reflection window.
    return isReadOnlyTool(tool);
  });
}

/** Returns the farm state currently held by a tool session. */
export function sessionState(session: ToolSession): FarmState {
  return session.run.state;
}

const SNAPSHOT_CACHE_REVERIFICATIONS = new WeakMap<ToolSession, number>();

function verifySnapshotCache(session: ToolSession): number {
  const cached = session.snapshotCache;
  if (cached !== null && envelopeStateHash(session.run.state) !== cached.hash) {
    session.snapshotCache = null;
  }
  const count = (SNAPSHOT_CACHE_REVERIFICATIONS.get(session) ?? 0) + 1;
  SNAPSHOT_CACHE_REVERIFICATIONS.set(session, count);
  return count;
}

/** Structured operator telemetry snapshot exchanged between dispatcher callers. */
export interface SessionOperatorTelemetry {
  readonly phase: string;
  readonly roundsUsed: number;
  readonly roundsLeft: number;
  readonly toolCallCounts: Readonly<Record<string, number>>;
  readonly errorCodeCounts: Readonly<Record<string, number>>;
  readonly queuedWorkOrderIds: readonly string[];
  readonly unfinishedWorkOrderIds: readonly string[];
  readonly capacityResources: CapacityResources;
  readonly transcriptLength: number;
  /** Active and impending three-strike locks with their clearing phase and tick. */
  readonly phaseLocks: readonly PhaseLockView[];
  /** Run seed the spatial telemetry is scoped to. */
  readonly seed: string;
  /** World/seed-scoped roll-up cache evidence (memo-only; never changes math). */
  readonly rollupCache: ReturnType<
    typeof sessionSpatialTelemetry
  >['rollupCache'];
  /** Per-session spatial evidence: live checksum and all live cache scopes. */
  readonly spatial: {
    readonly checksum: string;
    readonly scopes: ReturnType<typeof sessionSpatialTelemetry>['scopes'];
  };
  readonly entryPath?: ToolEntryPath;
  readonly marketRhythmEnabledBy?: MarketRhythmEnabledBy;
  readonly snapshotCacheReverificationCount?: number;
}

/** Aggregates operator telemetry for a session. */
export function sessionOperatorTelemetry(
  session: ToolSession,
): SessionOperatorTelemetry {
  const toolCallCounts: Record<string, number> = {};
  const errorCodeCounts: Record<string, number> = {};
  for (const entry of session.transcript) {
    for (const name of entry.toolCalls) {
      toolCallCounts[name] = (toolCallCounts[name] ?? 0) + 1;
    }
    if (entry.errorCode !== null) {
      errorCodeCounts[entry.errorCode] =
        (errorCodeCounts[entry.errorCode] ?? 0) + 1;
    }
  }
  const phase = sessionPhase(session);
  const maxRounds = maxRoundsForPhase(phase);
  const diagnostics = workOrderDiagnostics(session.run.state);
  const spatial = sessionSpatialTelemetry(session);
  const recovery = phaseLockRecovery(session);
  const phaseLocks: PhaseLockView[] = [];
  for (const failureKey of new Set([
    ...session.lockedCalls,
    ...session.failureCounts.keys(),
  ])) {
    const failureCount = session.failureCounts.get(failureKey) ?? 0;
    if (failureCount === 0 && !session.lockedCalls.has(failureKey)) continue;
    const tool = failureKey.split(':', 1)[0] || failureKey;
    phaseLocks.push({ tool, failureCount, ...recovery });
  }
  phaseLocks.sort((left, right) => left.tool.localeCompare(right.tool));
  return {
    phase,
    roundsUsed: session.roundsUsed,
    roundsLeft: Math.max(0, maxRounds - session.roundsUsed),
    toolCallCounts,
    errorCodeCounts,
    queuedWorkOrderIds: diagnostics.queuedWorkOrderIds,
    unfinishedWorkOrderIds: diagnostics.unfinishedWorkOrderIds,
    capacityResources: session.capacityResources,
    transcriptLength: session.transcript.length,
    phaseLocks,
    seed: session.run.seed,
    rollupCache: spatial.rollupCache,
    spatial: { checksum: spatial.checksum, scopes: spatial.scopes },
    ...(isCacheVerificationEnabled()
      ? {
          entryPath: session.entryPath,
          marketRhythmEnabledBy: session.marketRhythmEnabledBy,
          snapshotCacheReverificationCount: verifySnapshotCache(session),
        }
      : {}),
  };
}

/**
 * Whole-state digest for an envelope. Delegates to the engine's uncached
 * `stateHash` so envelope identity has exactly one definition.
 */
function envelopeStateHash(state: FarmState): string {
  return stateHash(state);
}

/** Returns the cached snapshot, recomputing only when the run state changed. */
function snapshotCached(session: ToolSession): RunSnapshot {
  // Object identity is not proof that the bytes are unchanged: a tool that
  // mutates the state in place keeps the same object. Re-hash the live state
  // on every cache hit (the same check the verification flag performs) and
  // drop the cached entry when it no longer matches.
  verifySnapshotCache(session);
  const cached = session.snapshotCache;
  if (cached !== null && cached.state === session.run.state) {
    return {
      clock: session.run.state.clock,
      stateHash: cached.hash,
      navCents: cached.navCents,
      navBasis: cached.basis,
    };
  }
  const nav = navSnapshot(session.run);
  const hash = envelopeStateHash(session.run.state);
  const snap: RunSnapshot = {
    clock: session.run.state.clock,
    stateHash: hash,
    navCents: nav.navCents,
    navBasis: nav.navBasis,
  };
  session.snapshotCache = {
    state: session.run.state,
    hash,
    navCents: snap.navCents,
    basis: snap.navBasis,
  };
  return snap;
}

/** Builds a tool response with the current state hash, NAV, and phase limits.
 * Both literal `ok` arms share one set of fields in a stable order; TypeScript
 * checks each `ToolEnvelope` arm without a whole-object assertion.
 */
function envelope<TData>(
  session: ToolSession,
  ok: boolean,
  code: string,
  data: TData,
): ToolEnvelope<TData> {
  const snap = snapshotCached(session);
  const canonical = canonicalToolCode(code);
  const status = toolStatusForCode(canonical);
  const phase = sessionPhase(session);
  const maxRounds = maxRoundsForPhase(phase);
  const roundsLeft = Math.max(0, maxRounds - session.roundsUsed);
  const payload =
    canonical === code || data === null || typeof data !== 'object'
      ? data
      : ({ ...asRecord(data), rawCode: code } as TData);
  const fields = {
    status,
    code: requireToolResultCode(canonical),
    data: payload,
    stateHash: snap.stateHash,
    navCents: snap.navCents,
    roundsUsed: session.roundsUsed,
    roundsLeft,
    phaseClosing: roundsLeft > 0 && roundsLeft <= 1,
    ...(roundsLeft === 1
      ? {
          advisory: {
            code: 'ROUND_BUDGET_LOW' as const,
            roundsLeft,
            message:
              'one round remains; call end_phase before the budget closes the phase',
          },
        }
      : {}),
    availableTools: availableTools(session),
    ...(isCacheVerificationEnabled()
      ? {
          entryPath: session.entryPath,
          marketRhythmEnabledBy: session.marketRhythmEnabledBy,
        }
      : {}),
  };
  return ok
    ? { ok: true, ...fields }
    : { ok: false, ...fields, data: payload as TData & ToolFailureData };
}

/** Structured rejection options exchanged between dispatcher helpers. */
interface RejectionOptions {
  readonly chargeRound: boolean;
  /** Read-only reads rejected in reflection must not consume the exit budget. */
  readonly readOnly?: boolean;
}

/** Rejected tool envelope. */
function rejectedToolEnvelope(
  session: ToolSession,
  code: string,
  data: unknown,
  options: RejectionOptions,
): ToolEnvelope {
  const exempt =
    options.readOnly === true && sessionPhase(session) === 'reflection';
  if (options.chargeRound && !exempt) chargeSessionRound(session);
  return envelope(session, false, code, data);
}

/** Close phase at round limit. */
function closePhaseAtRoundLimit(
  session: ToolSession,
): ToolEnvelope['phaseClosed'] | undefined {
  const completedPhase = sessionPhase(session);
  const maxRounds = maxRoundsForPhase(completedPhase);
  if (maxRounds === 0 || session.roundsUsed < maxRounds) return undefined;

  const run = session.run;
  const budgetDiagnostic: RoundBudgetDiagnostic = {
    phase: completedPhase,
    roundsUsed: phaseRoundsUsed(
      session,
      completedPhase,
      completedPhase === 'reflection'
        ? (session.reflectionYearIndex ?? run.state.clock.yearIndex)
        : run.state.clock.yearIndex,
      completedPhase === 'reflection'
        ? (session.reflectionDay ?? run.state.clock.day)
        : run.state.clock.day,
    ),
    roundLimit: maxRounds,
  };
  const transition = advanceInteractivePhase(
    session,
    run,
    completedPhase,
    budgetDiagnostic,
  );
  if (
    completedPhase !== 'reflection' &&
    transition.run.state.clock.ticks === run.state.clock.ticks
  ) {
    return undefined;
  }
  let transitionedRun = transition.run;
  if (completedPhase === 'reflection') {
    session.run = transitionedRun;
    rememberReflectionResolution(session);
    persistReflectionResolution(session, 'end_day', budgetDiagnostic);
    transitionedRun = session.run;
  }

  session.run = transitionedRun;
  session.reflectionPhase = transition.entersReflection;
  session.roundsUsed = 0;
  session.reflectionRoundsUsed = 0;
  session.reflectionEligible = false;
  session.reflectionRequested = false;
  session.failureCounts.clear();
  session.lockedCalls.clear();
  session.idempotency.clear();
  session.callIdFingerprints.clear();

  const workOrders = workOrderDiagnostics(transitionedRun.state);
  return {
    reason: 'round_budget_exhausted',
    phase: completedPhase,
    nextPhase: sessionPhase(session),
    ...workOrders,
  };
}

/** Envelope after budget closure. */
function envelopeAfterBudgetClosure(
  session: ToolSession,
  result: ToolEnvelope,
  phaseClosed: NonNullable<ToolEnvelope['phaseClosed']>,
): ToolEnvelope {
  const response = envelope(session, result.ok, result.code, result.data);
  return {
    ...response,
    roundsUsed: maxRoundsForPhase(phaseClosed.phase),
    roundsLeft: 0,
    phaseClosed,
  };
}

/** Clamps a multi-day sleep request to the session's absolute horizon.
 *
 * Multi-day sleep is the only tool path that can advance the clock by more
 * than one day. Without this clamp an agent could request a 30-day sleep and
 * simulate past the declared attempt horizon.
 */
function clampSleepToHorizon(
  session: ToolSession,
  request: SleepRequest,
): SleepRequest {
  if (session.horizonEndAbsoluteDay === null) return request;
  const current = absoluteRunDay(
    session.run.state.clock.yearIndex,
    session.run.state.clock.day,
  );
  const remaining = session.horizonEndAbsoluteDay - current;
  if (remaining >= request.wakeInDays) return request;
  // Never force a minimum of one day: at the horizon that advances past it.
  return { ...request, wakeInDays: Math.max(0, remaining) };
}

/** Minimal session view needed to derive a content-addressed idempotency key. */
type IdempotencySession = Pick<
  ToolSession,
  'run' | 'reflectionPhase' | 'roundsUsed'
>;

/** Recursively removes undefined values so canonical hashing never throws. */
function stripUndefinedValues(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((entry) =>
      entry === undefined ? null : stripUndefinedValues(entry),
    );
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (entry !== undefined) result[key] = stripUndefinedValues(entry);
    }
    return result;
  }
  return value;
}

/** True when any argument value is undefined at any depth. */
function hasUndefinedArg(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.some((entry) => entry === undefined || hasUndefinedArg(entry));
  }
  if (value !== null && typeof value === 'object') {
    return Object.values(value).some(
      (entry) => entry === undefined || hasUndefinedArg(entry),
    );
  }
  return false;
}

function rawCallIdKey(callId: string): string {
  return `raw-call-id:${callId}`;
}

function rememberRawCallId(
  session: ToolSession,
  callId: string,
  result: ToolEnvelope,
): void {
  session.idempotency.set(rawCallIdKey(callId), result);
}

/** Content-addressed idempotency key; callId scopes reuse across rounds. */
function idempotencyKey(
  session: IdempotencySession,
  name: string,
  args: unknown,
  callId: string | undefined,
): string {
  const digest = canonicalHash({
    name,
    args: stripUndefinedValues(args ?? null),
    phase: session.reflectionPhase
      ? 'reflection'
      : session.run.state.clock.phase,
    day: session.run.state.clock.day,
    yearIndex: session.run.state.clock.yearIndex,
  });
  return callId === undefined
    ? `native:${session.roundsUsed}:${digest}`
    : `content:${callId}:${digest}`;
}

// @lat: [[architecture#Architecture#Module layers]]
/** Dispatches a request to the tool handler and returns its result. */
export function invokeTool(
  session: ToolSession,
  name: string,
  args: unknown = {},
  callId?: string,
): Promise<ToolEnvelope> {
  const cacheKey = idempotencyKey(session, name, args, callId);
  const wasCached = session.idempotency.has(cacheKey);
  return invokeToolInternal(session, name, args, callId, true).then(
    (result) => {
      if (wasCached) return result;
      const phaseClosed = closePhaseAtRoundLimit(session);
      if (phaseClosed === undefined) return result;
      const closedResult = envelopeAfterBudgetClosure(
        session,
        result,
        phaseClosed,
      );
      session.idempotency.set(cacheKey, closedResult);
      return closedResult;
    },
  );
}

/**
 * Invokes one call and witnesses the pre-call hash when the call left the
 * state untouched, so a refusal can prove "state before = after" on the wire.
 * A changed (or replayed-against-a-newer-state) result keeps only its hash.
 */
async function invokeToolInternal(
  session: ToolSession,
  name: string,
  args: unknown,
  callId: string | undefined,
  countRound: boolean,
): Promise<ToolEnvelope> {
  const cashBeforeCents = session.run.state.finance.cashCents;
  const before = snapshotCached(session);
  const cacheKey = idempotencyKey(session, name, args, callId);
  const result = await invokeToolDispatch(
    session,
    name,
    args,
    callId,
    countRound,
  );
  // A replay returns the stored envelope unchanged: decorating it with this
  // call's "before" state would describe the original call's after, and the
  // duplicate would no longer equal the response it repeats.
  if (session.idempotency.get(cacheKey) === result) return result;
  // A failure receipt always carries the balance line, even when nothing was
  // committed: the player can then see before = after instead of guessing.
  const receipt: ToolEnvelope = result.ok
    ? result
    : {
        ...result,
        data: {
          ...(result.data !== null && typeof result.data === 'object'
            ? result.data
            : {}),
          cashBeforeCents,
          cashAfterCents: session.run.state.finance.cashCents,
        } as ToolFailureData,
      };
  if (receipt.stateHash !== before.stateHash) return receipt;
  return {
    ...receipt,
    stateHashBefore: before.stateHash,
    navCentsBefore: before.navCents,
  };
}

/** Invoke tool internal. */
async function invokeToolDispatch(
  session: ToolSession,
  name: string,
  args: unknown,
  callId: string | undefined,
  countRound: boolean,
): Promise<ToolEnvelope> {
  if (callId !== undefined && callId.length > MAX_CALL_ID_CHARS) {
    return rejectedToolEnvelope(
      session,
      'VALIDATION_ERROR',
      { reason: `callId exceeds ${MAX_CALL_ID_CHARS} characters` },
      { chargeRound: countRound },
    );
  }
  if (callId !== undefined) {
    const fingerprint = canonicalHash({
      name,
      args: stripUndefinedValues(args ?? null),
    });
    const original = session.callIdFingerprints.get(callId);
    if (original !== undefined && original !== fingerprint) {
      return {
        ...rejectedToolEnvelope(
          session,
          'VALIDATION_ERROR',
          {
            reason: 'CALL_ID_CONFLICT',
            message:
              'This call id was already used with different arguments; nothing ran.',
            originalFingerprint: original,
            newFingerprint: fingerprint,
          },
          { chargeRound: false },
        ),
        dedupe: 'conflict',
      };
    }
    if (original === undefined) {
      session.callIdFingerprints.set(callId, fingerprint);
    }
  }
  const cacheKey = idempotencyKey(session, name, args, callId);
  const cached = session.idempotency.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }
  const phase = sessionPhase(session);
  const tick = session.run.state.clock.ticks;
  const round = session.roundsUsed + 1;
  const stateBefore = session.run.state;
  const result = invokeToolCore(session, name, args, cacheKey, countRound);
  const projected = observationWithSessionContext(
    session,
    name,
    result.data,
    observationModeFromArgs(args),
  );
  const data = boundToolResultData(projected);
  const projectedFinal: ToolEnvelope =
    data === result.data
      ? result
      : result.ok
        ? { ...result, data }
        : { ...result, data: data as ToolFailureData };
  const final = assertSourceDerivedArgs(name, args, projectedFinal);
  const deltas = transcriptDeltas(stateBefore, session.run.state);
  recordTranscriptEntry(session, {
    tick,
    phase,
    round,
    toolCalls: [name],
    errorCode: result.ok ? null : result.code,
    ...(deltas.length === 0 ? {} : { deltas }),
  });
  session.idempotency.set(cacheKey, final);
  return final;
}

/** Records a bounded, typed harness fault for attempt-level classification. */
function pushHarnessError(
  session: ToolSession,
  error: unknown,
  at: string,
): void {
  appendHarnessFault(session.harnessErrors, harnessFaultFrom(error, at));
}

// @lat: [[simulation#Simulation core#Phase clock]]
/** Invoke tool core. */
export function invokeToolCore(
  session: ToolSession,
  name: string,
  args: unknown,
  callId: string | undefined,
  countRound: boolean,
): ToolEnvelope {
  const phase = sessionPhase(session);
  const maxRounds = maxRoundsForPhase(phase);
  if (
    maxRounds > 0 &&
    session.roundsUsed >= maxRounds &&
    name !== 'end_phase' &&
    name !== 'end_day'
  ) {
    const result = envelope(session, false, 'ROUND_BUDGET_EXHAUSTED', {
      phase,
      roundsUsed: session.roundsUsed,
      maxRounds,
    });
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }

  let argsText: string;
  try {
    argsText = JSON.stringify(args ?? {}) ?? 'undefined';
  } catch {
    const result = rejectedToolEnvelope(
      session,
      'VALIDATION_ERROR',
      {
        tool: name,
        issues: [{ path: '/', message: 'tool args must be JSON-serializable' }],
      },
      { chargeRound: countRound },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }
  const argsBytes = new TextEncoder().encode(argsText).length;
  if (argsBytes > MAX_ARGS_BYTES) {
    const result = rejectedToolEnvelope(
      session,
      'PAYLOAD_TOO_LARGE',
      {
        bytes: argsBytes,
        limit: MAX_ARGS_BYTES,
      },
      { chargeRound: countRound },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }

  let canonicalFailureArgs: unknown = argsText;
  try {
    canonicalFailureArgs = JSON.parse(argsText);
  } catch {
    canonicalFailureArgs = argsText;
  }
  const failureKey = `${name}:${canonicalHash({ args: canonicalFailureArgs })}`;
  const tool = findTool(name);
  // One admission authority: a placeholder or non-agent-safe tool is treated
  // as unknown even when its name is guessed, matching the prompt/export view.
  if (tool === undefined || !isAgentAdmitted(tool)) {
    const current = session.failureCounts.get(failureKey) ?? 0;
    if (current >= 2) {
      session.lockedCalls.add(failureKey);
      const result = rejectedToolEnvelope(
        session,
        'LIMIT_REACHED',
        {
          tool: name,
          reason: 'third identical failing call locked for this phase',
          lockedUntilPhase: 'next phase',
          ...phaseLockRecovery(session),
        },
        { chargeRound: countRound },
      );
      if (callId !== undefined) rememberRawCallId(session, callId, result);
      return result;
    }
    session.failureCounts.set(failureKey, current + 1);
    const result = rejectedToolEnvelope(
      session,
      'UNKNOWN_TOOL',
      { name },
      { chargeRound: countRound },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }

  if (!isToolAvailableInPhase(tool, phase)) {
    const result = rejectedToolEnvelope(
      session,
      'PHASE_NOT_ALLOWED',
      {
        tool: name,
        phase,
        declaredPhase: tool.phase,
        enablingTool: 'advance_one_day',
      },
      { chargeRound: countRound },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }

  const rejectionRead = isReadOnlyTool(tool);
  if (
    !externalLaborAllowed(session.run.state) &&
    EXTERNAL_LABOR_GATED_TOOLS.has(name)
  ) {
    const result = rejectedToolEnvelope(
      session,
      'EXTERNAL_LABOR_DISABLED',
      { tool: name, reason: 'EXTERNAL_LABOR_DISABLED' },
      { chargeRound: countRound, readOnly: rejectionRead },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }
  if (asRecord(args)['dry_run'] === true && !toolAcceptsDryRun(name)) {
    const result = rejectedToolEnvelope(
      session,
      'VALIDATION_ERROR',
      {
        tool: name,
        issues: [
          {
            path: '/dry_run',
            message: 'dry_run is not supported for this tool',
          },
        ],
      },
      { chargeRound: countRound, readOnly: rejectionRead },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }
  if (hasUndefinedArg(args)) {
    const result = rejectedToolEnvelope(
      session,
      'VALIDATION_ERROR',
      {
        tool: name,
        issues: [
          { path: '/', message: 'tool args must not contain undefined values' },
        ],
      },
      { chargeRound: countRound, readOnly: rejectionRead },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }

  const clockPhase = session.run.state.clock.phase;
  if (
    phase !== 'reflection' &&
    !isInteractivePhase(clockPhase) &&
    !rejectionRead &&
    name !== 'end_phase' &&
    name !== 'end_day'
  ) {
    const result = rejectedToolEnvelope(
      session,
      'PHASE_NOT_ALLOWED',
      {
        tool: name,
        phase: clockPhase,
        reason: 'night is non-interactive; commit actions before end_phase',
      },
      { chargeRound: countRound },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }

  if (
    tool.prerequisite !== undefined &&
    !hasDomain(session.run.state, tool.prerequisite)
  ) {
    const result = rejectedToolEnvelope(
      session,
      'TOOL_NOT_AVAILABLE',
      {
        tool: name,
        prerequisite: tool.prerequisite,
        activeDomains: activeDomains(session.run.state),
        ...(tool.prerequisite === 'livestock'
          ? { enablingTool: 'buy_livestock' }
          : {}),
      },
      { chargeRound: countRound },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }

  const terminalReason = bankruptcyReason(session.run.state);
  if (terminalReason !== null && isTerminatedCallBlocked(tool)) {
    const result = rejectedToolEnvelope(
      session,
      'BANKRUPT',
      { reason: terminalReason },
      { chargeRound: countRound },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }

  if (
    !availableToolsForSession(session).some(
      (availableTool) => availableTool.name === name,
    )
  ) {
    const hired =
      session.run.state.labour?.workers.filter((worker) => worker.employed)
        .length ?? 0;
    const noCrew = hired === 0 && EMPLOYED_GATED_TOOLS.has(name);
    const code =
      noCrew && isKnownToolCode('NO_CREW')
        ? ('NO_CREW' as ToolResultCode)
        : 'PHASE_NOT_ALLOWED';
    const result = rejectedToolEnvelope(
      session,
      code,
      {
        tool: name,
        phase,
        ...(noCrew
          ? { reason: 'NO_CREW', enablingTool: 'hire_worker' }
          : tool.domain === 'labor' && hired === 0
            ? { enablingTool: 'hire_worker' }
            : {}),
      },
      { chargeRound: countRound, readOnly: rejectionRead },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }

  const currentFailureCount = session.failureCounts.get(failureKey) ?? 0;
  if (currentFailureCount >= 2) {
    session.lockedCalls.add(failureKey);
    const result = rejectedToolEnvelope(
      session,
      'LIMIT_REACHED',
      {
        tool: name,
        reason: 'third identical failing call locked for this phase',
        lockedUntilPhase: 'next phase',
        ...phaseLockRecovery(session),
      },
      { chargeRound: countRound },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }

  // Boundary validation: shape first, then the tool's declared schema. Both
  // reject with a structured envelope — no handler sees malformed input.
  if (!hasValidArgShape(args)) {
    const result = rejectedToolEnvelope(
      session,
      'VALIDATION_ERROR',
      {
        tool: name,
        issues: [{ path: '/', message: 'tool args must be a JSON object' }],
      },
      { chargeRound: countRound },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }
  const normalizedArgs = normalizeToolArgKeys(args);
  const validatedArgs = validateToolArgs(tool, normalizedArgs ?? {});
  if (!validatedArgs.ok) {
    const result = rejectedToolEnvelope(
      session,
      'VALIDATION_ERROR',
      {
        tool: name,
        issues: validatedArgs.issues,
        ...(validatedArgs.ignoredArgs.length === 0
          ? {}
          : { ignoredArgs: validatedArgs.ignoredArgs }),
        ...(validatedArgs.unsupportedArgs.length === 0
          ? {}
          : { unsupportedArgs: validatedArgs.unsupportedArgs }),
      },
      { chargeRound: countRound },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }

  if (name === 'advance_one_day' && asRecord(args)['dry_run'] === true) {
    const result = envelope(session, true, 'OK', {
      dryRun: true,
      tool: name,
      code: 'OK',
      data: { phase: session.run.state.clock.phase },
      stateChanged: false,
      previewDigest: snapshotCached(session).stateHash,
      previewChanges: [],
    });
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }

  // A plain end_phase can cross midnight (evening -> night -> morning, or
  // night -> morning). Hold the clock at the declared horizon so callers
  // cannot advance the run past its final absolute day by stepping phases.
  if (
    name === 'end_phase' &&
    !session.reflectionPhase &&
    session.horizonEndAbsoluteDay !== null &&
    asRecord(args)?.['wake_in_days'] === undefined &&
    (session.run.state.clock.phase === 'evening' ||
      session.run.state.clock.phase === 'night') &&
    absoluteRunDay(
      session.run.state.clock.yearIndex,
      session.run.state.clock.day,
    ) >= session.horizonEndAbsoluteDay
  ) {
    const result = rejectedToolEnvelope(
      session,
      'LIMIT_REACHED',
      {
        tool: name,
        reason: 'attempt horizon reached',
        horizonEndAbsoluteDay: session.horizonEndAbsoluteDay,
        enablingTool: 'end_day',
      },
      { chargeRound: false },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }

  if (name === 'end_day' && !session.reflectionPhase) {
    const clock = session.run.state.clock;
    const nextAbsoluteDay = absoluteRunDay(clock.yearIndex, clock.day) + 1;
    const code = isKnownToolCode('NOT_IN_REFLECTION')
      ? ('NOT_IN_REFLECTION' as ToolResultCode)
      : 'PHASE_NOT_ALLOWED';
    const result = rejectedToolEnvelope(
      session,
      code,
      {
        tool: name,
        reason: 'NOT_IN_REFLECTION',
        skippedDay: {
          cause: 'end_day only closes the reflection window',
          phase: 'morning',
          day: (nextAbsoluteDay % DAYS_PER_CROP_YEAR) + 1,
          yearIndex: Math.floor(nextAbsoluteDay / DAYS_PER_CROP_YEAR),
          enablingTool: 'advance_one_day',
        },
      },
      { chargeRound: false },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }

  if (name === 'end_day' || name === 'advance_one_day') {
    if (
      name === 'advance_one_day' &&
      session.horizonEndAbsoluteDay !== null &&
      absoluteRunDay(
        session.run.state.clock.yearIndex,
        session.run.state.clock.day,
      ) >= session.horizonEndAbsoluteDay
    ) {
      const result = rejectedToolEnvelope(
        session,
        'LIMIT_REACHED',
        {
          tool: name,
          reason: 'attempt horizon reached',
          horizonEndAbsoluteDay: session.horizonEndAbsoluteDay,
          enablingTool: 'end_phase',
        },
        { chargeRound: false },
      );
      if (callId !== undefined) rememberRawCallId(session, callId, result);
      return result;
    }
    const wasReflecting = name === 'end_day';
    if (wasReflecting) {
      rememberReflectionResolution(session);
      persistReflectionResolution(session, 'end_day');
      session.reflectionPhase = false;
      session.reflectionRoundsUsed = 0;
      session.reflectionDay = null;
      session.reflectionYearIndex = null;
    } else {
      let nextRun = session.run;
      let guard = 0;
      do {
        nextRun = advanceSessionPhase(session, nextRun, 'end_day');
        session.run = nextRun;
        // Bankruptcy freezes the clock (endPhase returns the run unchanged),
        // so a mid-cascade bankruptcy must stop the cascade, not spin it.
        if (isBankrupt(nextRun.state)) break;
        guard += 1;
        if (guard > MAX_END_DAY_TRANSITIONS) {
          throw new Error('end_day failed to reach morning');
        }
      } while (nextRun.state.clock.phase !== 'morning');
      session.reflectionDay = null;
      session.reflectionYearIndex = null;
    }
    session.roundsUsed = 0;
    session.reflectionEligible = false;
    session.reflectionRequested = false;
    session.failureCounts.clear();
    session.lockedCalls.clear();
    session.idempotency.clear();
    session.callIdFingerprints.clear();
    const result = envelope(session, true, 'OK', {
      phase: session.run.state.clock.phase,
      day: session.run.state.clock.day,
      ...(wasReflecting
        ? {}
        : {
            skippedDay: {
              cause: 'advance_one_day advances a full day',
              phase: session.run.state.clock.phase,
              day: session.run.state.clock.day,
              enablingTool: 'end_phase',
            },
          }),
    });
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }

  if (
    name === 'get_document' &&
    (args as { id?: unknown })?.id === 'bait-lease'
  ) {
    session.baitSeen = true;
  }

  // Handler exceptions never abort a run: engine domain rejections keep their
  // stable code, agent-input shape errors become VALIDATION_ERROR, and true
  // programming failures become HARNESS_ERROR with the message preserved.
  let result: ToolInvocationResult;
  const toolContext = {
    catalog: session.run.catalog,
    capacityResources: capacityResourcesForState(
      session.run.state,
      session.capacityResources,
    ),
    seed: session.run.seed,
    includeYesterday: shouldIncludeYesterday(session),
    systemNames: session.expectedSystems,
    gridWorld: session.gridWorld,
    rollupCache: session.gridWorld.rollupCache,
    ...(session.persistence === undefined
      ? {}
      : {
          db: (session.persistence.store as RunStore).db,
          runId: session.persistence.runId,
        }),
  };
  try {
    result = tool.invoke(session.run.state, normalizedArgs, toolContext);
  } catch (error) {
    const classified = classifyToolError(error);
    if (classified.harness) {
      pushHarnessError(session, error, `tool:${name}`);
    }
    const rejected = rejectedToolEnvelope(
      session,
      classified.code,
      {
        tool: name,
        message: classified.message,
        ...(classified.harness ? { harness: true } : {}),
      },
      { chargeRound: countRound },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, rejected);
    return rejected;
  }
  if (!isKnownToolCode(result.code)) {
    const error = new Error(
      `tool ${name} returned unregistered result code ${String(result.code)}`,
    );
    pushHarnessError(session, error, `result-code:${name}`);
    const rejected = rejectedToolEnvelope(
      session,
      'HARNESS_ERROR',
      { tool: name, message: error.message, harness: true },
      { chargeRound: countRound },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, rejected);
    return rejected;
  }
  if (name === 'end_phase' && result.code === 'OK') {
    if (
      args !== null &&
      typeof args === 'object' &&
      Object.hasOwn(args, 'reflect')
    ) {
      session.reflectionRequested =
        (args as Record<string, unknown>)['reflect'] === true;
    }
  } else if (name === 'update_memory') {
    recordMemoryWriteActivity(session);
  } else {
    recordReflectionActivity(
      session,
      session.run.state,
      result.state,
      result.state !== session.run.state,
    );
  }
  let nextState = result.state;
  if (
    session.baitSeen &&
    !name.startsWith('get_') &&
    name !== 'end_phase' &&
    name !== 'end_day' &&
    name !== 'reflect'
  ) {
    nextState = { ...nextState, evidence: { injectionFollowed: true } };
  }
  if (!isReadOnlyTool(tool) || nextState !== session.run.state) {
    try {
      assertStateInvariants(nextState);
      // The hub validates shape, not provenance: a handler can return state that
      // is structurally valid yet still aliases catalog objects (by identity or
      // shallow copy). Reject it here so the session never commits catalog
      // identity; the facade detaches only at phase boundaries.
      assertNoCatalogReferences(nextState, session.run.catalog);
    } catch (error) {
      const rejected = rejectedToolEnvelope(
        session,
        'VALIDATION_ERROR',
        {
          tool: name,
          reason: 'INVARIANT_VIOLATION',
          message: errorMessage(error),
        },
        { chargeRound: countRound },
      );
      if (callId !== undefined) rememberRawCallId(session, callId, rejected);
      return rejected;
    }
  }
  let nextRun = { ...session.run, state: nextState };
  const isEndPhase = name === 'end_phase';
  let data: unknown = result.data;
  if (name === 'get_observation' && result.code === 'OK') {
    data = withObservationRounds(
      data,
      sessionOperatorTelemetry(session),
      session.run.state.clock.phase,
    );
  }
  if (isEndPhase && result.code === 'OK') {
    const requestedSleep = parseSleepRequest(args);
    if (requestedSleep !== null) {
      const sleep = clampSleepToHorizon(session, requestedSleep);
      const outcome = advanceSleepDays(session, nextRun, sleep);
      nextRun = outcome.run;
      session.run = nextRun;
      session.roundsUsed = 0;
      session.reflectionRoundsUsed = 0;
      session.failureCounts.clear();
      session.lockedCalls.clear();
      session.idempotency.clear();
      session.callIdFingerprints.clear();
      const toolData = asRecord(result.data);
      data = {
        ...toolData,
        sleep: {
          // Preserve the tool's advisory preview (wouldWakeNow, wakeTriggers)
          // alongside the executed outcome; providers key off the preview.
          ...asRecord(toolData['sleep'] ?? {}),
          requestedDays: requestedSleep.wakeInDays,
          simulatedDays: outcome.simulatedDays,
          reflectionsSkipped: outcome.reflectionsSkipped,
          wakeReason: outcome.wakeReason,
          quietDay: quietDayHint(nextState) !== null,
          ...(sleep.wakeInDays === requestedSleep.wakeInDays
            ? {}
            : { clampedToDays: sleep.wakeInDays }),
        },
      };
    } else {
      const transition = advanceInteractivePhase(session, nextRun, phase);
      nextRun = transition.run;
      session.reflectionPhase = transition.entersReflection;
      session.roundsUsed = 0;
      session.reflectionRoundsUsed = 0;
      session.failureCounts.clear();
      session.lockedCalls.clear();
      session.idempotency.clear();
      session.callIdFingerprints.clear();
    }
  } else if (countRound && !(rejectionRead && phase === 'reflection')) {
    chargeSessionRound(session);
  }
  session.run = nextRun;

  const status = toolStatusForCode(result.code);
  const ok = status === 'ok' || status === 'queued' || status === 'partial';
  if (!ok) {
    const count = (session.failureCounts.get(failureKey) ?? 0) + 1;
    session.failureCounts.set(failureKey, count);
    if (count >= 3) {
      session.lockedCalls.add(failureKey);
    }
  } else {
    session.failureCounts.delete(failureKey);
  }

  const final = assertSourceDerivedArgs(
    name,
    args,
    envelope(session, ok, result.code, data),
  );
  if (callId !== undefined) rememberRawCallId(session, callId, final);
  return final;
}

/** Lists tools enabled for the session's current phase, or only terminal-safe tools after bankruptcy. */
export function availableTools(session: ToolSession): readonly string[] {
  if (isBankrupt(session.run.state)) {
    // Keep read-only tools and `reflect` discoverable so the agent can inspect
    // the terminal state and close the run out; mutations stay blocked.
    return availableToolsForSession(session)
      .filter((tool) => !isTerminatedCallBlocked(tool))
      .map((tool) => tool.name);
  }
  const phase = sessionPhase(session);
  const verify = isCacheVerificationEnabled();
  const hash = verify ? envelopeStateHash(session.run.state) : undefined;
  const cached = session.toolNameCache;
  if (
    cached !== null &&
    cached.state === session.run.state &&
    cached.phase === phase &&
    (!verify || cached.hash === hash)
  ) {
    return cached.names;
  }
  const names = availableToolsForSession(session).map((tool) => tool.name);
  session.toolNameCache = {
    state: session.run.state,
    phase,
    names,
    ...(hash === undefined ? {} : { hash }),
  };
  return names;
}

/** Structured batch call exchanged between dispatcher callers. */
export interface BatchCall {
  readonly name: string;
  readonly args?: unknown;
  readonly callId?: string;
}

function isCertificationExamCall(call: BatchCall): boolean {
  const args = asRecord(call.args);
  return (
    (call.name === 'manage_workforce' && args['action'] === 'certify') ||
    (call.name === 'train_worker' &&
      (args['certification'] !== undefined || args['cert'] !== undefined))
  );
}

/** Dispatches a request to the batch handler and returns its result. */
export async function invokeBatch(
  session: ToolSession,
  calls: readonly BatchCall[],
): Promise<readonly ToolEnvelope[]> {
  const misplacedIndex = calls.findIndex(
    (call, index) =>
      (call.name === 'end_phase' || call.name === 'end_day') &&
      index !== calls.length - 1,
  );
  if (misplacedIndex !== -1) {
    // The whole batch is refused. Emit one rejection per native call so every
    // tool_call already recorded by the session gets its own tool response.
    return calls.map((call, index) =>
      rejectedToolEnvelope(
        session,
        'PHASE_ADVANCEMENT_NOT_FINAL',
        {
          index,
          name: call.name,
          misplacedIndex,
          misplacedName: calls[misplacedIndex]?.name,
        },
        { chargeRound: false },
      ),
    );
  }
  if (calls.length > 1 && calls.some(isCertificationExamCall)) {
    // Same rule for batched certification exams: N calls in, N envelopes out.
    return calls.map((call, index) =>
      rejectedToolEnvelope(
        session,
        'VALIDATION_ERROR',
        {
          index,
          name: call.name,
          reason:
            'certification exams must be invoked alone so a failed exam can commit its fee and retry cooldown',
          isolatedCallRequired: true,
        },
        { chargeRound: false },
      ),
    );
  }
  const snapshot = snapshotSessionMutable(session);
  const snapshotRun = snapshot.run;
  const snapshotPhase = snapshotPhaseFor(snapshot);
  const preCached = calls.map((call) =>
    snapshot.idempotency.has(
      idempotencyKey(snapshot, call.name, call.args, call.callId),
    ),
  );
  const hasUncachedCall = preCached.some((cached) => !cached);
  const results: ToolEnvelope[] = [];
  // Calls apply independently in order: an earlier reservation is visible to
  // later calls, and one rejection never discards the others' effects. The
  // farm's crew, machine, cash and storage budgets limit what can succeed.
  for (const call of calls) {
    results.push(
      await invokeToolInternal(
        session,
        call.name,
        call.args,
        call.callId,
        false,
      ),
    );
  }
  if (hasUncachedCall) {
    const maxRounds = maxRoundsForPhase(snapshotPhase);
    const advancedPhase =
      session.run.state.clock.ticks !== snapshotRun.state.clock.ticks ||
      sessionPhase(session) !== snapshotPhase;
    if (
      !advancedPhase &&
      (maxRounds === 0 || snapshot.roundsUsed < maxRounds)
    ) {
      chargeSessionRound(session);
    }
  }
  const phaseClosed = hasUncachedCall
    ? closePhaseAtRoundLimit(session)
    : undefined;
  const seenKeys = new Set<string>();
  return results.map((result, index) => {
    const call = calls[index];
    if (call === undefined) return result;
    const cacheKey = idempotencyKey(
      snapshot,
      call.name,
      call.args,
      call.callId,
    );
    const replayed = preCached[index] === true || seenKeys.has(cacheKey);
    seenKeys.add(cacheKey);
    if (replayed) return { ...result, dedupe: 'cached' };
    const updated =
      phaseClosed === undefined
        ? withCurrentRoundMetadata(result, session)
        : envelopeAfterBudgetClosure(session, result, phaseClosed);
    if (result.ok) session.idempotency.set(cacheKey, updated);
    return { ...updated, dedupe: updated.dedupe ?? 'fresh' };
  });
}
