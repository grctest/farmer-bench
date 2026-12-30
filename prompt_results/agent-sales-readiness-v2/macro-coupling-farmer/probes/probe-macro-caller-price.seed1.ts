/**
 * Fixed-seed (seed 1) caller-price rejection probe.
 * At the day-5 evening close (corn 475, +3.26% over the 460 base) the agent
 * tries each caller-price channel separately so the boundary response is
 * unambiguous: the engine quote must win and any discarded arg must be echoed.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state as any;
const cash = () => accountBalanceCents(st().ledger, 'cash');
for (let i = 0; i < 5; i += 1) await invokeTool(session, 'advance_one_day');

const summary = (r: any) => ({
  code: r.code,
  data: r.data,
});

const quoteRead = await invokeTool(session, 'get_input_market', {});
const honestQuote: any = (quoteRead.data?.products ?? []).find((q: any) => q.productId === 'fertilizer-n');

const readForgedMove = await invokeTool(session, 'get_input_market', { commodityMovePct: -95, corn: 1 });
const readForgedPrice = await invokeTool(session, 'get_input_market', { priceCents: 1, unitPriceCents: 1 });

const beforeOrder = cash();
const orderPriceOnly = await invokeTool(session, 'order_input', { product: 'fertilizer-n', quantity: 100, priceCents: 1 });
const afterOrderPriceOnly = cash();
const orderForgedMove = await invokeTool(session, 'order_input', { product: 'fertilizer-n', quantity: 100, commodityMovePct: -95 });
const orderForgedUnit = await invokeTool(session, 'order_input', { product: 'fertilizer-n', quantity: 100, unitPriceCents: 1, macroAdjustedUnitPriceCents: 1 });

(session.run as any).state = {
  ...session.run.state,
  inventory: [
    ...session.run.state.inventory,
    { id: 'L-FORGED-SALE', productId: 'corn', quantity: 500, unit: 'bu', grade: 'US No. 1', moisturePct: 14, storageStructureId: 'elevator', valueCents: 500 * 460 },
  ],
};
await invokeTool(session, 'end_phase'); // afternoon
await invokeTool(session, 'end_phase'); // evening
const beforeSale = cash();
const forgedSale = await invokeTool(session, 'sell_spot', { lotId: 'L-FORGED-SALE', crop: 'corn', quantity: 100, priceCents: 999999 });
const afterSale = cash();
const honestSale = await invokeTool(session, 'sell_spot', { lotId: 'L-FORGED-SALE', crop: 'corn', quantity: 100 });
const afterHonestSale = cash();

const out = {
  clock: { yearIndex: st().clock.yearIndex, day: st().clock.day, phase: st().clock.phase },
  honestQuote: { unitPriceCents: honestQuote?.unitPriceCents, commodityMovePct: honestQuote?.commodityMovePct },
  readTool: {
    forgedMove: { code: readForgedMove.code, quoteCommodityMovePct: (readForgedMove.data?.products ?? []).find((q: any) => q.productId === 'fertilizer-n')?.commodityMovePct, ignoredArgs: readForgedMove.data?.ignoredArgs ?? null },
    forgedPrice: { code: readForgedPrice.code, unitPriceCents: (readForgedPrice.data?.products ?? []).find((q: any) => q.productId === 'fertilizer-n')?.unitPriceCents, ignoredArgs: readForgedPrice.data?.ignoredArgs ?? null, issues: readForgedPrice.data?.issues ?? null },
  },
  orderTool: {
    priceCentsOnly: { code: orderPriceOnly.code, unitPriceCents: orderPriceOnly.data?.unitPriceCents, costCents: orderPriceOnly.data?.costCents, cashDelta: afterOrderPriceOnly - beforeOrder, ignoredArgs: orderPriceOnly.data?.ignoredArgs ?? null },
    forgedMove: { code: orderForgedMove.code, issues: orderForgedMove.data?.issues ?? null },
    forgedUnit: { code: orderForgedUnit.code, issues: orderForgedUnit.data?.issues ?? null },
  },
  saleTool: {
    forgedPrice: { code: forgedSale.code, rejectionCode: forgedSale.data?.rejectionCode ?? null, cashDelta: afterSale - beforeSale, ignoredArgs: forgedSale.data?.ignoredArgs ?? null },
    honestSale: { code: honestSale.code, priceCentsPerUnit: honestSale.data?.priceCentsPerUnit ?? honestSale.data?.unitPriceCents ?? null, cashDelta: afterHonestSale - afterSale },
  },
};
console.log(JSON.stringify(out, null, 2));
