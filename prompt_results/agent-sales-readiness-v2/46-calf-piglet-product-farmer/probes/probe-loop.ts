/**
 * Fixed-seed (seed 1) full young-stock loop probe:
 * wean -> process_livestock -> sell_product for beef-calf and piglet.
 *
 * Fixture: aged herds are injected so the wean gate can be reached without
 * running a 365-day tick loop. All sale-side calls are public tools.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/46-calf-piglet-product-farmer/probes/probe-loop.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { weightAtAgeKg } from '../../../../src/farmbench/engine/livestock-growth.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(s: Session, name: string, args: any) {
  (s as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(s, name, args, `loop-${seq}`);
}

const run = await createRun({ seed: '1' });
const session = createSession(run);
const st: any = session.run.state;
const baseHerd = {
  feedReserveKg: 200, feedReserveValueCents: 2000, waterReserveL: 200,
  healthPct: 100, productUnits: 0, manureKg: 0,
};
const beef = { ...baseHerd, id: 'H-BEEF', speciesId: 'beef_cow_calf', head: 6, valueCents: 900000, daysSinceBirth: 200, avgWeightKg: weightAtAgeKg('beef_cow_calf', 200) };
const swine = { ...baseHerd, id: 'H-SWINE', speciesId: 'swine', head: 10, valueCents: 300000, daysSinceBirth: 30, avgWeightKg: weightAtAgeKg('swine', 30) };
session.run = { ...session.run, state: { ...st, livestock: [...st.livestock, beef, swine] } } as any;

let r: any;
r = await call(session, 'manage_livestock', { action: 'wean', herdId: 'H-BEEF', headCount: 6 });
console.log('wean beef:', r.code, JSON.stringify(r.data));
r = await call(session, 'manage_livestock', { action: 'wean', herdId: 'H-SWINE', headCount: 10 });
console.log('wean swine:', r.code, JSON.stringify(r.data));

r = await call(session, 'process_livestock', { herdId: 'H-BEEF', headCount: 6 });
console.log('process beef:', r.code, JSON.stringify(r.data));
r = await call(session, 'process_livestock', { herdId: 'H-SWINE', headCount: 10 });
console.log('process swine:', r.code, JSON.stringify(r.data));

const inv = (session.run.state as any).inventory.filter((l: any) => ['beef-calf', 'piglet'].includes(l.productId));
console.log('inv lots:', JSON.stringify(inv.map((l: any) => ({ id: l.id, product: l.productId, qty: l.quantity, unit: l.unit, valueCents: l.valueCents, grade: l.grade, weanedPremiumCents: l.weanedPremiumCents }))));
console.log('herds after process:', JSON.stringify((session.run.state as any).livestock.map((h: any) => ({ id: h.id, species: h.speciesId, head: h.head }))));

const cash0 = (session.run.state as any).finance.cashCents;
r = await call(session, 'sell_product', { product: 'beef-calf', quantity: 6 });
console.log('sell beef-calf:', r.code, JSON.stringify({ unit: r.data?.priceCentsPerUnit, revenue: r.data?.revenueCents, book: r.data?.bookValueCents, weaned: r.data?.weanedHeadPremiumCents, ignored: r.data?.ignoredArgs, residuePassed: r.data?.residueTest?.passed }));
r = await call(session, 'sell_product', { product: 'piglet', quantity: 10 });
console.log('sell piglet:', r.code, JSON.stringify({ unit: r.data?.priceCentsPerUnit, revenue: r.data?.revenueCents, book: r.data?.bookValueCents, weaned: r.data?.weanedHeadPremiumCents, ignored: r.data?.ignoredArgs, residuePassed: r.data?.residueTest?.passed }));
console.log('cash delta:', (session.run.state as any).finance.cashCents - cash0);
console.log('inv after:', JSON.stringify((session.run.state as any).inventory.filter((l: any) => ['beef-calf', 'piglet'].includes(l.productId)).map((l: any) => ({ id: l.id, qty: l.quantity }))));
console.log('processor reputation:', JSON.stringify((session.run.state as any).reputation?.counterparties?.processor ?? (session.run.state as any).reputation));
