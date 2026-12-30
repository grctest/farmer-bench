/**
 * Fixed-seed (seed 1) probe of the geometric concession schedule and of what
 * the public observation exposes before a negotiated sale.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/44-negotiated-sale-farmer/probes/probe-concession-schedule.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { counterQuoteForRound, seededReservationPriceCents } from '../../../../src/farmbench/engine/negotiation.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const stateOf = () => session.run.state as any;

session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    inventory: [
      ...stateOf().inventory,
      { id: 'LOT-NEG-2', productId: 'corn', quantity: 10000, unit: 'bu', valueCents: 4_600_000, grade: 'US No. 1' },
    ],
  },
} as typeof session.run;

const opened = await invokeTool(session, 'open_negotiation', {
  profileId: 'neg-buyer-standard',
  subjectKind: 'output',
  subjectId: 'LOT-NEG-2',
});
const sessionId = (opened.data as any).session.id;
const persisted0 = stateOf().negotiation.sessions.find((s: any) => s.id === sessionId);
const profile = run.catalog.negotiation.profiles.find((p: any) => p.id === 'neg-buyer-standard');
const inputs = {
  seed: persisted0.runSeed,
  sessionId,
  profile,
  subjectKind: 'output' as const,
  fairPriceCents: persisted0.fairPriceCents,
  relationshipScore: persisted0.relationshipScore,
  openedDay: persisted0.openedDay,
};

console.log('engine reservation:', seededReservationPriceCents(inputs));
console.log('engine opening quote:', counterQuoteForRound({ ...inputs, round: 1 }));
console.log('engine counter schedule:');
for (let round = 1; round <= 4; round += 1) {
  console.log(`  round=${round} counter=${counterQuoteForRound({ ...inputs, round })}`);
}

console.log('\npublic session before offers:', JSON.stringify((opened.data as any).session));

console.log('\n=== high-ask negotiation rounds (ask 900) ===');
const rows: any[] = [];
for (let i = 1; i <= 5; i += 1) {
  const res = await invokeTool(session, 'make_negotiation_offer', {
    sessionId,
    priceCents: 900,
    quantity: 1000,
    unit: 'bu',
  });
  const persisted = stateOf().negotiation.sessions.find((s: any) => s.id === sessionId);
  rows.push({
    attempt: i,
    code: res.code,
    counterOfferCents: (res.data as any)?.counterOfferCents,
    status: persisted.status,
    relationshipScore: persisted.relationshipScore,
    offers: persisted.offers.map((o: any) => ({ round: o.round, by: o.by, priceCents: o.priceCents })),
  });
  console.log(JSON.stringify(rows[rows.length - 1]));
  if (persisted.status !== 'open') break;
}

console.log('\n=== public offer list truncation ===');
const last = stateOf().negotiation.sessions.find((s: any) => s.id === sessionId);
const status = await invokeTool(session, 'get_negotiation_status', { sessionId });
console.log('status session offers:', JSON.stringify((status.data as any).sessions[0]?.offers));
console.log('persisted offer count:', last.offers.length);

console.log('\n=== observation before any sale ===');
const obs = await invokeTool(session, 'get_observation', {});
console.log('observation code:', obs.code);
const obsJson = JSON.stringify(obs.data);
console.log('observation keys:', Object.keys(obs.data as any).join(','));
for (const needle of ['negotiat', 'reservation', 'buyerStanding', 'saleableLots', 'enablingTool']) {
  console.log(`observation mentions ${needle}:`, obsJson.includes(needle));
}
console.log('observation length:', obsJson.length);
if ((obs.data as any).sales !== undefined) {
  console.log('sales slice keys:', Object.keys((obs.data as any).sales).join(','));
  console.log('sales slice:', JSON.stringify((obs.data as any).sales).slice(0, 2000));
}
