/**
 * Fixed-seed (seed 1) probe of the cull-sale gates and transport welfare:
 * arrival standstill, treatment withdrawal, careful vs poor transport net,
 * buyer standing move and ledger balance.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/45-cull-cow-sale-farmer/probes/probe-gates-and-transport.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { accountBalanceCents, assertLedgerBalanced } from '../../../../src/farmbench/engine/ledger.ts';
import { getBuyerStanding } from '../../../../src/farmbench/engine/buyer-standing.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(s: Session, name: string, args: any) {
  (s as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(s, name, args, `cull-gate-${seq}`);
}

const baseHerd = (over: any) => ({
  id: 'H-X', speciesId: 'dairy_cow', head: 5, valueCents: 350000,
  feedReserveKg: 0, feedReserveValueCents: 0, waterReserveL: 0,
  healthPct: 100, productUnits: 0, manureKg: 0, daysSinceBirth: 400,
  avgWeightKg: 650, conditionScore: 3, scc: 900, lactationDay: 120,
  ...over,
});

const run = await createRun({ seed: '1' });
const s = createSession(run);
s.run = {
  ...s.run,
  state: {
    ...s.run.state,
    livestock: [
      ...s.run.state.livestock,
      baseHerd({
        id: 'H-SS',
        movements: [{ id: 'MV-1', kind: 'purchase', head: 5, yearIndex: 0, day: 1, premisesId: 'P-1', note: 'bought today' }],
      }),
      baseHerd({
        id: 'H-WD',
        treatments: [{ id: 'TRT-1', groupId: 'H-WD', product: 'x', startedTick: 0, withdrawalTicks: 8 }],
      }),
    ],
  },
} as any;

const ss: any = await call(s, 'manage_livestock', { action: 'sell', herdId: 'H-SS', head: 5 });
console.log('standstill:', ss.code, JSON.stringify(ss.data));
const wd: any = await call(s, 'manage_livestock', { action: 'sell', herdId: 'H-WD', head: 5 });
console.log('withdrawal:', wd.code, JSON.stringify(wd.data));

s.run = {
  ...s.run,
  state: { ...s.run.state, livestock: [...s.run.state.livestock, baseHerd({ id: 'H-A' }), baseHerd({ id: 'H-B' })] },
} as any;
const standing0 = getBuyerStanding(s.run.state, 'livestock_buyer');
const careful: any = await call(s, 'manage_livestock', { action: 'sell', herdId: 'H-A', head: 5, transportCondition: 'careful', transportHours: 4 });
const poor: any = await call(s, 'manage_livestock', { action: 'sell', herdId: 'H-B', head: 5, transportCondition: 'poor', transportHours: 12 });
console.log('careful net:', careful.data.netRevenueCents, 'poor net:', poor.data.netRevenueCents, 'violation:', poor.data.welfareViolation);
const standing1 = getBuyerStanding(s.run.state, 'livestock_buyer');
console.log('standing before:', JSON.stringify(standing0), 'after:', JSON.stringify(standing1));
try { assertLedgerBalanced(s.run.state.ledger); console.log('ledger balanced: yes'); } catch (e) { console.log('ledger balanced: NO', String(e)); }
console.log('cash:', accountBalanceCents(s.run.state.ledger, 'cash'));
