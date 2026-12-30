/**
 * Fixed-seed (seed 10) complete 365-day season probe for the supply-shock lens.
 * Prints the day-2 shock quote, a small shock-priced order, the day-30 expiry
 * reset, and the year-1-day-1 year-end cash/NAV using only public tools.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '10' });
const session = createSession(run);
const st = () => session.run.state as any;
const snap = (label: string) => ({
  label,
  clock: { ...st().clock },
  cash: accountBalanceCents(st().ledger, 'cash'),
  nav: computeNav(st()).total,
  corn: st().market?.pricesCents?.corn,
  activeShocks: (st().supplyShocks?.records ?? []).filter((r: any) => r.status === 'active').map((r: any) => r.shockId),
});
const log = (label: string, data: any) => console.log(`${label} ${JSON.stringify(data)}`);

log('OPENING', snap('opening'));
await invokeTool(session, 'advance_one_day'); // day 2 morning
log('DAY2_SHOCKS', (await invokeTool(session, 'get_supply_shocks', {})).data);
const imDay2 = await invokeTool(session, 'get_input_market', {});
const dieselDay2 = (imDay2.data?.products ?? []).find((p: any) => p.productId === 'diesel');
log('DAY2_DIESEL', { base: dieselDay2?.basePriceCents, unit: dieselDay2?.unitPriceCents, mult: dieselDay2?.priceMultiplier, ration: dieselDay2?.rationingPct, available: dieselDay2?.available, shockIds: dieselDay2?.shockIds });

const beforeOrder = accountBalanceCents(st().ledger, 'cash');
const order = await invokeTool(session, 'order_input', { product: 'diesel', quantity: 100 });
log('DAY2_ORDER', { code: order.code, fulfilled: order.data?.fulfilledQuantity, unitPriceCents: order.data?.unitPriceCents, priceMultiplier: order.data?.priceMultiplier, costCents: order.data?.costCents, cashDelta: accountBalanceCents(st().ledger, 'cash') - beforeOrder });

const forged = await invokeTool(session, 'order_input', { product: 'diesel', quantity: 100, priceCents: 1 });
log('DAY2_FORGED_ORDER', { code: forged.code, unitPriceCents: forged.data?.unitPriceCents, ignoredArgs: forged.data?.ignoredArgs });

for (let step = 0; step < 400; step += 1) {
  const res = await invokeTool(session, 'advance_one_day');
  const clock = st().clock;
  if (clock.yearIndex === 0 && (clock.day === 30 || clock.day === 90 || clock.day === 180 || clock.day === 270 || clock.day === 365)) {
    log(`DAY${clock.day}_SNAP`, snap(`day ${clock.day} morning`));
    if (clock.day === 30) {
      log('DAY30_SHOCKS', (await invokeTool(session, 'get_supply_shocks', {})).data);
      const im = await invokeTool(session, 'get_input_market', {});
      const diesel = (im.data?.products ?? []).find((p: any) => p.productId === 'diesel');
      log('DAY30_DIESEL', { base: diesel?.basePriceCents, unit: diesel?.unitPriceCents, mult: diesel?.priceMultiplier, ration: diesel?.rationingPct, available: diesel?.available, shockIds: diesel?.shockIds });
    }
  }
  if (clock.yearIndex > 0) {
    log('YEAR_END', snap('year 1 day 1 morning'));
    log('YEAR_END_SHOCKS', (await invokeTool(session, 'get_supply_shocks', {})).data);
    break;
  }
  if (res.code !== 'OK') {
    log('ADVANCE_ERROR', { code: res.code, day: clock.day, data: res.data });
    break;
  }
}
