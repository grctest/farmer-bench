import { createRun, snapshot } from '../engine/facade.ts';
import { createStandardSystems } from '../engine/systems.ts';
import { runTick } from '../engine/tick.ts';

export interface ScriptedRunResult {
  readonly seed: string;
  readonly ticks: number;
  readonly finalHash: string;
  readonly navCents: number;
}

/** Runs a crops-only farm through a full crop year with agronomy + scheduler. */
export async function runScriptedCropYear(
  seed: string,
): Promise<ScriptedRunResult> {
  const run = await createRun({ seed });
  const systems = createStandardSystems({
    animals: run.catalog.animals,
    apiary: run.catalog.apiary,
    events: run.catalog.events,
  });
  let state = run.state;
  const ticks = 365 * 4;
  for (let i = 0; i < ticks; i += 1) {
    state = runTick(state, systems, { seed });
  }
  const snap = snapshot({ ...run, state });
  return {
    seed,
    ticks,
    finalHash: snap.stateHash,
    navCents: snap.navCents,
  };
}
