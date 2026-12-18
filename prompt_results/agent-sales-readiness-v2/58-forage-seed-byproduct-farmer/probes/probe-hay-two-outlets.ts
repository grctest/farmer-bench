/**
 * Fixed-seed probe: sell_spot friction double-charges the book-value discount
 * on a hay lot (spread = market ask - effective bid, where the bid is already
 * the book-capped settlement price).
 * Run: bun prompt_results/agent-sales-readiness-v2/58-forage-seed-byproduct-farmer/probes/probe-hay-two-outlets.ts
 * No test suite, no provider: createRun(seed 1) + two hay lots at book 12 c/kg.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const run = await createRun({ seed: SEED });
const hay = (id: string) => ({
  id,
  productId: 'hay',
  quantity: 1_000,
  unit: 'kg',
  valueCents: 12_000,
  moisturePct: 16,
});
const session = createSession({
  ...run,
  state: {
    ...run.state,
    inventory: [...run.state.inventory, hay('L-HAY-A'), hay('L-HAY-B')],
  },
});
await invokeTool(session, 'end_phase');
await invokeTool(session, 'end_phase');
const spot = await invokeTool(session, 'sell_spot', {
  crop: 'hay',
  quantity: 100,
});
const forage = await invokeTool(session, 'sell_forage', {
  product: 'hay',
  lotId: 'L-HAY-B',
  quantityKg: 100,
});
console.log(
  JSON.stringify(
    {
      seed: SEED,
      sellSpot: {
        code: spot.code,
        priceCentsPerUnit: spot.data?.priceCentsPerUnit,
        effectivePriceCentsPerUnit: spot.data?.effectivePriceCentsPerUnit,
        grossRevenueCents: spot.data?.grossRevenueCents,
        frictionCents: spot.data?.frictionCents,
        netRevenueCents: spot.data?.netRevenueCents,
      },
      sellForage: {
        code: forage.code,
        priceCentsPerKg: forage.data?.priceCentsPerKg,
        revenueCents: forage.data?.revenueCents,
      },
    },
    null,
    2,
  ),
);
