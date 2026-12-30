/**
 * Fixed-seed (seed 1) probe of the two public cull outlets on identical herds:
 * cull_livestock (flat base value) vs manage_livestock action:sell (curve) and
 * the manage_markets action:weight advice that names both.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/45-cull-cow-sale-farmer/probes/probe-outlet-divergence.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(s: Session, name: string, args: any) {
  (s as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(s, name, args, `cull-div-${seq}`);
}

const run = await createRun({ seed: '1' });
const session = createSession(run);
const mk = (id: string) => ({
  id, speciesId: 'dairy_cow', head: 5, valueCents: 350000,
  feedReserveKg: 0, feedReserveValueCents: 0, waterReserveL: 0,
  healthPct: 100, productUnits: 0, manureKg: 0, daysSinceBirth: 400,
  avgWeightKg: 650, conditionScore: 2, scc: 900, lactationDay: 120,
});
session.run = {
  ...session.run,
  state: { ...session.run.state, livestock: [...session.run.state.livestock, mk('H-A'), mk('H-B')] },
} as any;

const adv: any = await call(session, 'manage_markets', { action: 'weight', herdId: 'H-A' });
console.log('advice outlets:', JSON.stringify(adv.data.outlets));
console.log('advice limitPriceCentsPerHead:', adv.data.recommendation?.limitPriceCentsPerHead);

const cash0 = accountBalanceCents(session.run.state.ledger, 'cash');
const cull: any = await call(session, 'cull_livestock', { herdId: 'H-A', headCount: 5 });
console.log('cull_livestock:', cull.code, JSON.stringify(cull.data));
console.log('cull_livestock cash delta:', accountBalanceCents(session.run.state.ledger, 'cash') - cash0);

const sell: any = await call(session, 'manage_livestock', { action: 'sell', herdId: 'H-B', head: 5 });
console.log('manage_livestock sell:', sell.code, JSON.stringify(sell.data));
