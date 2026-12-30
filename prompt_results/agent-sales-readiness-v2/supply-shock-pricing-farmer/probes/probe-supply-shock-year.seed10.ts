/**
 * Fixed-seed (seed 10) full-year dispatcher probe for the supply-shock lens.
 *
 * Seed 10 is the first seed whose catalog `shock-fuel-rationing` annual draw
 * fires in year 0 (day 1 Night). It walks the public tool surface for a full
 * 365-day season:
 *   - get_supply_shocks / get_input_market before and after the roll
 *   - rerouted diesel input order during the shock (1.5x, 60% rationing)
 *   - caller-supplied price ignored; engine quote settles cash
 *   - corn output sale during the fuel shock (price unaffected)
 *   - shock expiry, post-shock baseline quote, year-end cash/NAV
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

// Start-of-year shock lottery runs on the first Night tick.
await invokeTool(session, 'advance_one_day');
log('DAY2_SHOCKS', (await invokeTool(session, 'get_supply_shocks', {})).data);
const imDay2 = await invokeTool(session, 'get_input_market', {});
log('DAY2_QUOTES', (imDay2.data?.products ?? [])
  .filter((p: any) => p.productId === 'diesel' || p.category === 'fertilizer')
  .map((p: any) => ({ productId: p.productId, base: p.basePriceCents, unit: p.unitPriceCents, mult: p.priceMultiplier, ration: p.rationingPct, avail: p.available, shockIds: p.shockIds, priceShock: p.priceShockApplied })));
log('DAY2_MARKET', { corn: st().market?.pricesCents?.corn, dieselMarket: st().market?.pricesCents?.['diesel'] ?? null });

// Forged caller price on the input order is ignored in favour of the engine quote.
const beforeForged = accountBalanceCents(st().ledger, 'cash');
const forged = await invokeTool(session, 'order_input', { product: 'diesel', quantity: 1000, priceCents: 1 });
log('FORGED_ORDER', { code: forged.code, unitPriceCents: forged.data?.unitPriceCents, priceMultiplier: forged.data?.priceMultiplier, ignoredArgs: forged.data?.ignoredArgs, cashDelta: accountBalanceCents(st().ledger, 'cash') - beforeForged });

// Real order against the rationed supply.
const beforeOrder = accountBalanceCents(st().ledger, 'cash');
const order = await invokeTool(session, 'order_input', { product: 'diesel', quantity: 45000 });
log('REAL_ORDER', { code: order.code, requested: order.data?.requestedQuantity, fulfilled: order.data?.fulfilledQuantity, unitPriceCents: order.data?.unitPriceCents, rationingPct: order.data?.rationingPct, costCents: order.data?.costCents, cashDelta: accountBalanceCents(st().ledger, 'cash') - beforeOrder });

// Sell corn during the fuel shock in the evening window.
await invokeTool(session, 'end_phase'); // afternoon
await invokeTool(session, 'end_phase'); // evening
const beforeSale = accountBalanceCents(st().ledger, 'cash');
const sale = await invokeTool(session, 'sell_spot', { crop: 'corn', lotId: 'L-SHOCK-CORN', quantity: 500, priceCents: 999999 });
log('DAY2_EVENING_CORN_SALE', { code: sale.code, priceCentsPerUnit: sale.data?.priceCentsPerUnit ?? sale.data?.unitPriceCents ?? null, grossCents: sale.data?.grossCents ?? sale.data?.valueCents ?? null, cashDelta: accountBalanceCents(st().ledger, 'cash') - beforeSale, corn: st().market?.pricesCents?.corn, shockActive: (st().supplyShocks?.records ?? []).filter((r: any) => r.status === 'active').map((r: any) => r.shockId) });
await invokeTool(session, 'end_phase'); // night -> day 3 morning

log('DAY3_MORNING', snap('day3 morning'));

// Walk to day 30 (shock expires day 29) and check the quote resets.
for (let day = 3; day < 30; day += 1) await invokeTool(session, 'advance_one_day');
log('DAY30_SHOCKS', (await invokeTool(session, 'get_supply_shocks', {})).data);
const imDay30 = await invokeTool(session, 'get_input_market', {});
log('DAY30_DIESEL_QUOTE', (imDay30.data?.products ?? []).find((p: any) => p.productId === 'diesel'));

// Walk out the remainder of the 365-day season.
for (let day = 30; day < 365; day += 1) {
  await invokeTool(session, 'advance_one_day');
  if (day % 60 === 0) log(`DAY${day + 1}_SNAP`, snap(`day ${day + 1}`));
}
log('DAY365_END', snap('year 0 end'));
log('FINAL_SHOCKS', (await invokeTool(session, 'get_supply_shocks', {})).data);
