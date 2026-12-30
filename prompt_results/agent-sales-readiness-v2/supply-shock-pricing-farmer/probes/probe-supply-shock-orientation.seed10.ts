/**
 * Fixed-seed (seed 10) orientation probe: what a player sees before the sale.
 * Adds one saleable corn lot only so the sales slice has content, then clicks
 * through one day to the morning after the year-0 fuel shock roll.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '10' });
const session = createSession(run);
(session.run as any).state = {
  ...session.run.state,
  inventory: [
    ...session.run.state.inventory,
    { id: 'L-OBS-CORN', productId: 'corn', quantity: 500, unit: 'bu', grade: 'US No. 1', valueCents: 500 * 500 },
  ],
};
await invokeTool(session, 'advance_one_day');
const obs = await invokeTool(session, 'get_observation', {});
const shocks = await invokeTool(session, 'get_supply_shocks', {});
const input = await invokeTool(session, 'get_input_market', {});
const data: any = obs.data ?? {};
const out = {
  observationKeys: Object.keys(data),
  observationFuel: data.fuel,
  shockNotices: (data.notices ?? []).filter((n: any) => String(n.code ?? '').includes('SHOCK')),
  saleableLots: (data.sales?.saleableLots ?? []).filter((l: any) => l.lotId === 'L-OBS-CORN'),
  getSupplyShocks: shocks.data,
  inputMarketActiveShocks: input.data?.activeShocks,
  dieselQuote: (input.data?.products ?? []).find((p: any) => p.productId === 'diesel'),
  fertilizerQuotes: (input.data?.products ?? []).filter((p: any) => p.category === 'fertilizer').map((p: any) => ({ productId: p.productId, unitPriceCents: p.unitPriceCents, priceMultiplier: p.priceMultiplier })),
};
console.log(JSON.stringify(out, null, 2));
