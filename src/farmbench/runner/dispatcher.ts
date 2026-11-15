/** Dispatches agent turns, tools, and simulation phases through the provider protocol. */

import { randomUUID } from 'node:crypto';
import { activeDomains, hasDomain } from '../engine/active-domains.ts';
import {
  MAX_REFLECTION_ROUNDS,
  PHASE_WINDOWS,
  PHASES,
  type Phase,
} from '../engine/clock.ts';
import { createCompetitorSystem } from '../engine/competitor-arena.ts';
import type { FarmRun, RunSnapshot } from '../engine/facade.ts';
import { endPhase, snapshot } from '../engine/facade.ts';
import { clearScratchpad } from '../engine/memory.ts';
import type { Observation, TranscriptObservation } from '../engine/observe.ts';
import {
  criticalWakeAlerts,
  quietDayHint,
  shouldWakeEarlyForAlerts,
} from '../engine/realism/zone-observation.ts';
import {
  type CapacityResources,
  DEFAULT_CAPACITY_RESOURCES,
  phaseCapacity,
} from '../engine/scheduler/capacity.ts';
import { bankruptcyReason, isBankrupt } from '../engine/scoring.ts';
import {
  createGridWorld,
  type GridWorld,
} from '../engine/spatial/grid-tick.ts';
import type { NavBasis } from '../engine/state/nav.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  catalogSystemOptions,
  createStandardSystems,
  type StandardSystemOptions,
  standardSystemNames,
} from '../engine/systems.ts';
import type { TickSystemName } from '../engine/tick.ts';
import type { RunStore } from '../persistence/run-store.ts';
import { availableToolsForState, findTool } from '../tools/registry.ts';
import {
  asRecord,
  normalizeToolArgKeys,
  type ToolInvocationResult,
  type ToolStatus,
  toolStatusForCode,
} from '../tools/registry-types.ts';
import { classifyToolError } from '../tools/tool-codes.ts';
import { isTerminatedCallBlocked } from './invoke-guards.ts';
import {
  DAYS_PER_CROP_YEAR,
  MAX_ARGS_BYTES,
  MAX_CALL_ID_CHARS,
  MAX_TOOL_CALLS_PER_ROUND,
} from './limits.ts';
import {
  applyAgentObservability,
  applyObservability,
  type ObservabilityLevel,
  parseObservabilityLevel,
} from './observability.ts';
import {
  criticalAlertIds,
  MAX_END_DAY_TRANSITIONS,
  parseSleepRequest,
  type SleepRequest,
  type SleepWakeReason,
} from './phase-controller.ts';
import { hasValidArgShape, validateToolArgs } from './tool-validation.ts';

type SessionPhase = Phase | 'reflection';

interface RoundBudgetDiagnostic {
  readonly phase: SessionPhase;
  readonly roundsUsed: number;
  readonly roundLimit: number;
}

const TERMINAL_WORK_ORDER_STATUSES = new Set([
  'complete',
  'cancelled',
  'failed',
]);

/** Session phase. */
function sessionPhase(session: ToolSession): SessionPhase {
  return session.reflectionPhase ? 'reflection' : session.run.state.clock.phase;
}

/** Clear run scratchpad. */
function clearRunScratchpad(run: FarmRun): FarmRun {
  const memory = run.state.memory;
  if (memory === undefined || memory.scratchpad.length === 0) return run;
  return {
    ...run,
    state: {
      ...run.state,
      memory: clearScratchpad(memory, {
        yearIndex: run.state.clock.yearIndex,
        day: run.state.clock.day,
      }),
    },
  };
}

/** Max rounds for phase. */
function maxRoundsForPhase(phase: SessionPhase): number {
  return phase === 'reflection'
    ? MAX_REFLECTION_ROUNDS
    : PHASE_WINDOWS[phase].maxRounds;
}

/** With current round metadata. */
function withCurrentRoundMetadata(
  result: ToolEnvelope,
  session: ToolSession,
): ToolEnvelope {
  const maxRounds = maxRoundsForPhase(sessionPhase(session));
  return {
    ...result,
    roundsUsed: session.roundsUsed,
    roundsLeft: Math.max(0, maxRounds - session.roundsUsed),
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
}

/** Structured tool session exchanged between dispatcher callers. */
export interface ToolSession {
  run: FarmRun;
  persistence?: SessionPersistence;
  /** Run-scoped grid world: rasters never leak across sessions. */
  readonly gridWorld: GridWorld;
  /** Opaque per-session token for telemetry request identity (never persisted). */
  readonly telemetryId: string;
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
  idempotency: Map<string, ToolEnvelope>;
  failureCounts: Map<string, number>;
  lockedCalls: Set<string>;
  /** Current-day agent interactions; never persisted and never future-dated. */
  transcript: TranscriptObservation[];
  /** Unexpected handler faults recorded for attempt-level failure classification. */
  harnessErrors: unknown[];
  /** Transcript prefix already committed to the store; the rest rides the next commit. */
  persistedTranscriptLength: number;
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
  } | null;
}

