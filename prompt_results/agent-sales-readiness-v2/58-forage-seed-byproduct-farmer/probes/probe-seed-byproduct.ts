/**
 * Fixed-seed probe for the seed and byproduct outlets on seed 1.
 * Run: bun prompt_results/agent-sales-readiness-v2/58-forage-seed-byproduct-farmer/probes/probe-seed-byproduct.ts
 * No test suite, no provider: createRun(seed 1) + real dispatcher + synthetic seed/manure/wool lots.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const run = await createRun({ seed: SEED });
const seeded: FarmState = {
  ...run.state,
  inventory: [
    ...run.state.inventory,
    {
      id: 'L-SEED-PROBE',
      productId: 'seed-corn',
      quantity: 1_000,
      unit: 'seeds',
      valueCents: 1_000,
      seedLotId: 'SEEDLOT-PROBE',
    },
    {
      id: 'L-MANURE-PROBE',
      productId: 'manure',
      quantity: 100,
      unit: 'kg',
      valueCents: 0,
    },
    {
      id: 'L-WOOL-PROBE',
      productId: 'wool',
      quantity: 100,
      unit: 'lb',
      valueCents: 10_000,
    },
  ],
};
const session = createSession({ ...run, state: seeded });
const cash = () => session.run.state.finance.cashCents;
const brief = (result: Awaited<ReturnType<typeof invokeTool>>) => ({
  code: result.code,
  status: result.status,
  reason:
    (result.data as Record<string, unknown> | undefined)?.['reason'] ??
    (result.data as Record<string, unknown> | undefined)?.['message'] ??
    null,
  enablingTool:
    (result.data as Record<string, unknown> | undefined)?.['enablingTool'] ??
    null,
});
async function call(name: string, args: Record<string, unknown>) {
  const before = cash();
  const result = await invokeTool(session, name, args);
  return { ...brief(result), cashDeltaCents: cash() - before };
}

const seedOutlets = {
  sell_direct: await call('sell_direct', {
    channel: 'food_hub',
    crop: 'seed-corn',
    quantity: 10,
  }),
  sell_product: await call('sell_product', {
    product: 'seed-corn',
    quantity: 10,
  }),
  sell_bulk_lot: await call('sell_bulk_lot', {
    inventoryLotId: 'L-SEED-PROBE',
    qty: 10,
  }),
};
// sell_spot is Evening-only; advance two phases.
await invokeTool(session, 'end_phase');
await invokeTool(session, 'end_phase');
const spot = await call('sell_spot', { crop: 'seed-corn', quantity: 10 });

const byproducts = {
  manureViaSellProduct: await call('sell_product', {
    product: 'manure',
    quantity: 50,
  }),
  manureViaSellBulkLot: await call('sell_bulk_lot', {
    inventoryLotId: 'L-MANURE-PROBE',
    qty: 50,
  }),
  woolViaSellProduct: await call('sell_product', {
    product: 'wool',
    quantity: 100,
  }),
};

console.log(
  JSON.stringify(
    {
      seed: SEED,
      clock: session.run.state.clock,
      seedOutlets: { ...seedOutlets, sell_spot: spot },
      byproducts,
      inventoryAfter: session.run.state.inventory
        .filter((lot) => lot.id.includes('PROBE'))
        .map((lot) => ({
          id: lot.id,
          productId: lot.productId,
          quantity: lot.quantity,
        })),
    },
    null,
    2,
  ),
);
