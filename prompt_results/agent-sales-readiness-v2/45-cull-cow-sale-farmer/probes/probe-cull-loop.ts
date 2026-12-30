/**
 * Fixed-seed (seed 1) dispatcher probe of the cull-sale loop:
 * observation orientation, cull quote, manage_livestock action:sell settlement,
 * caller price rejection and cull-class upgrade rejection.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/45-cull-cow-sale-farmer/probes/probe-cull-loop.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { listTools } from '../../../../src/farmbench/tools/registry.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';

type Session = ReturnType<typeof createSession>;
const stateOf = (s: Session) => s.run.state as any;
let seq = 0;
async function call(s: Session, name: string, args: any) {
  (s as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(s, name, args, `cull-probe-${seq}`);
}

const run = await createRun({ seed: '1' });
const session = createSession(run);
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    livestock: [
      ...session.run.state.livestock,
      {
        id: 'H-D1', speciesId: 'dairy_cow', head: 5, valueCents: 350000,
        feedReserveKg: 0, feedReserveValueCents: 0, waterReserveL: 0,
        healthPct: 100, productUnits: 0, manureKg: 0, daysSinceBirth: 400,
        avgWeightKg: 650, conditionScore: 3, scc: 900, mastitis: 0,
        lactationDay: 120,
      },
    ],
  },
} as any;

console.log('tools registered:', ['manage_livestock', 'cull_livestock', 'get_cull_quote', 'get_observation']
  .map((n) => `${n}=${listTools().some((t) => t.name === n)}`).join(' '));

const obs = await call(session, 'get_observation', {});
const obsData: any = obs.data;
console.log('obs code:', obs.code);
console.log('obs sales keys:', Object.keys(obsData?.sales ?? {}).join(','));
console.log('obs sales.culls:', JSON.stringify(obsData?.sales?.culls));

const q = await call(session, 'get_cull_quote', { herdId: 'H-D1' });
console.log('get_cull_quote:', q.code, JSON.stringify(q.data));

const cashBefore = accountBalanceCents(stateOf(session).ledger, 'cash');
const sell = await call(session, 'manage_livestock', {
  action: 'sell', herdId: 'H-D1', head: 5,
  priceCentsPerHead: 1, priceCentsPerKg: 1, cullClass: 'prime', monthsLate: 0,
  transportCondition: 'poor', transportHours: 12, commissionBps: 500,
});
console.log('manage_livestock sell code:', sell.code);
console.log('manage_livestock sell data:', JSON.stringify(sell.data));
console.log('cash delta:', accountBalanceCents(stateOf(session).ledger, 'cash') - cashBefore);
const herdAfter = stateOf(session).livestock.find((h: any) => h.id === 'H-D1');
console.log('herd head after:', herdAfter?.head, 'valueCents:', herdAfter?.valueCents);
console.log('last movement:', JSON.stringify(herdAfter?.movements?.slice(-1)));
