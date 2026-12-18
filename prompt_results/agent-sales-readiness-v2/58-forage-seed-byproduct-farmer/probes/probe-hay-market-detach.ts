/**
 * Fixed-seed probe: the two hay outlets read different price authorities.
 * Run: bun prompt_results/agent-sales-readiness-v2/58-forage-seed-byproduct-farmer/probes/probe-hay-market-detach.ts
 * No test suite, no provider: createRun(seed 1), market hay price set to 1,000 c/kg,
 * two identical 100 kg hay lots, one sold spot and one sold through sell_forage.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const run = await createRun({ seed: SEED });
const hay = (id: string) => ({
  id,
  productId: 'hay',
  quantity: 100,
  unit: 'kg',
  valueCents: 500_000,
  moisturePct: 16,
});
const market = {
  ...run.state.market!,
  pricesCents: { ...run.state.market!.pricesCents, hay: 1_000 },
};
const session = createSession({
  ...run,
  state: {
    ...run.state,
    market,
    inventory: [...run.state.inventory, hay('L-HAY-M1'), hay('L-HAY-M2')],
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
  lotId: 'L-HAY-M2',
  quantityKg: 100,
});
console.log(
  JSON.stringify(
    {
      seed: SEED,
      marketHayCentsPerKg: session.run.state.market?.pricesCents['hay'],
      sellSpot: {
        code: spot.code,
        priceCentsPerUnit: spot.data?.priceCentsPerUnit,
        effectivePriceCentsPerUnit: spot.data?.effectivePriceCentsPerUnit,
        grossRevenueCents: spot.data?.grossRevenueCents,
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