/** Structured tool envelope exchanged between dispatcher callers. */
export interface ToolEnvelope {
  readonly ok: boolean;
  readonly status: ToolStatus;
  readonly code: string;
  readonly data: unknown;
  readonly stateHash: string;
  readonly navCents: number;
  readonly roundsUsed: number;
  readonly roundsLeft: number;
  readonly availableTools: readonly string[];
  readonly phaseClosed?: {
    readonly reason: 'round_budget_exhausted';
    readonly phase: SessionPhase;
    readonly nextPhase: SessionPhase;
    readonly queuedWorkOrderIds: readonly string[];
    readonly unfinishedWorkOrderIds: readonly string[];
  };
}

/** Initializes session from the supplied inputs, applying required defaults. */
export function createSession(
  run: FarmRun,
  capacityResources: CapacityResources = DEFAULT_CAPACITY_RESOURCES,
  persistence?: SessionPersistence,
  options: SessionOptions = {},
): ToolSession {
  phaseCapacity(run.state.clock, capacityResources);
  const gridWorld = createGridWorld();
  const systemOptions: StandardSystemOptions = {
    resources: capacityResources,
    ...catalogSystemOptions(
      run.catalog,
      run.state.runConfig?.rulesetId ?? 'standard',
    ),
    animals: run.catalog.animals,
    apiary: run.catalog.apiary,
    crops: run.catalog.crops,
    events: run.catalog.events,
    grainHandling: run.catalog.grainHandling,
    ...(options.inspectionProbability === undefined
      ? {}
      : { inspectionProbability: options.inspectionProbability }),
    ...(run.catalog.competitors === undefined
      ? {}
      : { competitors: createCompetitorSystem(run.catalog.competitors) }),
    gridWorld,
  };
  return {
    run,
    ...(persistence === undefined ? {} : { persistence }),
    gridWorld,
    telemetryId: randomUUID(),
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
    idempotency: new Map(),
    failureCounts: new Map(),
    lockedCalls: new Set(),
    transcript: [],
    harnessErrors: [],
    persistedTranscriptLength: 0,
    snapshotCache: null,
    toolNameCache: null,
    observability:
      options.observability === undefined
        ? (run.state.runConfig?.observability ?? 'full')
        : parseObservabilityLevel(options.observability),
  };
}

