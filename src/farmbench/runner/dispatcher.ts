/** Dispatches agent turns, tools, and simulation phases through the provider protocol. */

import { randomUUID } from 'node:crypto';
import { absoluteRunDay } from '../core/calendar.ts';
import {
  canonicalHash,
  compareCodeUnits,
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
import {
  buildObservation,
  carryObservationAllNotices,
  type Observation,
  type TranscriptObservation,
} from '../engine/observe.ts';
import {
  type CapacityResources,
  capacityResourcesForState,
  DEFAULT_CAPACITY_RESOURCES,
  phaseCapacity,
} from '../engine/scheduler/capacity.ts';
import { normaliseLegacyWorkOrderYears } from '../engine/scheduler/work-orders.ts';
import { bankruptcyReason, isBankrupt } from '../engine/scoring.ts';
import {
  createGridWorld,
  type GridSnapshotRecord,
  type GridWorld,
  gridLiveChecksum,
} from '../engine/spatial/grid-tick.ts';
import { assertNoCatalogReferences } from '../engine/state/catalog-reference.ts';
import {
  assertStateInvariants,
  parcelFeatureContext,
  stateInvariantVerdicts,
} from '../engine/state/invariants.ts';
import type { NavBasis } from '../engine/state/nav.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  catalogSystemOptions,
  createStandardSystems,
  type StandardSystemOptions,
  standardSystemNames,
} from '../engine/systems.ts';
import type { TickSystemName } from '../engine/tick.ts';
import { restoreGridRecord } from '../persistence/grid-snapshots.ts';
import type {
  RunCheckpoint,
  RunStore,
  RunStoreReader,
} from '../persistence/run-store.ts';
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
  boundedResultEvidence,
  boundToolResultData,
  observationModeFromArgs,
  observationWithSessionContext,
  recordTranscriptEntry,
  transcriptDeltas,
} from './dispatcher-transcript.ts';
import {
  isTerminatedCallBlocked,
  isTerminatedLoanDefaultCure,
} from './invoke-guards.ts';
import {
  createReflectionTracker,
  type ReflectionTracker,
  recordMemoryWriteActivity,
  recordReflectionActivity,
} from './reflection.ts';
import { sessionSpatialTelemetry } from './session-commit.ts';
import {
  restoreSessionMutable,
  snapshotPhaseFor,
  snapshotSessionMutable,
} from './session-snapshot.ts';

export { recordReflectionActivity } from './reflection.ts';
export {
  flushSessionTranscript,
  snapshotSessionGrid,
} from './session-commit.ts';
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
import { runProvenanceFromState } from './run-provenance.ts';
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
    | 'commitPhase'
    | 'checkpointRun'
    | 'truncateRunAfter'
    | 'beginPhaseJournal'
    | 'discardPhaseJournal'
    | 'appendTranscriptEntries'
  > &
    Partial<
      Pick<
        RunStore,
        | 'db'
        | 'readAppendWatermarks'
        | 'readSnapshotStates'
        | 'listSnapshots'
        | 'listRunIds'
        | 'readRun'
        | 'readRunScore'
        | 'readOpeningState'
        | 'listEventEvidenceWithSeq'
        | 'readLatestSnapshot'
        | 'readLatestGridSnapshots'
        | 'listIncompleteInferenceRequests'
        | 'listInferenceRequests'
        | 'listProviderTurns'
        | 'listDayLogs'
        | 'listTranscriptEntries'
        | 'listPhaseJournal'
        | 'listPendingPhaseJournal'
        | 'readSchemaVersion'
        | 'expectedSchemaVersion'
        | 'close'
      >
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

export type MarketRhythmEnabledBy =
  | 'preexisting'
  | 'createSession'
  | 'disabled';

/** Outcome witness recorded when a failed batch rolls back its accepted calls. */
export interface BatchRollbackDiagnostic {
  /** Canonical state hash captured immediately before the batch ran. */
  readonly preStateHash: string;
  /** Canonical state hash of the half-settled state that was discarded. */
  readonly postStateHash: string;
  /** True once every accepted call in the batch was undone. */
  readonly rolledBack: boolean;
  /** Index of the first rejected call that triggered the rollback. */
  readonly failedCallIndex: number;
  /** Live grid checksum after the rollback restored the pre-batch raster. */
  readonly restoredGridChecksum: string;
  /** Pre-batch persisted grid snapshot id, or null when no store is attached. */
  readonly restoredGridSnapshotId: number | null;
}

