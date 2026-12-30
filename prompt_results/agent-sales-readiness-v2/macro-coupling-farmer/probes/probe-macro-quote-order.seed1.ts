/**
 * Fixed-seed (seed 1) live quote/order probe.
 * Advances five real dispatcher days to the evening close of day 5 (corn 475
 * vs 460 base, +3.26%), then reads the macro-coupled quotes, places real
 * orders for indexed inputs, and confirms the engine quote — not a caller
 * price — is what debits cash and is booked into inventory/NAV.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state as any;
const cash = () => accountBalanceCents(st().ledger, 'cash');

for (let i = 0; i < 5; i += 1) await invokeTool(session, 'advance_one_day');

const prices = await invokeTool(session, 'get_market_prices', {});
const market = prices.data ?? {};
const cornPrice = market.pricesCents?.corn;
const cornBase = market.priceProfiles?.corn?.basePriceCents;
const expectedMove = ((cornPrice - cornBase) / cornBase) * 100;
const input = await invokeTool(session, 'get_input_market', {});
const quoteOf = (id: string) => (input.data?.products ?? []).find((q: any) => q.productId === id);

const before = { cash: cash(), nav: computeNav(st()).total };
const fertQuote = quoteOf('fertilizer-n');
const dieselQuote = quoteOf('diesel');
const chemQuote = quoteOf('herbicide-broadleaf');

const fertOrder = await invokeTool(session, 'order_input', { product: 'fertilizer-n', quantity: 1000 });
const dieselOrder = await invokeTool(session, 'order_input', { product: 'diesel', quantity: 500 });
const afterOrders = { cash: cash(), nav: computeNav(st()).total };
const scheduled = (st().scheduled ?? []).filter((s: any) => s.kind === 'input_order').map((s: any) => ({
  id: s.id, productId: s.productId, quantity: s.quantity, amountCents: s.amountCents, dueDay: s.dueDay,
}));

// Deliver next morning and check the inventory cost booked from the quote.
await invokeTool(session, 'advance_one_day');
const fertLots = (st().inventory ?? []).filter((l: any) => l.productId === 'fertilizer-n').map((l: any) => ({
  id: l.id, quantity: l.quantity, unit: l.unit, valueCents: l.valueCents,
  impliedUnitCents: Math.round(l.valueCents / l.quantity),
}));
const dieselLots = (st().inventory ?? []).filter((l: any) => l.productId === 'diesel' && !['L-001'].includes(l.id)).map((l: any) => ({
  id: l.id, quantity: l.quantity, unit: l.unit, valueCents: l.valueCents,
  impliedUnitCents: Math.round(l.valueCents / l.quantity),
}));

const out = {
  clock: { yearIndex: st().clock.yearIndex, day: st().clock.day, phase: st().clock.phase },
  marketClose: { cornPrice, cornBase, expectedMove: Math.round(expectedMove * 100) / 100 },
  quotes: [fertQuote, dieselQuote, chemQuote].map((q: any) => ({
    productId: q.productId, basePriceCents: q.basePriceCents, unitPriceCents: q.unitPriceCents,
    priceIndexId: q.priceIndexId, commodityMovePct: q.commodityMovePct,
    betaCommodity: q.betaCommodity, betaEnergy: q.betaEnergy, energyMovePct: q.energyMovePct,
    supplierStandingPriceMultiplier: q.supplierStandingPriceMultiplier,
    priceShockApplied: q.priceShockApplied,
  })),
  orders: {
    fertilizer: { code: fertOrder.code, unitPriceCents: fertOrder.data?.unitPriceCents, commodityMovePct: fertOrder.data?.commodityMovePct, betaCommodity: fertOrder.data?.betaCommodity, betaEnergy: fertOrder.data?.betaEnergy, energyMovePct: fertOrder.data?.energyMovePct, costCents: fertOrder.data?.costCents, grossCostCents: fertOrder.data?.grossCostCents, discountCents: fertOrder.data?.discountCents, fulfilledQuantity: fertOrder.data?.fulfilledQuantity, priceShockApplied: fertOrder.data?.priceShockApplied },
    diesel: { code: dieselOrder.code, unitPriceCents: dieselOrder.data?.unitPriceCents, commodityMovePct: dieselOrder.data?.commodityMovePct, costCents: dieselOrder.data?.costCents, fulfilledQuantity: dieselOrder.data?.fulfilledQuantity, priceShockApplied: dieselOrder.data?.priceShockApplied },
  },
  cash: { before: before.cash, afterOrders: afterOrders.cash, cashDelta: afterOrders.cash - before.cash, expectedDebit: (fertOrder.data?.costCents ?? 0) + (dieselOrder.data?.costCents ?? 0) },
  nav: { before: before.nav, afterOrders: afterOrders.nav, afterDelivery: computeNav(st()).total },
  scheduled,
  deliveredLots: { fertilizer: fertLots, diesel: dieselLots },
};
console.log(JSON.stringify(out, null, 2));
