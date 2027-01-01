/**
 * Post-implementation fixed-seed (seed 1) probe for the cull-cow-sale lens:
 * shared quote parity across outlets, observation discovery, status fields,
 * transport welfare on cull_livestock, canonical enabling tool and the
 * deterministic settlement ticket.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/45-cull-cow-sale-farmer/probes/probe-v2-fixed.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(s: Session, name: string, args: any) {
  (s as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(s, name, args, `v2-fixed-${seq}`);
}

const herd = (id: string) => ({
  id, speciesId: 'dairy_cow', head: 5, valueCents: 350000,
  feedReserveKg: 0, feedReserveValueCents: 0, waterReserveL: 0,
  healthPct: 100, productUnits: 0, manureKg: 0, daysSinceBirth: 400,
  avgWeightKg: 650, conditionScore: 2, scc: 900, lactationDay: 120,
});

const run = await createRun({ seed: '1' });
const session = createSession(run);
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    livestock: [
      ...session.run.state.livestock,
      herd('H-V2-A'), herd('H-V2-B'), herd('H-V2-C'),
    ],
  },
} as any;

const obs: any = await call(session, 'get_observation', {});
console.log('observation sales.culls present:', Array.isArray(obs.data?.sales?.culls));
console.log('sell_cull opportunity:', JSON.stringify(
  (obs.data?.opportunities ?? []).find((o: any) => o.id === 'sell_cull'),
));

const status: any = await call(session, 'get_herd_status', { herdId: 'H-V2-A' });
const h = status.data?.herds?.[0];
console.log('status cull read:', JSON.stringify({
  daysSinceBirth: h?.daysSinceBirth,
  cullClass: h?.cullClass,
  monthsLate: h?.monthsLate,
  cullQuoteCentsPerHead: h?.cullQuoteCentsPerHead,
}));

const quote: any = await call(session, 'get_cull_quote', { herdId: 'H-V2-A' });
console.log('get_cull_quote:', JSON.stringify({
  cullClass: quote.data?.cullClass,
  priceCentsPerHead: quote.data?.priceCentsPerHead,
  enablingTool: quote.data?.enablingTool,
}));

const cull: any = await call(session, 'cull_livestock', {
  herdId: 'H-V2-A', headCount: 5,
});
const sell: any = await call(session, 'manage_livestock', {
  action: 'sell', herdId: 'H-V2-B', head: 5,
});
console.log('outlet price parity:', cull.data?.priceCentsPerHead, sell.data?.priceCentsPerHead,
  'equal=', cull.data?.priceCentsPerHead === sell.data?.priceCentsPerHead);
console.log('settlement tickets:', cull.data?.settlementTicketId, sell.data?.settlementTicketId);

const careful: any = await call(session, 'cull_livestock', {
  herdId: 'H-V2-C', headCount: 5, transportCondition: 'careful', transportHours: 4,
});
console.log('cull_livestock careful payout:', careful.data?.payoutCents);

const run2 = await createRun({ seed: '1' });
const session2 = createSession(run2);
session2.run = {
  ...session2.run,
  state: {
    ...session2.run.state,
    livestock: [...session2.run.state.livestock, herd('H-V2-P')],
  },
} as any;
const poor: any = await call(session2, 'cull_livestock', {
  herdId: 'H-V2-P', headCount: 5, transportCondition: 'poor', transportHours: 12,
});
console.log('cull_livestock poor payout:', poor.data?.payoutCents,
  'violation=', poor.data?.welfareViolation, 'score=', poor.data?.transportScore);
