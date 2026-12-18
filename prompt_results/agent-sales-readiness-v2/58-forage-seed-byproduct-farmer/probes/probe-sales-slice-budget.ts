/**
 * Fixed-seed probe: the sales observation slice is pruned to nothing.
 * Run: bun prompt_results/agent-sales-readiness-v2/58-forage-seed-byproduct-farmer/probes/probe-sales-slice-budget.ts
 * No test suite, no provider: createRun(seed 1) + one hay lot.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { buildSalesObservationSlices } from '../../../../src/farmbench/engine/observe-views.ts';

const SEED = '1';
const run = await createRun({ seed: SEED });
const state = {
  ...run.state,
  inventory: [
    ...run.state.inventory,
    {
      id: 'L-HAY-X',
      productId: 'hay',
      quantity: 1_000,
      unit: 'kg',
      valueCents: 12_000,
      moisturePct: 16,
    },
  ],
};
const unpruned = buildSalesObservationSlices(state, false);
const pruned = buildSalesObservationSlices(state, true);
const sizes =
  unpruned === undefined
    ? {}
    : Object.fromEntries(
        Object.keys(unpruned).map((key) => [
          key,
          JSON.stringify((unpruned as Record<string, unknown>)[key]).length,
        ]),
      );
console.log(
  JSON.stringify(
    {
      seed: SEED,
      sliceSizes: sizes,
      unprunedTotalChars:
        unpruned === undefined ? 0 : JSON.stringify(unpruned).length,
      budgetChars: 900,
      prunedKeys: pruned === undefined ? null : Object.keys(pruned),
    },
    null,
    2,
  ),
);
