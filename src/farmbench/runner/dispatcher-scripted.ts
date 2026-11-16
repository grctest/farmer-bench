/** Runs scripted agent actions through the same simulation lifecycle as provider runs. */
import { createRun, snapshot } from '../engine/facade.ts';
import { bankruptcyReason } from '../engine/scoring.ts';
import type { PerturbationProfileId } from '../engine/state/types.ts';
import { createSession, invokeTool } from './dispatcher.ts';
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
  readonly rulesetId?: import('../engine/state/types.ts').RulesetId;
  readonly spatial?: Partial<import('../engine/state/types.ts').SpatialConfig>;
  readonly livestockDetail?: import('../engine/state/types.ts').LivestockDetail;
}

/** Structured dispatcher scripted result exchanged between dispatcher scripted callers. */
export interface DispatcherScriptedResult {
  readonly seed: string;
  readonly steps: number;
  readonly finalHash: string;
  readonly navCents: number;
  readonly observabilityLevel?: ObservabilityLevel;
  readonly perturbationProfile?: PerturbationProfileId;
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
  const requestedSteps = years * 1460;
  if (!Number.isSafeInteger(requestedSteps)) {
    throw new RangeError('dispatcher no-op year count is too large');
  }
  const baseRun = await createRun({
    seed,
    ...(options.rulesetId === undefined
      ? {}
      : { rulesetId: options.rulesetId }),
    ...(options.spatial === undefined ? {} : { spatial: options.spatial }),
    ...(options.livestockDetail === undefined
      ? {}
      : { livestockDetail: options.livestockDetail }),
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
    undefined,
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
  return {
    seed,
    steps: session.run.state.clock.ticks - initialTicks,
    finalHash: snapshot(session.run).stateHash,
    navCents: snapshot(session.run).navCents,
    ...(provenance === undefined
      ? {}
      : {
          observabilityLevel: provenance.observabilityLevel,
          perturbationProfile: provenance.perturbationProfile,
        }),
  };
}

/** Runs one no-op crop year through the public tool dispatcher. */
export function runDispatcherNoopYear(
  seed: string,
): Promise<DispatcherScriptedResult> {
  return runDispatcherNoopYears(seed, 1);
}
