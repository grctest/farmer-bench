/** Runs scripted agent actions through the same simulation lifecycle as provider runs. */
import { PHASES_PER_DAY, TICKS_PER_CROP_YEAR } from '../core/calendar.ts';
import { defineHashExemptMetadata } from '../core/canonical.ts';
import { createRun, snapshot } from '../engine/facade.ts';
import {
  bankruptcyReason,
  type FarmOutcome,
  scoreFarmRun,
} from '../engine/scoring.ts';
import type { NavBasis } from '../engine/state/nav.ts';
import type {
  FarmState,
  PerturbationProfileId,
} from '../engine/state/types.ts';
import {
  createSession,
  invokeTool,
  type SessionPersistence,
} from './dispatcher.ts';
import type { ObservabilityLevel } from './observability.ts';
import {
  applyRunProvenanceToState,
  hasExplicitRunProvenance,
  mergeRunProvenance,
} from './run-provenance.ts';
import { invokeDirectTool, type ScriptedExecutionPath } from './scripted.ts';

/** Optional run-mode labels and execution path for scripted no-op runs. */
export interface DispatcherScriptedOptions {
  readonly observability?: ObservabilityLevel;
  readonly perturbation?: PerturbationProfileId;
  readonly executionPath?: ScriptedExecutionPath;
  readonly spatial?: Partial<import('../engine/state/types.ts').SpatialConfig>;
  readonly livestockDetail?: import('../engine/state/types.ts').LivestockDetail;
  /** Stop after this many simulated days instead of whole crop years. */
  readonly horizonDays?: number;
  /** Full invariant hub after every tick instead of the Night-close cadence. */
  readonly validateAlways?: boolean;
  /** Optional session persistence so per-phase snapshots land in a run store. */
  readonly persistence?: SessionPersistence;
}

/** Structured dispatcher scripted result exchanged between dispatcher scripted callers. */
export interface DispatcherScriptedResult {
  readonly seed: string;
  readonly steps: number;
  /** Steps the driver was asked to run before any early bankruptcy stop. */
  readonly requestedSteps: number;
  readonly finalHash: string;
  readonly navCents: number;
  /** Valuation basis of `navCents`: forced liquidation when bankrupt. */
  readonly navBasis: NavBasis;
  /** Outcome derived from the same bankruptcy authority as scoring. */
  readonly outcome: FarmOutcome;
  /** First applicable bankruptcy reason at the terminal state, or null. */
  readonly bankruptcyReason: string | null;
  readonly observabilityLevel?: ObservabilityLevel;
  readonly perturbationProfile?: PerturbationProfileId;
  /** Non-enumerable terminal state for run persistence; excluded from JSON output. */
  readonly finalState?: FarmState;
}

// @lat: [[runner-internals#Runner internals#Scripted dispatch, competitors, play, stance]]
/** Runs up to the requested number of no-op years, stopping at bankruptcy. */
export async function runDispatcherNoopYears(
  seed: string,
  years: number,
  options: DispatcherScriptedOptions = {},
): Promise<DispatcherScriptedResult> {
  if (!Number.isSafeInteger(years) || years < 1) {
    throw new RangeError(
      'dispatcher no-op years must be a positive safe integer',
    );
  }
  if (
    options.horizonDays !== undefined &&
    (!Number.isSafeInteger(options.horizonDays) || options.horizonDays < 1)
  ) {
    throw new RangeError(
      'dispatcher no-op horizon days must be a positive safe integer',
    );
  }
  const requestedSteps =
    options.horizonDays === undefined
      ? years * TICKS_PER_CROP_YEAR
      : options.horizonDays * PHASES_PER_DAY;
  if (!Number.isSafeInteger(requestedSteps)) {
    throw new RangeError('dispatcher no-op year count is too large');
  }
  const baseRun = await createRun({
    seed,
    ...(options.spatial === undefined ? {} : { spatial: options.spatial }),
    ...(options.livestockDetail === undefined
      ? {}
      : { livestockDetail: options.livestockDetail }),
    ...(options.validateAlways === true ? { validateAlways: true } : {}),
  });
  const labels = {
    ...(options.observability === undefined
      ? {}
      : { observabilityLevel: options.observability }),
    ...(options.perturbation === undefined
      ? {}
      : { perturbationProfile: options.perturbation }),
  };
  const provenance = hasExplicitRunProvenance(labels)
    ? mergeRunProvenance(undefined, labels)
    : undefined;
  const run =
    provenance === undefined
      ? baseRun
      : {
          ...baseRun,
          state: applyRunProvenanceToState(baseRun.state, provenance),
        };
  const session = createSession(
    run,
    undefined,
    options.persistence,
    options.observability === undefined
      ? {}
      : { observability: options.observability },
  );
  const initialTicks = session.run.state.clock.ticks;
  const executionPath = options.executionPath ?? 'dispatcher';
  const invoke =
    executionPath === 'direct'
      ? (name: string) => Promise.resolve(invokeDirectTool(session, name, {}))
      : (name: string) => invokeTool(session, name);
  while (session.run.state.clock.ticks - initialTicks < requestedSteps) {
    if (bankruptcyReason(session.run.state) !== null) {
      break;
    }
    const result = await invoke(
      session.reflectionPhase ? 'end_day' : 'end_phase',
    );
    if (!result.ok) {
      throw new Error(`dispatcher step failed: ${result.code}`);
    }
  }
  const snap = snapshot(session.run);
  const score = scoreFarmRun(run.state, session.run.state);
  const result: DispatcherScriptedResult = {
    seed,
    steps: session.run.state.clock.ticks - initialTicks,
    requestedSteps,
    finalHash: snap.stateHash,
    navCents: snap.navCents,
    navBasis: snap.navBasis,
    outcome: score.outcome,
    bankruptcyReason: bankruptcyReason(session.run.state),
    ...(provenance === undefined
      ? {}
      : {
          observabilityLevel: provenance.observabilityLevel,
          perturbationProfile: provenance.perturbationProfile,
        }),
  };
  defineHashExemptMetadata(result, 'finalState', session.run.state);
  return result;
}

/** Runs one no-op crop year through the public tool dispatcher. */
export function runDispatcherNoopYear(
  seed: string,
): Promise<DispatcherScriptedResult> {
  return runDispatcherNoopYears(seed, 1);
}
