/**
 * Fixed-seed (seed 10) sale-during-shock probe.
 * Seed 10 has an active fuel shock on day 2; verify the engine corn quote is
 * unaffected by the fuel shock, a forged price is rejected, and a real corn
 * sale settles cash at the engine quote.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '10' });
const session = createSession(run);
const st = () => session.run.state as any;
(session.run as any).state = {
  ...session.run.state,
  inventory: [
    ...session.run.state.inventory,
    { id: 'L-000-CORN', productId: 'corn', quantity: 1000, unit: 'bu', grade: 'US No. 1', valueCents: 1000 * 500 },
  ],
};
await invokeTool(session, 'advance_one_day'); // day 2 morning
const obs = await invokeTool(session, 'get_observation', {});
const out: any = {
  day2ShockNotice: (obs.data?.notices ?? []).filter((n: any) => String(n.code ?? '').includes('SHOCK')),
  saleableLots: (obs.data?.sales?.saleableLots ?? []).slice(0, 5).map((l: any) => ({ lotId: l.lotId, quantity: l.quantity, netQuoteCentsPerUnit: l.netQuoteCentsPerUnit, buyerStandingMultiplier: l.buyerStandingMultiplier, enablingTool: l.enablingTool })),
  cornBefore: st().market?.pricesCents?.corn,
};
await invokeTool(session, 'end_phase'); // afternoon
await invokeTool(session, 'end_phase'); // evening
const cashBeforeForged = accountBalanceCents(st().ledger, 'cash');
const forged = await invokeTool(session, 'sell_spot', { crop: 'corn', lotId: 'L-000-CORN', quantity: 100, priceCents: 999999 });
out.forgedSale = { code: forged.code, rejectionCode: forged.data?.rejectionCode ?? null, ignoredArgs: forged.data?.ignoredArgs ?? null, cashDelta: accountBalanceCents(st().ledger, 'cash') - cashBeforeForged };
const cashBeforeSale = accountBalanceCents(st().ledger, 'cash');
const sale = await invokeTool(session, 'sell_spot', { crop: 'corn', lotId: 'L-000-CORN', quantity: 100 });
out.realSale = { code: sale.code, data: sale.data, cashDelta: accountBalanceCents(st().ledger, 'cash') - cashBeforeSale, cashAfter: accountBalanceCents(st().ledger, 'cash'), cornAfter: st().market?.pricesCents?.corn, shockStillActive: (st().supplyShocks?.records ?? []).filter((r: any) => r.status === 'active').map((r: any) => r.shockId) };
console.log(JSON.stringify(out, null, 2));