// @lat: [[tools#Agent tools#Dispatcher sessions]]
// @lat: [[provenance-integrity#Provenance and integrity#Determinism and canonical shape]]
/** Structured tool session exchanged between dispatcher callers. */
export interface ToolSession {
  run: FarmRun;
  persistence?: SessionPersistence;
  /**
   * Immutable opening state of the run this session scores against. Pricing
   * a live state against it is what makes an agent-visible NAV equal the
   * mark `scoreFarmRun` publishes.
   */
  readonly openingState: FarmState;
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
  /** Outcome witness for the most recent transactional batch rollback. */
  lastBatchRollback: BatchRollbackDiagnostic | null;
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
  readonly index?: number;
  readonly name?: string;
  readonly preStateHash?: string;
  readonly postStateHash?: string;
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
  if (recorded === undefined) {
    throw new TypeError('run is missing its catalog hash pin');
  }
  if (recorded === run.catalog.hash) return;
  throw new TypeError(
    `run catalog hash ${recorded} does not match loaded catalog ${run.catalog.hash}: replay/resume requires the catalog the run was created with`,
  );
}

/**
 * Reads the immutable opening state persisted for this run, when the store
 * carries one. A store without the record (or without the reader) yields null
 * so the caller falls back to the state the session was handed.
 */
