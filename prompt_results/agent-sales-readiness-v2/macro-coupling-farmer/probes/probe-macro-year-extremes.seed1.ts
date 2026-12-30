/**
 * Fixed-seed (seed 1) season-extreme probe.
 * Prepares the real seeded evening close at day 117 (corn 514, +11.74%) and
 * day 230 (corn 389, -15.43%) with stepMarketPrices, then reads the live
 * macro-coupled quotes and places a real order through the dispatcher on the
 * expensive side. Shows both directions of the pass-through across the year.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { stepMarketPrices } from '../../../../src/farmbench/engine/markets.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const cornBase = run.state.market!.priceProfiles!.corn.basePriceCents;
function marketAt(day: number) {
  let market = run.state.market!;
  for (let d = 1; d <= day; d += 1) {
    market = stepMarketPrices(market, run.seed, d, 'evening', 0);
  }
  return market;
}

async function probe(day: number, placeOrder: boolean) {
  const market = marketAt(day);
  const state = { ...run.state, market, clock: clockAtTick(day * 4) };
  const session = createSession({ ...run, state });
  const input = await invokeTool(session, 'get_input_market', {});
  const q = (id: string) => (input.data?.products ?? []).find((x: any) => x.productId === id);
  const out: any = {
    closeDay: day,
    cornPriceCents: market.pricesCents.corn,
    cornBasePriceCents: cornBase,
    movePct: Math.round(((market.pricesCents.corn - cornBase) / cornBase) * 10000) / 100,
    quotes: ['fertilizer-n', 'diesel', 'herbicide-broadleaf', 'cattle-grain'].map((id) => {
      const row = q(id);
      return { productId: id, basePriceCents: row?.basePriceCents, unitPriceCents: row?.unitPriceCents, commodityMovePct: row?.commodityMovePct, energyMovePct: row?.energyMovePct };
    }),
  };
  if (placeOrder) {
    const order = await invokeTool(session, 'order_input', { product: 'fertilizer-n', quantity: 1000 });
    out.order = { code: order.code, unitPriceCents: order.data?.unitPriceCents, commodityMovePct: order.data?.commodityMovePct, costCents: order.data?.costCents, fulfilledQuantity: order.data?.fulfilledQuantity };
  }
  return out;
}

const out = {
  high: await probe(117, true),
  low: await probe(230, false),
};
console.log(JSON.stringify(out, null, 2));
