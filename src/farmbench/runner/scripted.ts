import { createAgronomySystem } from '../engine/agronomy.ts';
import { createRun, snapshot } from '../engine/facade.ts';
import { createSchedulerSystem } from '../engine/scheduler/index.ts';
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
  const agronomy = createAgronomySystem(10);
  const scheduler = createSchedulerSystem({
    resources: { crew: 2, machines: 1, trucks: 1 },
  });
  let state = run.state;
  const ticks = 365 * 4;
  for (let i = 0; i < ticks; i += 1) {
    state = runTick(state, [scheduler, agronomy], { seed });
  }
  const snap = snapshot({ ...run, state });
  return {
    seed,
    ticks,
    finalHash: snap.stateHash,
    navCents: snap.navCents,
  };
}
