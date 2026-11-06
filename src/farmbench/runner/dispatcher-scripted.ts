/** Runs scripted agent actions through the same simulation lifecycle as provider runs. */
import { createRun, snapshot } from '../engine/facade.ts';
import { createSession, invokeTool } from './dispatcher.ts';

export interface DispatcherScriptedResult {
  readonly seed: string;
  readonly steps: number;
  readonly finalHash: string;
  readonly navCents: number;
}

/** Runs a no-op crop year through the public tool dispatcher. */
export async function runDispatcherNoopYear(
  seed: string,
): Promise<DispatcherScriptedResult> {
  const run = await createRun({ seed });
  const session = createSession(run);
  const steps = 1460;
  for (let i = 0; i < steps; i += 1) {
    const result = await invokeTool(session, 'end_phase');
    if (!result.ok) {
      throw new Error(`dispatcher step failed: ${result.code}`);
    }
  }
  return {
    seed,
    steps,
    finalHash: snapshot(session.run).stateHash,
    navCents: snapshot(session.run).navCents,
  };
}
