/** Runs scripted agent actions through the same simulation lifecycle as provider runs. */
import { createRun, snapshot } from '../engine/facade.ts';
import { bankruptcyReason } from '../engine/scoring.ts';
import { createSession, invokeTool } from './dispatcher.ts';

export interface DispatcherScriptedResult {
  readonly seed: string;
  readonly steps: number;
  readonly finalHash: string;
  readonly navCents: number;
}

/** Runs up to the requested number of no-op years, stopping at bankruptcy. */
export async function runDispatcherNoopYears(
  seed: string,
  years: number,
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
  const run = await createRun({ seed });
  const session = createSession(run);
  const initialTicks = session.run.state.clock.ticks;
  while (session.run.state.clock.ticks - initialTicks < requestedSteps) {
    if (bankruptcyReason(session.run.state) !== null) {
      break;
    }
    const result = await invokeTool(
      session,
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
  };
}

/** Runs one no-op crop year through the public tool dispatcher. */
export function runDispatcherNoopYear(
  seed: string,
): Promise<DispatcherScriptedResult> {
  return runDispatcherNoopYears(seed, 1);
}