/** Remember reflection resolution. */
function rememberReflectionResolution(session: ToolSession): void {
  if (session.reflectionDay === null || session.reflectionYearIndex === null) {
    return;
  }
  session.lastReflectionResolved = {
    yearIndex: session.reflectionYearIndex,
    day: session.reflectionDay,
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

/** Phase round key. */
function phaseRoundKey(yearIndex: number, day: number, phase: SessionPhase) {
  return `${yearIndex}:${day}:${phase}`;
}

/** Phase rounds used. */
function phaseRoundsUsed(
  session: ToolSession,
  phase: SessionPhase,
  yearIndex = session.run.state.clock.yearIndex,
  day = session.run.state.clock.day,
): number {
  return session.roundsByPhase.get(phaseRoundKey(yearIndex, day, phase)) ?? 0;
}

/** Work order diagnostics. */
function workOrderDiagnostics(state: FarmState) {
  return {
    queuedWorkOrderIds: state.workOrders
      .filter((order) => order.status === 'queued')
      .map((order) => order.id),
    unfinishedWorkOrderIds: state.workOrders
      .filter((order) => !TERMINAL_WORK_ORDER_STATUSES.has(order.status))
      .map((order) => order.id),
  };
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

const ROUTINE_POSTING_PREFIXES = [
  'Nightly household draw',
  'Upkeep reserve',
  'Lease rent ',
  'Insurance premium ',
] as const;

/** Serialized value changed. */
function serializedValueChanged(left: unknown, right: unknown): boolean {
  return JSON.stringify(left ?? null) !== JSON.stringify(right ?? null);
}

/** Has non routine posting. */
function hasNonRoutinePosting(previous: FarmState, next: FarmState): boolean {
  const previousIds = new Set(
    previous.ledger.postings.map((posting) => posting.id),
  );
  return next.ledger.postings.some(
    (posting) =>
      !previousIds.has(posting.id) &&
      !ROUTINE_POSTING_PREFIXES.some((prefix) =>
        posting.memo.startsWith(prefix),
      ),
  );
}

/** Record reflection activity. */
export function recordReflectionActivity(
  session: ToolSession,
  previous: FarmState,
  next: FarmState,
  agentMutation = false,
): void {
  if (!agentMutation && previous === next) return;
  if (session.reflectionEligible) return;
  const previousNoticeIds = new Set(
    previous.notices.map((notice) => notice.id),
  );
  if (
    agentMutation ||
    serializedValueChanged(previous.events, next.events) ||
    serializedValueChanged(previous.workOrders, next.workOrders) ||
    next.notices.some((notice) => !previousNoticeIds.has(notice.id)) ||
    serializedValueChanged(
      previous.finance.termLoans,
      next.finance.termLoans,
    ) ||
    previous.finance.operatingLineCents !== next.finance.operatingLineCents ||
    previous.finance.defaultedLoanId !== next.finance.defaultedLoanId ||
    serializedValueChanged(
      previous.finance.mandatoryPaymentFailure,
      next.finance.mandatoryPaymentFailure,
    ) ||
    serializedValueChanged(
      previous.market?.contracts,
      next.market?.contracts,
    ) ||
    serializedValueChanged(previous.apiaryContracts, next.apiaryContracts) ||
    serializedValueChanged(previous.obligations, next.obligations) ||
    hasNonRoutinePosting(previous, next)
  ) {
    session.reflectionEligible = true;
  }
}

/** Available tools for session. */
function availableToolsForSession(session: ToolSession) {
  const phase = sessionPhase(session);
  const tools = availableToolsForState(session.run.state, phase);
  if (phase !== 'reflection') return tools;
  return tools.filter(
    (tool) =>
      tool.domain === 'memory' ||
      tool.name === 'end_day' ||
      tool.name === 'reflect',
  );
}

/** Returns the farm state currently held by a tool session. */
export function sessionState(session: ToolSession): FarmState {
  return session.run.state;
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
}

/**
 * Aggregates operator telemetry for a session: per-tool usage, error codes,
 * queue depth, and capacity. Token use and per-call latency live on the
 * provider transcript; per-run NAV lives on the observation finance block.
 */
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
  };
}

/** Commits a phase with the transcript slice recorded since the previous commit.
 *
 * Transcript entries are appended after their tool call returns, so the slice
 * committed here ends at the previously committed length; the current call's
 * entry rides the following commit. The length bump makes the next slice exact.
 */
function commitSessionPhase(
  session: ToolSession,
  day: number,
  phase: string,
  tick: number,
  payload: unknown,
  state: FarmRun['state'],
): void {
  if (session.persistence === undefined) return;
  const slice = session.transcript.slice(session.persistedTranscriptLength);
  session.persistence.store.commitPhase(
    session.persistence.runId,
    day,
    phase,
    tick,
    payload,
    state,
    slice,
  );
  session.persistedTranscriptLength = session.transcript.length;
}

/** Moves session phase forward and applies any effects due at the new point in time. */
function advanceSessionPhase(
  session: ToolSession,
  run: FarmRun,
  triggerTool: 'end_phase' | 'end_day',
  budgetDiagnostic?: RoundBudgetDiagnostic,
): FarmRun {
  const completedClock = run.state.clock;
  let advanced = endPhase(run, session.systems, session.expectedSystems);
  recordReflectionActivity(session, run.state, advanced.state);
  const dayChanged =
    advanced.state.clock.yearIndex !== completedClock.yearIndex ||
    advanced.state.clock.day !== completedClock.day;
  const closesWithoutReflection =
    triggerTool === 'end_day' ||
    (completedClock.phase === 'night' &&
      !session.reflectionRequested &&
      !session.reflectionEligible);
  if (dayChanged && closesWithoutReflection) {
    advanced = clearRunScratchpad(advanced);
  }
  if (advanced === run || session.persistence === undefined) {
    return advanced;
  }
  const phaseMetrics =
    completedClock.phase === 'night'
      ? undefined
      : {
          phase: completedClock.phase,
          roundsUsed: phaseRoundsUsed(
            session,
            completedClock.phase,
            completedClock.yearIndex,
            completedClock.day,
          ),
          roundLimit: PHASE_WINDOWS[completedClock.phase].maxRounds,
        };
  const isFinalBudgetTick =
    budgetDiagnostic !== undefined &&
    (budgetDiagnostic.phase === completedClock.phase ||
      (budgetDiagnostic.phase === 'evening' &&
        completedClock.phase === 'night'));
  const diagnostic =
    isFinalBudgetTick && budgetDiagnostic !== undefined
      ? {
          code: 'round_budget_exhausted',
          ...budgetDiagnostic,
          ...workOrderDiagnostics(advanced.state),
        }
      : undefined;
  commitSessionPhase(
    session,
    completedClock.day,
    completedClock.phase,
    completedClock.ticks,
    {
      kind: 'phase_resolution',
      triggerTool,
      ...(phaseMetrics === undefined ? {} : { phaseMetrics }),
      ...(diagnostic === undefined ? {} : { diagnostic }),
    },
    advanced.state,
  );
  return advanced;
}

/** Persist reflection resolution. */
function persistReflectionResolution(
  session: ToolSession,
  triggerTool: 'end_phase' | 'end_day',
  budgetDiagnostic?: RoundBudgetDiagnostic,
): void {
  session.run = clearRunScratchpad(session.run);
  if (
    session.persistence === undefined ||
    session.reflectionDay === null ||
    session.reflectionYearIndex === null
  ) {
    return;
  }
  const diagnostic =
    budgetDiagnostic === undefined
      ? undefined
      : {
          code: 'round_budget_exhausted',
          ...budgetDiagnostic,
          ...workOrderDiagnostics(session.run.state),
        };
  commitSessionPhase(
    session,
    session.reflectionDay,
    'reflection',
    session.run.state.clock.ticks,
    {
      kind: 'phase_resolution',
      triggerTool,
      phaseMetrics: {
        phase: 'reflection',
        roundsUsed: phaseRoundsUsed(
          session,
          'reflection',
          session.reflectionYearIndex,
          session.reflectionDay,
        ),
        roundLimit: MAX_REFLECTION_ROUNDS,
      },
      ...(diagnostic === undefined ? {} : { diagnostic }),
    },
    session.run.state,
  );
}

/** Advance interactive phase. */
function advanceInteractivePhase(
  session: ToolSession,
  run: FarmRun,
  phase: SessionPhase,
  budgetDiagnostic?: RoundBudgetDiagnostic,
): { readonly run: FarmRun; readonly entersReflection: boolean } {
  if (phase === 'reflection') {
    return { run, entersReflection: false };
  }
  let advanced = advanceSessionPhase(
    session,
    run,
    'end_phase',
    phase === 'evening' ? undefined : budgetDiagnostic,
  );
  if (phase !== 'evening' || advanced.state.clock.phase !== 'night') {
    return { run: advanced, entersReflection: false };
  }
  advanced = advanceSessionPhase(
    session,
    advanced,
    'end_phase',
    budgetDiagnostic,
  );
  if (advanced.state.clock.phase !== 'morning') {
    return { run: advanced, entersReflection: false };
  }
  const entersReflection =
    session.reflectionRequested || session.reflectionEligible;
  if (entersReflection) {
    session.reflectionDay = run.state.clock.day;
    session.reflectionYearIndex = run.state.clock.yearIndex;
  } else {
    session.reflectionDay = null;
    session.reflectionYearIndex = null;
  }
  session.reflectionEligible = false;
  session.reflectionRequested = false;
  return {
    run: advanced,
    entersReflection,
  };
}

/** Structured multi-day sleep outcome exchanged between sleep callers. */
interface SleepOutcome {
  readonly run: FarmRun;
  readonly simulatedDays: number;
  readonly reflectionsSkipped: number;
  readonly wakeReason: SleepWakeReason;
}

/**
 * Simulates a multi-day sleep: advances phase-by-phase through the normal
 * cascade (evening flows through night; persistence commits per phase via
 * advanceInteractivePhase) and counts each morning reached as a simulated day.
 *
 * Stops early with a recorded reason on critical alerts (interrupt
 * 'critical') or bankruptcy; reflection windows are suppressed and counted
 * (see SleepWakeReason) so sleep remains usable on active farms. An immediate
 * critical-alert state wakes with zero simulated days, matching the tool's
 * wouldWakeNow preview. The caller resets round accounting and merges the
 * outcome into the tool envelope; every simulated phase is already committed,
 * so skipped days leave a full day_log + snapshot trail.
 */
function advanceSleepDays(
  session: ToolSession,
  run: FarmRun,
  request: SleepRequest,
): SleepOutcome {
  if (
    request.interrupt === 'critical' &&
    shouldWakeEarlyForAlerts(criticalWakeAlerts(run.state), 'critical')
  ) {
    return {
      run,
      simulatedDays: 0,
      reflectionsSkipped: 0,
      wakeReason: {
        reason: 'critical_alert',
        alertIds: criticalAlertIds(run.state),
      },
    };
  }
  let current = run;
  let mornings = 0;
  let reflectionsSkipped = 0;
  let guard = 0;
  while (mornings < request.wakeInDays) {
    // Bankruptcy freezes the clock, so check before stepping, not after.
    if (isBankrupt(current.state)) {
      return {
        run: current,
        simulatedDays: mornings,
        reflectionsSkipped,
        wakeReason: { reason: 'bankrupt' },
      };
    }
    const transition = advanceInteractivePhase(
      session,
      current,
      current.state.clock.phase,
    );
    current = transition.run;
    session.run = current;
    guard += 1;
    if (guard > request.wakeInDays * MAX_END_DAY_TRANSITIONS) {
      throw new Error('sleep failed to advance the simulation clock');
    }
    if (current.state.clock.phase === 'morning') {
      mornings += 1;
      if (
        mornings < request.wakeInDays &&
        request.interrupt === 'critical' &&
        shouldWakeEarlyForAlerts(criticalWakeAlerts(current.state), 'critical')
      ) {
        return {
          run: current,
          simulatedDays: mornings,
          reflectionsSkipped,
          wakeReason: {
            reason: 'critical_alert',
            alertIds: criticalAlertIds(current.state),
          },
        };
      }
    }
    if (transition.entersReflection) {
      // Sleep suppresses the window instead of waking: the model explicitly
      // chose not to interact, and waking would make multi-day sleep unusable
      // on any active farm. The skipped window is counted in the sleep
      // record; the scratchpad is cleared once at sleep end, like any
      // unreflected day close.
      reflectionsSkipped += 1;
      session.reflectionPhase = false;
      session.reflectionDay = null;
      session.reflectionYearIndex = null;
    }
  }
  if (reflectionsSkipped > 0) {
    current = clearRunScratchpad(current);
    session.run = current;
  }
  return {
    run: current,
    simulatedDays: mornings,
    reflectionsSkipped,
    wakeReason: { reason: 'completed' },
  };
}

/** Returns the cached snapshot, recomputing only when the run state changed.
 *
 * Envelope construction runs per tool call (12+ rounds per phase); the hash
 * and NAV are pure functions of the state object, so identity-keyed caching
 * is exact — no tolerance, no staleness window.
 */
function snapshotCached(session: ToolSession): RunSnapshot {
  const cached = session.snapshotCache;
  if (cached !== null && cached.state === session.run.state) {
    return {
      clock: session.run.state.clock,
      stateHash: cached.hash,
      navCents: cached.navCents,
      navBasis: cached.basis,
    };
  }
  const snap = snapshot(session.run);
  session.snapshotCache = {
    state: session.run.state,
    hash: snap.stateHash,
    navCents: snap.navCents,
    basis: snap.navBasis,
  };
  return snap;
}

/** Builds a tool response with the current state hash, NAV, and phase limits. */
function envelope(
  session: ToolSession,
  ok: boolean,
  code: string,
  data: unknown,
): ToolEnvelope {
  const snap = snapshotCached(session);
  const status = toolStatusForCode(code);
  const phase = sessionPhase(session);
  const maxRounds = maxRoundsForPhase(phase);
  return {
    ok,
    status,
    code,
    data,
    stateHash: snap.stateHash,
    navCents: snap.navCents,
    roundsUsed: session.roundsUsed,
    roundsLeft: Math.max(0, maxRounds - session.roundsUsed),
    availableTools: availableTools(session),
  };
}

/** Structured rejection options exchanged between dispatcher helpers. */
interface RejectionOptions {
  readonly chargeRound: boolean;
}

/** Rejected tool envelope. */
function rejectedToolEnvelope(
  session: ToolSession,
  code: string,
  data: unknown,
  options: RejectionOptions,
): ToolEnvelope {
  if (options.chargeRound) chargeSessionRound(session);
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

/** Dispatches a request to the tool handler and returns its result. */
export function invokeTool(
  session: ToolSession,
  name: string,
  args: unknown = {},
  callId?: string,
): Promise<ToolEnvelope> {
  const wasCached = callId !== undefined && session.idempotency.has(callId);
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
      if (callId !== undefined) session.idempotency.set(callId, closedResult);
      return closedResult;
    },
  );
}

