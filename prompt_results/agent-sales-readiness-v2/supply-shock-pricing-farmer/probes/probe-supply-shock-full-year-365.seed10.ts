/**
 * Fixed-seed (seed 10) complete 365-day market/settlement probe.
 * Seed 10 rolls `shock-fuel-rationing` on day 1 Night (1.5x, 60% ration).
 * Uses the public dispatcher tool surface for every action and logs the
 * shock-adjusted diesel order, the expiry reset, and year-end cash/NAV.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '10' });
const session = createSession(run);
const st = () => session.run.state as any;
(session.run as any).state = {
  ...session.run.state,
  inventory: [
    ...session.run.state.inventory,
    { id: 'L-SHOCK-CORN', productId: 'corn', quantity: 1000, unit: 'bu', grade: 'US No. 1', valueCents: 1000 * 500 },
  ],
};
const snap = (label: string) => ({
  label,
  clock: { ...st().clock },
  cash: accountBalanceCents(st().ledger, 'cash'),
  nav: computeNav(st()).total,
  corn: st().market?.pricesCents?.corn,
  dieselLots: st().inventory.filter((l: any) => l.productId === 'diesel').map((l: any) => ({ id: l.id, quantity: l.quantity, valueCents: l.valueCents })),
});
const log = (label: string, data: any) => console.log(`${label} ${JSON.stringify(data)}`);

log('OPENING', snap('opening'));
let r = await invokeTool(session, 'advance_one_day'); // day 2 morning
log('DAY2_SHOCKS', (await invokeTool(session, 'get_supply_shocks', {})).data);
const imDay2 = await invokeTool(session, 'get_input_market', {});
log('DAY2_DIESEL_QUOTE', (imDay2.data?.products ?? []).find((p: any) => p.productId === 'diesel'));

const beforeOrder = accountBalanceCents(st().ledger, 'cash');
const order = await invokeTool(session, 'order_input', { product: 'diesel', quantity: 45000 });
log('DAY2_REAL_ORDER', { code: order.code, requested: order.data?.requestedQuantity, fulfilled: order.data?.fulfilledQuantity, unitPriceCents: order.data?.unitPriceCents, rationingPct: order.data?.rationingPct, costCents: order.data?.costCents, cashDelta: accountBalanceCents(st().ledger, 'cash') - beforeOrder });

const forged = await invokeTool(session, 'order_input', { product: 'diesel', quantity: 1000, priceCents: 1 });
log('DAY2_FORGED_ORDER', { code: forged.code, unitPriceCents: forged.data?.unitPriceCents, ignoredArgs: forged.data?.ignoredArgs, cashDelta: accountBalanceCents(st().ledger, 'cash') - beforeOrder });

let lastLogged = 0;
for (let step = 0; step < 400; step += 1) {
  const res = await invokeTool(session, 'advance_one_day');
  const clock = st().clock;
  if (clock.day !== lastLogged && (clock.day === 30 || clock.day === 2) && clock.yearIndex === 0) {
    lastLogged = clock.day;
  }
  if (clock.yearIndex === 0 && (clock.day === 30 || clock.day === 180 || clock.day === 365)) {
    log(`DAY${clock.day}_SNAP`, snap(`day ${clock.day} morning`));
    if (clock.day === 30) {
      log('DAY30_SHOCKS', (await invokeTool(session, 'get_supply_shocks', {})).data);
      const imDay30 = await invokeTool(session, 'get_input_market', {});
      log('DAY30_DIESEL_QUOTE', (imDay30.data?.products ?? []).find((p: any) => p.productId === 'diesel'));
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
