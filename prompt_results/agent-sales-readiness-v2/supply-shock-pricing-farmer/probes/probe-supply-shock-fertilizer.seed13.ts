/**
 * Fixed-seed (seed 13) fertilizer-shock + supplier-price-shock probe.
 * Seed 13 rolls `shock-fertilizer-spike` (1.8x, 75% ration, substitute manure)
 * on day 1 Night; on day 2 the seeded `fuel_terminal` supplier price shock also
 * fires for diesel (1.25x). Exercises the public read and order tools.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '13' });
const session = createSession(run);
const st = () => session.run.state as any;
await invokeTool(session, 'advance_one_day');
const out: any = { shocks: (await invokeTool(session, 'get_supply_shocks', {})).data };
const im = await invokeTool(session, 'get_input_market', {});
out.quotes = (im.data?.products ?? [])
  .filter((p: any) => p.productId === 'fertilizer-n' || p.productId === 'diesel')
  .map((p: any) => ({ productId: p.productId, category: p.category, basePriceCents: p.basePriceCents, unitPriceCents: p.unitPriceCents, priceMultiplier: p.priceMultiplier, rationingPct: p.rationingPct, available: p.available, substitutes: p.substitutes, shockIds: p.shockIds, priceShockApplied: p.priceShockApplied, priceShockEvents: p.priceShockEvents }));

const cashBefore = accountBalanceCents(st().ledger, 'cash');
const fert = await invokeTool(session, 'order_input', { product: 'fertilizer-n', quantity: 10000 });
out.fertilizerOrder = { code: fert.code, requestedQuantity: fert.data?.requestedQuantity, fulfilledQuantity: fert.data?.fulfilledQuantity, unitPriceCents: fert.data?.unitPriceCents, priceMultiplier: fert.data?.priceMultiplier, rationingPct: fert.data?.rationingPct, substituteUsed: fert.data?.substituteUsed, costCents: fert.data?.costCents, cashDelta: accountBalanceCents(st().ledger, 'cash') - cashBefore };

const dieselQuote = (im.data?.products ?? []).find((p: any) => p.productId === 'diesel');
const cashBefore2 = accountBalanceCents(st().ledger, 'cash');
const diesel = await invokeTool(session, 'order_input', { product: 'diesel', quantity: 100 });
out.dieselOrder = { quoteUnitPriceCents: dieselQuote?.unitPriceCents, quotePriceShockApplied: dieselQuote?.priceShockApplied, code: diesel.code, unitPriceCents: diesel.data?.unitPriceCents, priceShockApplied: diesel.data?.priceShockApplied, costCents: diesel.data?.costCents, cashDelta: accountBalanceCents(st().ledger, 'cash') - cashBefore2 };
console.log(JSON.stringify(out, null, 2));