/** Invoke tool internal. */
async function invokeToolInternal(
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
  if (callId !== undefined && session.idempotency.has(callId)) {
    return session.idempotency.get(callId) as ToolEnvelope;
  }
  const phase = sessionPhase(session);
  const tick = session.run.state.clock.ticks;
  const round = session.roundsUsed + 1;
  const result = await invokeToolCore(session, name, args, callId, countRound);
  const data = observationWithSessionContext(session, name, result.data);
  const final = data === result.data ? result : { ...result, data };
  recordTranscriptEntry(session, {
    tick,
    phase,
    round,
    toolCalls: [name],
    errorCode: result.ok ? null : result.code,
  });
  if (callId !== undefined) session.idempotency.set(callId, final);
  return final;
}

/** Current day transcript. */
function currentDayTranscript(session: ToolSession): TranscriptObservation[] {
  const clock = session.run.state.clock;
  // Transcript is chronological and time only moves forward, so the current
  // day is a suffix: start at the first tick of today and take the tail.
  const dayStartTick =
    clock.yearIndex * DAYS_PER_CROP_YEAR * PHASES.length +
    (clock.day - 1) * PHASES.length;
  const entries = session.transcript;
  let start = entries.length;
  while (start > 0) {
    const entry = entries[start - 1];
    if (entry === undefined || entry.tick < dayStartTick) break;
    start -= 1;
  }
  return entries.slice(start);
}