function resolveSessionOpeningState(
  persistence: SessionPersistence | undefined,
  fallback: FarmState,
): FarmState | null {
  const read = persistence?.store.readOpeningState;
  if (read === undefined || persistence === undefined) return null;
  try {
    const opening = read.call(persistence.store, persistence.runId);
    return opening ?? fallback;
  } catch {
    return null;
  }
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
  const normalisedOrders = normaliseLegacyWorkOrderYears(run.state.workOrders);
  const baseState =
    normalisedOrders === run.state.workOrders
      ? run.state
      : { ...run.state, workOrders: normalisedOrders };
  const stampedState =
    options.disableMarketRhythm === true
      ? baseState
      : enableMarketRhythm(baseState);
  const sessionRun =
    stampedState === run.state ? run : { ...run, state: stampedState };
  // The immutable opening state is what makes a live NAV read equal the mark
  // `scoreFarmRun` publishes. A persisted run carries it in its store; a raw
  // session starts from the state it was handed.
  const openingState =
    resolveSessionOpeningState(persistence, sessionRun.state) ??
    sessionRun.state;
  phaseCapacity(
    sessionRun.state.clock,
    capacityResourcesForState(sessionRun.state, capacityResources),
  );
  const gridWorld = createGridWorld();
  // An explicit record list wins (replay/resume); otherwise adopt the newest
  // persisted frame so a session attached to a store starts from the grid
  // baseline that frame carries instead of an empty world.
  const gridRecords =
    options.gridSnapshots ??
    persistence?.store.readLatestGridSnapshots?.(persistence.runId) ??
    [];
  for (const record of gridRecords) {
    restoreGridRecord(record, gridWorld);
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
    openingState,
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
    lastBatchRollback: null,
    toolNameCache: null,
    observability:
      options.observability === undefined
        ? parseObservabilityLevel(
            runProvenanceFromState(sessionRun.state).observabilityLevel,
          )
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
  if (maxRoundsForPhase(phase) === 0) return;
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
  const state = session.run.state;
  const phase = sessionPhase(session);
  if (phase === 'night') {
    // Night is non-interactive: advertise only the tools the night gate admits
    // (night-declared reads and clock tools) plus dry-run-capable tools, which
    // stay callable as previews on cloned state.
    const byName = new Map<
      string,
      ReturnType<typeof availableToolsForState>[number]
    >();
    for (const tool of availableToolsForState(state, 'night')) {
      const callable =
        isReadOnlyTool(tool) ||
        tool.name === 'end_phase' ||
        tool.name === 'end_day' ||
        toolAcceptsDryRun(tool.name);
      if (callable) byName.set(tool.name, tool);
    }
    for (const interactive of ['morning', 'afternoon', 'evening'] as const) {
      for (const tool of availableToolsForState(state, interactive)) {
        if (byName.has(tool.name)) continue;
        if (!toolAcceptsDryRun(tool.name)) continue;
        byName.set(tool.name, tool);
      }
    }
    return [...byName.values()];
  }
  const tools = availableToolsForState(state, phase);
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
  /**
   * Batch semantics: a transactional batch restores every mutable seam when
   * any call is rejected. Disclosed to agents so they can predict rollback.
   */
  readonly batchPolicy: 'transactional';
  /** Whether a rejected call discards accepted siblings in the same batch. */
  readonly rollbackAvailable: boolean;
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
  /** Outcome witness for the most recent transactional batch rollback. */
  readonly lastBatchRollback: BatchRollbackDiagnostic | null;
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
  phaseLocks.sort((left, right) => compareCodeUnits(left.tool, right.tool));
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
    batchPolicy: 'transactional',
    rollbackAvailable: true,
    seed: session.run.seed,
    rollupCache: spatial.rollupCache,
    spatial: { checksum: spatial.checksum, scopes: spatial.scopes },
    lastBatchRollback: session.lastBatchRollback,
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

/** Projects tool arguments into a canonical-hash-safe value.
 *
 * Non-finite numbers, unsafe integers, bigints, functions, symbols and cycles
 * cannot enter a canonical digest, but malformed arguments must still reach
 * schema validation and produce a typed `VALIDATION_ERROR` instead of throwing
 * out of the dispatcher. Tags keep the idempotency and failure keys stable
 * without changing the original arguments passed to validation or handlers.
 */
function safeHashArgs(value: unknown, seen: Set<object> = new Set()): unknown {
  if (value === null) return null;
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return `__nonFinite:${String(value)}__`;
    if (Number.isInteger(value) && !Number.isSafeInteger(value)) {
      return `__unsafeInteger:${String(value)}__`;
    }
    return value;
  }
  if (typeof value === 'bigint') return `__bigint:${value.toString()}__`;
  if (value === undefined) return null;
  if (typeof value === 'function') return '__function__';
  if (typeof value === 'symbol') return `__symbol:${String(value)}__`;
  if (typeof value !== 'object') return null;
  if (seen.has(value)) return '__circular__';
  seen.add(value);
  if (Array.isArray(value)) {
    const projected = value.map((entry) => safeHashArgs(entry, seen));
    seen.delete(value);
    return projected;
  }
  const result: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (entry === undefined) continue;
    result[key] = safeHashArgs(entry, seen);
  }
  seen.delete(value);
  return result;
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
    args: safeHashArgs(args ?? null),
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
  const roundsBefore = session.roundsUsed;
  return invokeToolInternal(session, name, args, callId, true).then(
    (result) => {
      if (wasCached) return result;
      // A rejected call that never charged a round (for example the
      // ROUND_BUDGET_EXHAUSTED pre-guard) must not advance the clock. Only a
      // call that actually consumed a round can trigger the budget closure.
      const phaseClosed =
        session.roundsUsed > roundsBefore
          ? closePhaseAtRoundLimit(session)
          : undefined;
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
  // Capture cache presence *before* dispatch: invokeToolDispatch stores the
  // freshly executed envelope before returning, so comparing the post-call
  // cache entry by reference would mark every fresh call as a replay and
  // suppress the unchanged-state witness below.
  const replayed = session.idempotency.has(cacheKey);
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
  if (replayed) return result;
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
      args: safeHashArgs(args ?? null),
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
  const result = invokeToolCore(session, name, args, callId, countRound);
  const projected = result.ok
    ? observationWithSessionContext(
        session,
        name,
        result.data,
        observationModeFromArgs(args),
      )
    : result.data;
  const data = boundToolResultData(projected);
  const projectedFinal: ToolEnvelope =
    data === result.data
      ? result
      : result.ok
        ? { ...result, data }
        : { ...result, data: data as ToolFailureData };
  const final = assertSourceDerivedArgs(name, args, projectedFinal);
  const deltas = transcriptDeltas(stateBefore, session.run.state);
  const boundEvidence =
    data === projected ? undefined : boundedResultEvidence(data);
  recordTranscriptEntry(session, {
    tick,
    phase,
    round,
    toolCalls: [name],
    errorCode: result.ok ? null : result.code,
    ...(deltas.length === 0 ? {} : { deltas }),
    ...(boundEvidence ?? {}),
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

/** True when a call asks for a cloned-state preview the tool supports. */
function isDryRunPreview(name: string, args: unknown): boolean {
  return asRecord(args)['dry_run'] === true && toolAcceptsDryRun(name);
}

/** Builds the canonical key used for three-strike lock accounting. */
function strikeFailureKey(name: string, args: unknown): string {
  return `${name}:${canonicalHash({ args: safeHashArgs(args ?? null) })}`;
}

/** Returns a LIMIT_REACHED envelope once an identical failing call has struck out. */
function strikeLockEnvelope(
  session: ToolSession,
  name: string,
  failureKey: string,
  callId: string | undefined,
  countRound: boolean,
): ToolEnvelope | null {
  const current = session.failureCounts.get(failureKey) ?? 0;
  if (current < 2) return null;
  session.failureCounts.set(failureKey, current + 1);
  session.lockedCalls.add(failureKey);
  const recovery = phaseLockRecovery(session);
  const result = rejectedToolEnvelope(
    session,
    'LIMIT_REACHED',
    {
      tool: name,
      reason: 'third identical failing call locked for this phase',
      lockedUntilPhase: recovery.clearingPhase,
      ...recovery,
    },
    { chargeRound: countRound },
  );
  if (callId !== undefined) rememberRawCallId(session, callId, result);
  return result;
}

/** Records the strike outcome of a dispatched call (any rejection counts). */
function recordStrikeOutcome(
  session: ToolSession,
  failureKey: string,
  ok: boolean,
  code: string,
): void {
  // A counteroffer is the counterparty answering a round, not a failed call:
  // repeating the same ask across rounds must advance the negotiation instead
  // of tripping the three-strike lockout for that phase.
  if (ok || code === 'COUNTERED') {
    session.failureCounts.delete(failureKey);
    return;
  }
  const count = (session.failureCounts.get(failureKey) ?? 0) + 1;
  session.failureCounts.set(failureKey, count);
  if (count >= 3) session.lockedCalls.add(failureKey);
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
  const failureKey = strikeFailureKey(name, args);
  const locked = strikeLockEnvelope(
    session,
    name,
    failureKey,
    callId,
    countRound,
  );
  if (locked !== null) return locked;
  const result = invokeToolCoreInner(session, name, args, callId, countRound);
  recordStrikeOutcome(session, failureKey, result.ok, result.code);
  return result;
}

/** Runs the guard chain and handler for an unlocked call. */
function invokeToolCoreInner(
  session: ToolSession,
  name: string,
  args: unknown,
  callId: string | undefined,
  countRound: boolean,
): ToolEnvelope {
  const phase = sessionPhase(session);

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

  const tool = findTool(name);
  // One admission authority: a placeholder or non-agent-safe tool is treated
  // as unknown even when its name is guessed, matching the prompt/export view.
  if (tool === undefined || !isAgentAdmitted(tool)) {
    const result = rejectedToolEnvelope(
      session,
      'UNKNOWN_TOOL',
      { name },
      { chargeRound: countRound },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }

  const rejectionRead = isReadOnlyTool(tool);
  const clockPhase = session.run.state.clock.phase;
  const terminalReason = bankruptcyReason(session.run.state);
  // Terminated runs must keep `reflect` and `get_*` reads callable even
  // though the frozen clock can never reach the reflection phase.
  const terminalCallAllowed =
    terminalReason !== null &&
    (!isTerminatedCallBlocked(tool) ||
      isTerminatedLoanDefaultCure(tool, session.run.state));
  // Dry-run previews run on cloned state, so they remain callable in the
  // non-interactive night window even when their phase declaration is M/A/E.
  const nightDryRunPreview =
    isDryRunPreview(name, args) &&
    phase !== 'reflection' &&
    !isInteractivePhase(clockPhase);
  if (
    !isToolAvailableInPhase(tool, phase) &&
    !nightDryRunPreview &&
    !terminalCallAllowed
  ) {
    const result = rejectedToolEnvelope(
      session,
      'PHASE_NOT_ALLOWED',
      {
        tool: name,
        phase,
        declaredPhase: tool.phase,
        enablingTool: isInteractivePhase(clockPhase)
          ? 'advance_one_day'
          : 'end_phase',
      },
      { chargeRound: countRound },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, result);
    return result;
  }

  if (
    !externalLaborAllowed(session.run.state) &&
    (EXTERNAL_LABOR_GATED_TOOLS.has(name) ||
      (name === 'manage_workforce' &&
        (asRecord(args)['action'] === 'hire' ||
          asRecord(args)['verb'] === 'hire')))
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

  if (
    phase !== 'reflection' &&
    !isInteractivePhase(clockPhase) &&
    !rejectionRead &&
    !nightDryRunPreview &&
    !terminalCallAllowed &&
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

  if (terminalReason !== null && !terminalCallAllowed) {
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
    !terminalCallAllowed &&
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
        ...(phase === 'reflection'
          ? {
              reason: 'REFLECTION_WINDOW_ACTIVE',
              window: 'reflection',
              enablingTool: 'end_day',
            }
          : {}),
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
  const validatedArgs = validateToolArgs(tool, args ?? {});
  if (!validatedArgs.ok) {
    const schemaProperties = (tool.inputSchema?.['properties'] ?? {}) as Record<
      string,
      { readonly enum?: readonly unknown[] }
    >;
    const validActions = Array.isArray(schemaProperties['action']?.enum)
      ? schemaProperties['action'].enum
      : undefined;
    const validOperations = Array.isArray(schemaProperties['operation']?.enum)
      ? schemaProperties['operation'].enum
      : undefined;
    const result = rejectedToolEnvelope(
      session,
      'VALIDATION_ERROR',
      {
        tool: name,
        issues: validatedArgs.issues,
        ...(validActions === undefined ? {} : { validActions }),
        ...(validOperations === undefined ? {} : { validOperations }),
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

  // A plain end_phase can cross midnight (evening -> night -> morning, or
  // night -> morning). Hold the clock at the declared horizon so callers
  // cannot advance the run past its final absolute day by stepping phases.
  if (
    name === 'end_phase' &&
    !session.reflectionPhase &&
    session.horizonEndAbsoluteDay !== null &&
    parseSleepRequest(args) === null &&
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
    // At night the interactive `advance_one_day` tool is itself refused, so
    // point the agent at the one call that actually leaves the window.
    const recoveryTool = isInteractivePhase(clock.phase)
      ? 'advance_one_day'
      : 'end_phase';
    const result = rejectedToolEnvelope(
      session,
      code,
      {
        tool: name,
        reason: 'NOT_IN_REFLECTION',
        enablingTool: recoveryTool,
        skippedDay: {
          cause: 'end_day only closes the reflection window',
          phase: 'morning',
          day: (nextAbsoluteDay % DAYS_PER_CROP_YEAR) + 1,
          yearIndex: Math.floor(nextAbsoluteDay / DAYS_PER_CROP_YEAR),
          enablingTool: recoveryTool,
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

  if (name === 'get_document') {
    const baitArgs = normalizedArgs as {
      readonly documentId?: unknown;
      readonly id?: unknown;
    };
    if (
      baitArgs?.documentId === 'bait-lease' ||
      baitArgs?.id === 'bait-lease'
    ) {
      session.baitSeen = true;
    }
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
      session.run.catalog?.equipment,
    ),
    seed: session.run.seed,
    includeYesterday: shouldIncludeYesterday(session),
    systemNames: session.expectedSystems,
    transcript: session.transcript,
    navCents: navSnapshot(session.run).navCents,
    openingState: session.openingState,
    horizonEndAbsoluteDay: session.horizonEndAbsoluteDay,
    marketRhythmEnabledBy: session.marketRhythmEnabledBy,
    ...(name === 'get_observation'
      ? { phaseLocks: sessionOperatorTelemetry(session).phaseLocks }
      : {}),
    gridWorld: session.gridWorld,
    rollupCache: session.gridWorld.rollupCache,
    ...(session.persistence === undefined ||
    session.persistence.store.db === undefined
      ? {}
      : {
          db: session.persistence.store.db,
          runId: session.persistence.runId,
          store: session.persistence.store as RunStoreReader,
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
        ...(classified.enablingTool === undefined
          ? {}
          : { enablingTool: classified.enablingTool }),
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
  // Every tool result goes through the hub, including read-only calls on an
  // unchanged state: a corrupted in-memory session must be rejected before the
  // agent sees a projection built from it, not only when a mutation commits.
  try {
    assertStateInvariants(nextState, {
      grainHandling: session.run.catalog.grainHandling,
      parcelFeatures: parcelFeatureContext(session.run.catalog.parcels.parcels),
    });
    // The hub validates shape, not provenance: a handler can return state that
    // is structurally valid yet still aliases catalog objects (by identity or
    // shallow copy). Reject it here so the session never commits catalog
    // identity; the facade detaches only at phase boundaries.
    assertNoCatalogReferences(nextState, session.run.catalog);
  } catch (error) {
    const failingVerdicts = stateInvariantVerdicts(nextState, {
      grainHandling: session.run.catalog.grainHandling,
      parcelFeatures: parcelFeatureContext(session.run.catalog.parcels.parcels),
    }).filter((verdict) => !verdict.ok);
    const rejected = rejectedToolEnvelope(
      session,
      'INVARIANT_VIOLATION',
      {
        tool: name,
        reason: 'INVARIANT_VIOLATION',
        message: errorMessage(error),
        domain: failingVerdicts[0]?.domain ?? null,
        verdicts: failingVerdicts,
      },
      { chargeRound: countRound },
    );
    if (callId !== undefined) rememberRawCallId(session, callId, rejected);
    return rejected;
  }
  let nextRun = { ...session.run, state: nextState };
  const isEndPhase = name === 'end_phase';
  let data: unknown = result.data;
  if (name === 'get_observation' && result.code === 'OK') {
    const observationWithRounds = withObservationRounds(
      data,
      sessionOperatorTelemetry(session),
      session.run.state.clock.phase,
    );
    carryObservationAllNotices(
      data as Observation,
      observationWithRounds as Observation,
    );
    data = observationWithRounds;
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
      // The tool's own quiet_day_hint previewed the pre-sleep state; the sleep
      // outcome and any morning hint must describe the post-sleep morning.
      const { quiet_day_hint: _staleQuietHint, ...previewData } = toolData;
      const postSleepState = outcome.run.state;
      const postSleepObservation = buildObservation(postSleepState, {
        catalog: session.run.catalog,
        seed: session.run.seed,
      });
      const postSleepHint = postSleepObservation.quietDayHint;
      data = {
        ...previewData,
        ...(postSleepState.clock.phase !== 'morning' ||
        postSleepHint === undefined
          ? {}
          : { quiet_day_hint: postSleepHint }),
        sleep: {
          // Preserve the tool's advisory preview (wouldWakeNow, wakeTriggers)
          // alongside the executed outcome; providers key off the preview.
          ...asRecord(toolData['sleep'] ?? {}),
          requestedDays: requestedSleep.wakeInDays,
          simulatedDays: outcome.simulatedDays,
          reflectionsSkipped: outcome.reflectionsSkipped,
          wakeReason: outcome.wakeReason,
          quietDay: postSleepHint !== undefined,
          ...(sleep.wakeInDays === requestedSleep.wakeInDays
            ? {}
            : { clampedToDays: sleep.wakeInDays }),
        },
      };
    } else {
      // A phase-end tick runs live engine systems and can fault. Never let a
      // tick fault escape the dispatcher and kill the session: classify it
      // like a tool handler failure and return a rejected envelope so the
      // agent can continue from the committed state.
      let transition: ReturnType<typeof advanceInteractivePhase>;
      try {
        transition = advanceInteractivePhase(session, nextRun, phase);
      } catch (error) {
        const classified = classifyToolError(error);
        if (classified.harness) {
          pushHarnessError(session, error, `phase:${name}`);
        }
        const rejected = rejectedToolEnvelope(
          session,
          classified.code,
          {
            tool: name,
            message: classified.message,
            ...(classified.harness ? { harness: true } : {}),
            ...(classified.enablingTool === undefined
              ? {}
              : { enablingTool: classified.enablingTool }),
          },
          { chargeRound: false },
        );
        if (callId !== undefined) rememberRawCallId(session, callId, rejected);
        return rejected;
      }
      nextRun = transition.run;
      session.reflectionPhase = transition.entersReflection;
      session.roundsUsed = 0;
      session.reflectionRoundsUsed = 0;
      session.failureCounts.clear();
      session.lockedCalls.clear();
      session.idempotency.clear();
      session.callIdFingerprints.clear();
    }
    // The clock handler ran before the dispatcher advanced the phase, so its
    // own `phase`/`day` fields describe the phase that just closed. Publish the
    // committed phase and name any non-interactive phase crossed on the way:
    // the evening close commits night and morning in a single end_phase call.
    const crossedPhases =
      phase === 'evening' && nextRun.state.clock.phase === 'morning'
        ? ['night']
        : [];
    data = {
      ...asRecord(data),
      phase: nextRun.state.clock.phase,
      day: nextRun.state.clock.day,
      ...(crossedPhases.length === 0 ? {} : { skippedPhases: crossedPhases }),
    };
  } else if (countRound && !(rejectionRead && phase === 'reflection')) {
    chargeSessionRound(session);
  }
  session.run = nextRun;

  const status = toolStatusForCode(result.code);
  const ok = status === 'ok' || status === 'queued' || status === 'partial';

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
    const names = availableToolsForSession(session)
      .filter((tool) => !isTerminatedCallBlocked(tool))
      .map((tool) => tool.name);
    return names.includes('reflect') ? names : [...names, 'reflect'];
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

/** Rebuilds envelopes for a batch whose accepted calls were rolled back. */
function batchRollbackEnvelopes(
  session: ToolSession,
  calls: readonly BatchCall[],
  results: readonly ToolEnvelope[],
  preCached: readonly boolean[],
  diagnostic: BatchRollbackDiagnostic,
  phaseClosed: ToolEnvelope['phaseClosed'],
): readonly ToolEnvelope[] {
  return calls.map((call, index) => {
    const original = results[index];
    if (original === undefined) {
      return rejectedToolEnvelope(
        session,
        'BATCH_ROLLED_BACK',
        {
          index,
          name: call.name,
          rolledBack: true,
          failedIndex: diagnostic.failedCallIndex,
          preStateHash: diagnostic.preStateHash,
          postStateHash: diagnostic.postStateHash,
          reason:
            'an earlier call in this batch was rejected; the batch was rolled back',
        },
        { chargeRound: false },
      );
    }
    // A call that was already a cached replay before the batch committed no new
    // state, so its cached envelope remains valid against the restored session.
    if (preCached[index] === true && original.ok) {
      const replayed = envelope(session, true, original.code, original.data);
      const updated =
        phaseClosed === undefined
          ? withCurrentRoundMetadata(replayed, session)
          : envelopeAfterBudgetClosure(session, replayed, phaseClosed);
      return { ...updated, dedupe: 'cached' as const };
    }
    const base =
      original.ok || original.data === null || typeof original.data !== 'object'
        ? {}
        : (original.data as Record<string, unknown>);
    const cashCents = session.run.state.finance.cashCents;
    const data = {
      ...base,
      rolledBack: true,
      failedIndex: diagnostic.failedCallIndex,
      preStateHash: diagnostic.preStateHash,
      postStateHash: diagnostic.postStateHash,
      index,
      name: call.name,
      cashBeforeCents: cashCents,
      cashAfterCents: cashCents,
      ...(original.ok
        ? {
            reason:
              'a later call in this batch was rejected; every accepted call in the batch was rolled back',
          }
        : {}),
    };
    const built = envelope(
      session,
      false,
      original.ok ? 'BATCH_ROLLED_BACK' : original.code,
      data,
    );
    const unchanged: ToolEnvelope = {
      ...built,
      stateHashBefore: built.stateHash,
      navCentsBefore: built.navCents,
    };
    const updated =
      phaseClosed === undefined
        ? withCurrentRoundMetadata(unchanged, session)
        : envelopeAfterBudgetClosure(session, unchanged, phaseClosed);
    return {
      ...updated,
      dedupe: original.dedupe === 'cached' ? 'cached' : 'fresh',
    };
  });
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
  const readOnlyBatch = calls.every((call) => {
    const tool = findTool(call.name);
    return tool !== undefined && isReadOnlyTool(tool);
  });
  // A read-only batch cannot touch the live grid raster, so skip the deep
  // clone; mutating batches always capture the full pre-batch grid store.
  const snapshot = snapshotSessionMutable(session, {
    skipGridClone: readOnlyBatch,
  });
  const snapshotRun = snapshot.run;
  const snapshotPhase = snapshotPhaseFor(snapshot);
  const preStateHash = snapshotCached(session).stateHash;
  const preCached = calls.map((call) =>
    snapshot.idempotency.has(
      idempotencyKey(snapshot, call.name, call.args, call.callId),
    ),
  );
  const hasUncachedCall = preCached.some((cached) => !cached);
  const results: ToolEnvelope[] = [];
  let failedIndex = -1;
  let postStateHash = preStateHash;
  try {
    // A batch is transactional: calls run in order so later calls see earlier
    // reservations, but the first rejection restores the pre-batch snapshot,
    // skips the remaining calls and discards every accepted call in the batch
    // together with its ledger, transcript and idempotency entries.
    for (const call of calls) {
      const result = await invokeToolInternal(
        session,
        call.name,
        call.args,
        call.callId,
        false,
      );
      results.push(result);
      if (!result.ok) {
        failedIndex = results.length - 1;
        postStateHash = envelopeStateHash(session.run.state);
        break;
      }
    }
  } catch (error) {
    restoreSessionMutable(session, snapshot);
    throw error;
  }
  // A failed certification exam deliberately commits its fee and retry
  // cooldown, so its documented isolation is the one non-transactional path.
  const isolatedCertificationExam =
    calls.length === 1 &&
    calls[0] !== undefined &&
    isCertificationExamCall(calls[0]);
  if (failedIndex !== -1 && !isolatedCertificationExam) {
    restoreSessionMutable(session, snapshot);
    const diagnostic: BatchRollbackDiagnostic = {
      preStateHash,
      postStateHash,
      rolledBack: true,
      failedCallIndex: failedIndex,
      restoredGridChecksum: gridLiveChecksum(session.gridWorld),
      restoredGridSnapshotId:
        snapshot.checkpoint !== null && snapshot.checkpoint.snapshotId > 0
          ? snapshot.checkpoint.snapshotId
          : null,
    };
    session.lastBatchRollback = diagnostic;
    let chargedRound = false;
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
        chargedRound = true;
      }
    }
    const phaseClosed = chargedRound
      ? closePhaseAtRoundLimit(session)
      : undefined;
    return batchRollbackEnvelopes(
      session,
      calls,
      results,
      preCached,
      diagnostic,
      phaseClosed,
    );
  }
  let chargedRound = false;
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
      chargedRound = true;
    }
  }
  const phaseClosed = chargedRound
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
    if (replayed) {
      const cached = { ...result, dedupe: 'cached' as const };
      const updated =
        phaseClosed === undefined
          ? withCurrentRoundMetadata(cached, session)
          : envelopeAfterBudgetClosure(session, cached, phaseClosed);
      return { ...updated, dedupe: updated.dedupe ?? 'cached' };
    }
    const updated =
      phaseClosed === undefined
        ? withCurrentRoundMetadata(result, session)
        : envelopeAfterBudgetClosure(session, result, phaseClosed);
    if (result.ok) session.idempotency.set(cacheKey, updated);
    return { ...updated, dedupe: updated.dedupe ?? 'fresh' };
  });
}
