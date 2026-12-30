/** Fixed-seed (seed 1) dispatcher probe: no input shock after the year-0 roll. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
await invokeTool(session, 'advance_one_day');
const shocks = await invokeTool(session, 'get_supply_shocks', {});
const im = await invokeTool(session, 'get_input_market', {});
const diesel = (im.data?.products ?? []).find((p: any) => p.productId === 'diesel');
console.log(JSON.stringify({
  clock: (session.run.state as any).clock,
  shocks: shocks.data,
  diesel: { base: diesel?.basePriceCents, unit: diesel?.unitPriceCents, mult: diesel?.priceMultiplier, ration: diesel?.rationingPct },
}, null, 2));
