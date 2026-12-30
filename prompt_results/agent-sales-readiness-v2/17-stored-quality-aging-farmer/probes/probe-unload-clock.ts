/**
 * Fixed-seed (seed 1) probe for the unload-without-clock seam: a corn_early
 * lot that has a bin (`storageStructureId`) but no `storageQuality` record
 * (what `unload_grain` currently produces) is run through 42 real engine
 * Night ticks. It should stay US No. 1 with `storageQuality: null`.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/17-stored-quality-aging-farmer/probes/probe-unload-clock.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);
const lot = {
  id: 'L-UNLOADED',
  productId: 'corn_early',
  quantity: 350,
  unit: 'bu',
  grade: 'US No. 1',
  moisturePct: 15,
  valueCents: 350 * 460,
  storageStructureId: 'grain_bin_hopper',
};
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    inventory: [...session.run.state.inventory, lot as any],
  },
};

for (let day = 1; day < 44; day += 1) {
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: clockAtTick((day - 1) * 4 + 3),
    },
  };
  session.run = endPhase(
    session.run,
    session.systems,
    session.expectedSystems,
    { validate: false },
  );
}

const aged = (session.run.state as any).inventory.find(
  (entry: any) => entry.id === 'L-UNLOADED',
);
console.log(
  JSON.stringify({
    nights: 42,
    grade: aged?.grade ?? null,
    quantity: aged?.quantity ?? null,
    storageQuality: aged?.storageQuality ?? null,
  }),
);
