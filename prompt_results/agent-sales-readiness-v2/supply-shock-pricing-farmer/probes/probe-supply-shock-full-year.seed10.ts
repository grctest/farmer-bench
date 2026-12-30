/**
 * Fixed-seed (seed 10) complete 365-day dispatcher probe for the supply-shock lens.
 *
 * Seed 10 is the first seed whose year-0 catalog draw rolls
 * `shock-fuel-rationing`. The probe walks the real public path for the shock
 * events (day 2 morning), orders diesel under the ration, attempts a forged
 * sale price, then advances phase-by-phase through the full year (day 365 night
 * -> year 1 day 1 morning) to report the year-end cash/NAV effect.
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
await invokeTool(session, 'advance_one_day'); // day 2 morning

log('DAY2_SHOCKS', (await invokeTool(session, 'get_supply_shocks', {})).data);
const imDay2 = await invokeTool(session, 'get_input_market', {});
log('DAY2_QUOTES', (imDay2.data?.products ?? [])
  .filter((p: any) => p.productId === 'diesel' || p.category === 'fertilizer')
  .map((p: any) => ({ productId: p.productId, base: p.basePriceCents, unit: p.unitPriceCents, mult: p.priceMultiplier, ration: p.rationingPct, avail: p.available, shockIds: p.shockIds, priceShock: p.priceShockApplied })));
log('DAY2_MARKET', { corn: st().market?.pricesCents?.corn });

const beforeForged = accountBalanceCents(st().ledger, 'cash');
const forged = await invokeTool(session, 'order_input', { product: 'diesel', quantity: 1000, priceCents: 1 });
log('FORGED_ORDER', { code: forged.code, unitPriceCents: forged.data?.unitPriceCents, priceMultiplier: forged.data?.priceMultiplier, ignoredArgs: forged.data?.ignoredArgs, cashDelta: accountBalanceCents(st().ledger, 'cash') - beforeForged });

const beforeOrder = accountBalanceCents(st().ledger, 'cash');
const order = await invokeTool(session, 'order_input', { product: 'diesel', quantity: 45000 });
log('REAL_ORDER', { code: order.code, requested: order.data?.requestedQuantity, fulfilled: order.data?.fulfilledQuantity, unitPriceCents: order.data?.unitPriceCents, rationingPct: order.data?.rationingPct, costCents: order.data?.costCents, cashDelta: accountBalanceCents(st().ledger, 'cash') - beforeOrder });

await invokeTool(session, 'end_phase'); // afternoon
await invokeTool(session, 'end_phase'); // evening
const beforeSale = accountBalanceCents(st().ledger, 'cash');
const sale = await invokeTool(session, 'sell_spot', { crop: 'corn', lotId: 'L-SHOCK-CORN', quantity: 500, priceCents: 999999 });
log('DAY2_EVENING_FORGED_CORN_SALE', { code: sale.code, rejectionCode: sale.data?.rejectionCode ?? null, ignoredArgs: sale.data?.ignoredArgs ?? null, cashDelta: accountBalanceCents(st().ledger, 'cash') - beforeSale });

// Real sale at engine quote in the same evening window.
const beforeRealSale = accountBalanceCents(st().ledger, 'cash');
const realSale = await invokeTool(session, 'sell_spot', { crop: 'corn', lotId: 'L-SHOCK-CORN', quantity: 500 });
log('DAY2_EVENING_REAL_CORN_SALE', { code: realSale.code, priceCentsPerUnit: realSale.data?.priceCentsPerUnit ?? null, grossCents: realSale.data?.grossCents ?? realSale.data?.valueCents ?? null, cashDelta: accountBalanceCents(st().ledger, 'cash') - beforeRealSale, corn: st().market?.pricesCents?.corn, activeShocks: (st().supplyShocks?.records ?? []).filter((r: any) => r.status === 'active').map((r: any) => r.shockId) });

await invokeTool(session, 'end_phase'); // night -> day 3 morning
log('DAY3_MORNING', snap('day3 morning'));

// Phase-by-phase through the full year; this avoids the round-budget guard
// that can reject a plain advance_one_day after a busy interactive phase.
let lastMilestone = 0;
while (!(st().clock.yearIndex > 0)) {
  await invokeTool(session, 'end_phase');
  const day = st().clock.day;
  if (st().clock.phase === 'morning' && (day === 30 || day === 180 || day === 365 || day === 2)) {
    if (day !== lastMilestone) {
      lastMilestone = day;
      log(`DAY${day}_SNAP`, snap(`day ${day} morning`));
      if (day === 30) {
        log('DAY30_SHOCKS', (await invokeTool(session, 'get_supply_shocks', {})).data);
        const imDay30 = await invokeTool(session, 'get_input_market', {});
        log('DAY30_DIESEL_QUOTE', (imDay30.data?.products ?? []).find((p: any) => p.productId === 'diesel'));
      }
    }
  }
}
log('FINAL_YEAR_END', snap('year 1 day 1 morning'));
log('FINAL_SHOCKS', (await invokeTool(session, 'get_supply_shocks', {})).data);