/** Observation with session context. */
function observationWithSessionContext(
  session: ToolSession,
  name: string,
  data: unknown,
): unknown {
  if (name !== 'get_observation') {
    if (!name.startsWith('get_')) return data;
    return applyAgentObservability(data, {
      level: session.observability,
      seed: session.run.seed,
      currentDay: session.run.state.clock.day,
      currentYearIndex: session.run.state.clock.yearIndex,
    });
  }
  const observation = data as Observation;
  const transcript = currentDayTranscript(session);
  const withTranscript: Observation = {
    ...observation,
    activity: {
      ...observation.activity,
      ...(transcript.length === 0 ? {} : { transcript }),
    },
  };
  return applyObservability(withTranscript, {
    level: session.observability,
    seed: session.run.seed,
  });
}

/** Record transcript entry. */
function recordTranscriptEntry(
  session: ToolSession,
  entry: TranscriptObservation,
): void {
  session.transcript.push(entry);
}

/** Invoke tool core. */
async function invokeToolCore(
  session: ToolSession,
  name: string,
  args: unknown,
  callId: string | undefined,
  countRound: boolean,
): Promise<ToolEnvelope> {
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
    if (callId !== undefined) session.idempotency.set(callId, result);
    return result;
  }

  let argsText: string;
  try {
    argsText = JSON.stringify(args ?? {});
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
    if (callId !== undefined) session.idempotency.set(callId, result);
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
    if (callId !== undefined) session.idempotency.set(callId, result);
    return result;
  }

  const failureKey = `${name}:${argsText}`;
  const tool = findTool(name);
  if (tool === undefined) {
    const current = session.failureCounts.get(failureKey) ?? 0;
    if (current >= 2) {
      session.lockedCalls.add(failureKey);
      const result = rejectedToolEnvelope(
        session,
        'LIMIT_REACHED',
        {
          tool: name,
          reason: 'third identical failing call locked for this phase',
        },
        { chargeRound: countRound },
      );
      if (callId !== undefined) session.idempotency.set(callId, result);
      return result;
    }
    session.failureCounts.set(failureKey, current + 1);
    const result = rejectedToolEnvelope(
      session,
      'UNKNOWN_TOOL',
      { name },
      { chargeRound: countRound },
    );
    if (callId !== undefined) session.idempotency.set(callId, result);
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
      },
      { chargeRound: countRound },
    );
    if (callId !== undefined) session.idempotency.set(callId, result);
    return result;
  }

  const terminalReason = bankruptcyReason(session.run.state);
  if (terminalReason !== null && isTerminatedCallBlocked(name)) {
    const result = rejectedToolEnvelope(
      session,
      'BANKRUPT',
      { reason: terminalReason },
      { chargeRound: countRound },
    );
    if (callId !== undefined) session.idempotency.set(callId, result);
    return result;
  }

  if (
    !availableToolsForSession(session).some(
      (availableTool) => availableTool.name === name,
    )
  ) {
    const result = rejectedToolEnvelope(
      session,
      'PHASE_NOT_ALLOWED',
      { tool: name, phase },
      { chargeRound: countRound },
    );
    if (callId !== undefined) session.idempotency.set(callId, result);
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
      },
      { chargeRound: countRound },
    );
    if (callId !== undefined) session.idempotency.set(callId, result);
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
    if (callId !== undefined) session.idempotency.set(callId, result);
    return result;
  }
  const validatedArgs = validateToolArgs(tool, args ?? {});
  if (!validatedArgs.ok) {
    const result = rejectedToolEnvelope(
      session,
      'VALIDATION_ERROR',
      { tool: name, issues: validatedArgs.issues },
      { chargeRound: countRound },
    );
    if (callId !== undefined) session.idempotency.set(callId, result);
    return result;
  }

  if (name === 'end_day') {
    if (session.reflectionPhase) {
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
    const result = envelope(session, true, 'OK', {
      phase: session.run.state.clock.phase,
      day: session.run.state.clock.day,
    });
    if (callId !== undefined) session.idempotency.set(callId, result);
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
  try {
    result = tool.invoke(session.run.state, normalizeToolArgKeys(args), {
      catalog: session.run.catalog,
      capacityResources: session.capacityResources,
      seed: session.run.seed,
      includeYesterday: shouldIncludeYesterday(session),
    });
  } catch (error) {
    const classified = classifyToolError(error);
    if (classified.harness) session.harnessErrors.push(error);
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
    if (callId !== undefined) session.idempotency.set(callId, rejected);
    return rejected;
  }
  if (name === 'end_phase' && result.code === 'OK') {
    if (
      args !== null &&
      typeof args === 'object' &&
      Object.hasOwn(args, 'reflect')
    ) {
      session.reflectionRequested =
        (args as Record<string, unknown>).reflect === true;
    }
  } else if (name !== 'update_memory') {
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
  let nextRun = { ...session.run, state: nextState };
  const isEndPhase = name === 'end_phase';
  let data: unknown = result.data;
  if (isEndPhase && result.code === 'OK') {
    const sleep = parseSleepRequest(args);
    if (sleep !== null) {
      const outcome = advanceSleepDays(session, nextRun, sleep);
      nextRun = outcome.run;
      session.run = nextRun;
      session.roundsUsed = 0;
      session.reflectionRoundsUsed = 0;
      session.failureCounts.clear();
      session.lockedCalls.clear();
      session.idempotency.clear();
      const toolData = asRecord(result.data);
      data = {
        ...toolData,
        sleep: {
          // Preserve the tool's advisory preview (wouldWakeNow, wakeTriggers)
          // alongside the executed outcome; providers key off the preview.
          ...asRecord(toolData.sleep ?? {}),
          requestedDays: sleep.wakeInDays,
          simulatedDays: outcome.simulatedDays,
          reflectionsSkipped: outcome.reflectionsSkipped,
          wakeReason: outcome.wakeReason,
          quietDay: quietDayHint(nextState) !== null,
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
    }
  } else {
    if (countRound) chargeSessionRound(session);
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

  const final = envelope(session, ok, result.code, data);
  if (callId !== undefined) session.idempotency.set(callId, final);
  return final;
}

/** Lists tools enabled for the session's current phase, or none after bankruptcy. */
export function availableTools(session: ToolSession): readonly string[] {
  if (isBankrupt(session.run.state)) {
    return [];
  }
  const phase = sessionPhase(session);
  const cached = session.toolNameCache;
  if (
    cached !== null &&
    cached.state === session.run.state &&
    cached.phase === phase
  ) {
    return cached.names;
  }
  const names = availableToolsForSession(session).map((tool) => tool.name);
  session.toolNameCache = { state: session.run.state, phase, names };
  return names;
}

/** Structured batch call exchanged between dispatcher callers. */
export interface BatchCall {
  readonly name: string;
  readonly args?: unknown;
  readonly callId?: string;
}

/** Dispatches a request to the batch handler and returns its result. */
export async function invokeBatch(
  session: ToolSession,
  calls: readonly BatchCall[],
): Promise<readonly ToolEnvelope[]> {
  if (calls.length > MAX_TOOL_CALLS_PER_ROUND) {
    throw new RangeError(
      `a round may contain at most ${MAX_TOOL_CALLS_PER_ROUND} tool calls`,
    );
  }
  if (
    calls.some(
      (call, index) =>
        (call.name === 'end_phase' || call.name === 'end_day') &&
        index !== calls.length - 1,
    )
  ) {
    throw new TypeError('phase advancement must be the final call in a batch');
  }
  const snapshotRun = session.run;
  const snapshotBaitSeen = session.baitSeen;
  const snapshotRounds = session.roundsUsed;
  const snapshotReflection = session.reflectionRoundsUsed;
  const snapshotRoundsByPhase = new Map(session.roundsByPhase);
  const snapshotReflectionPhase = session.reflectionPhase;
  const snapshotReflectionEligible = session.reflectionEligible;
  const snapshotReflectionRequested = session.reflectionRequested;
  const snapshotReflectionDay = session.reflectionDay;
  const snapshotReflectionYearIndex = session.reflectionYearIndex;
  const snapshotPhase = sessionPhase(session);
  const snapshotFailures = new Map(session.failureCounts);
  const snapshotLocked = new Set(session.lockedCalls);
  const snapshotIdempotency = new Map(session.idempotency);
  const snapshotTranscriptLength = session.transcript.length;
  const snapshotPersistedLength = session.persistedTranscriptLength;
  const snapshotGridStore = structuredClone(session.gridWorld.store);
  const snapshotLastReflection = session.lastReflectionResolved;
  const snapshotCheckpoint =
    session.persistence === undefined
      ? null
      : session.persistence.store.checkpointRun(session.persistence.runId);
  const hasUncachedCall = calls.some(
    (call) =>
      call.callId === undefined || !snapshotIdempotency.has(call.callId),
  );
  const results: ToolEnvelope[] = [];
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
      session.run = snapshotRun;
      session.baitSeen = snapshotBaitSeen;
      session.reflectionPhase = snapshotReflectionPhase;
      session.reflectionEligible = snapshotReflectionEligible;
      session.reflectionRequested = snapshotReflectionRequested;
      session.reflectionDay = snapshotReflectionDay;
      session.reflectionYearIndex = snapshotReflectionYearIndex;
      const maxRounds = maxRoundsForPhase(snapshotPhase);
      session.roundsByPhase = snapshotRoundsByPhase;
      session.roundsUsed = snapshotRounds;
      session.reflectionRoundsUsed = snapshotReflection;
      if (hasUncachedCall && (maxRounds === 0 || snapshotRounds < maxRounds)) {
        chargeSessionRound(session);
      }
      session.failureCounts = snapshotFailures;
      session.lockedCalls = snapshotLocked;
      session.idempotency = snapshotIdempotency;
      // Roll back the batch's store writes and transcript tail together so a
      // failed batch leaves memory and the database in agreement (no phantom
      // phases). Ledger/event rows are content-addressed and converge on retry.
      session.transcript.length = snapshotTranscriptLength;
      session.persistedTranscriptLength = Math.min(
        snapshotPersistedLength,
        snapshotTranscriptLength,
      );
      session.gridWorld.store.clear();
      for (const [key, value] of snapshotGridStore) {
        session.gridWorld.store.set(key, value);
      }
      session.lastReflectionResolved = snapshotLastReflection;
      session.snapshotCache = null;
      if (snapshotCheckpoint !== null && session.persistence !== undefined) {
        session.persistence.store.truncateRunAfter(
          session.persistence.runId,
          snapshotCheckpoint,
        );
      }
      break;
    }
  }
  if (results.every((result) => result.ok) && hasUncachedCall) {
    const advancedPhase =
      session.run.state.clock.ticks !== snapshotRun.state.clock.ticks ||
      sessionPhase(session) !== snapshotPhase;
    if (!advancedPhase) chargeSessionRound(session);
  }
  const phaseClosed = hasUncachedCall
    ? closePhaseAtRoundLimit(session)
    : undefined;
  return results.map((result, index) => {
    const callId = calls[index]?.callId;
    if (callId !== undefined && snapshotIdempotency.has(callId)) {
      return result;
    }
    const updated =
      phaseClosed === undefined
        ? withCurrentRoundMetadata(result, session)
        : envelopeAfterBudgetClosure(session, result, phaseClosed);
    if (callId !== undefined && results.every((item) => item.ok)) {
      session.idempotency.set(callId, updated);
    }
    return updated;
  });
}
