import { createRun, navSnapshot } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import {
  buildProcessingLine,
  processValueAddedBatch,
  advanceProcessingNight,
} from '/workspace/farmer-bench/src/farmbench/engine/value-added-processing.ts';

const run = await createRun({ seed: '1' });
const beforeNav = navSnapshot(run);
const state0 = run.state;
const built: any = buildProcessingLine(state0, 'cheese', state0.clock);
const afterBuildNav = navSnapshot({ ...run, state: built.state });
const withRaw = {
  ...built.state,
  inventory: [
    ...built.state.inventory,
    {
      id: 'L-PROBE-MILK-NAV',
      productId: 'milk',
      quantity: 100,
      unit: 'kg' as const,
      valueCents: 4189,
    },
  ],
};
const processed: any = processValueAddedBatch(
  withRaw,
  built.data.id,
  'L-PROBE-MILK-NAV',
  withRaw.clock,
);
const afterProcessNav = navSnapshot({ ...run, state: processed.state });
const afterNightNav = navSnapshot({
  ...run,
  state: advanceProcessingNight(processed.state, processed.state.clock),
});
console.log(
  JSON.stringify(
    {
      before: beforeNav,
      afterBuild: afterBuildNav,
      afterProcess: afterProcessNav,
      afterNight: afterNightNav,
    },
    null,
    2,
  ),
);
