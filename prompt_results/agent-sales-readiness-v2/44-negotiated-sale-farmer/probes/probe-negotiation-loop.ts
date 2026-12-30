/**
 * Fixed-seed (seed 1) dispatcher probe of the negotiated-sale loop:
 * orientation, reservation secrecy, geometric concessions, offer persistence,
 * agreed price, hard band and settlement cash.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/44-negotiated-sale-farmer/probes/probe-negotiation-loop.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { availableToolsForState, listTools } from '../../../../src/farmbench/tools/registry.ts';
import { accountBalanceCents, assertLedgerBalanced } from '../../../../src/farmbench/engine/ledger.ts';
import { getBuyerStanding } from '../../../../src/farmbench/engine/buyer-standing.ts';

type Session = ReturnType<typeof createSession>;

const run = await createRun({ seed: '1' });
const session = createSession(run);
const stateOf = () => session.run.state as any;

const NEGOTIATION_TOOLS = [
  'get_negotiation_status',
  'open_negotiation',
  'make_negotiation_offer',
  'settle_negotiated_sale',
  'withdraw_negotiation',
  'reopen_negotiation',
];

console.log('=== 1. Tool exposure (seed 1, day 1) ===');
const allNames = new Set(listTools().map((t) => t.name));
const available = new Set(
  availableToolsForState(session.run.state, stateOf().clock.phase).map((t) => t.name),
);
for (const name of NEGOTIATION_TOOLS) {
  console.log(`${name}: registered=${allNames.has(name)} available@day1=${available.has(name)}`);
}
console.log('clock:', JSON.stringify(stateOf().clock));
console.log('market corn price:', stateOf().market?.pricesCents?.corn);

// Inject one conforming corn lot (10,000 bu) so the sale half of the loop has
// a real lot; the negotiation mechanics are unchanged by the injection.
const lot = {
  id: 'LOT-NEG-1',
  productId: 'corn',
  quantity: 10000,
  unit: 'bu',
  valueCents: 4_600_000,
  grade: 'US No. 1',
};
session.run = {
  ...session.run,
  state: { ...session.run.state, inventory: [...stateOf().inventory, lot] },
} as typeof session.run;

console.log('\n=== 2. Open negotiation (subject = lot, caller tries to set fairPriceCents) ===');
const opened = await invokeTool(session, 'open_negotiation', {
  profileId: 'neg-buyer-standard',
  subjectKind: 'output',
  subjectId: 'LOT-NEG-1',
  fairPriceCents: 1,
  relationshipScore: 100,
});
console.log('open code:', opened.code);
console.log('open data:', JSON.stringify(opened.data));
const openedSession = stateOf().negotiation?.sessions?.find((s: any) => s.id === (opened.data as any)?.session?.id);
console.log('persisted reservation (engine-internal only):', openedSession?.reservationPriceCents);
console.log('persisted fairPriceCents:', openedSession?.fairPriceCents);
console.log('persisted runSeed:', openedSession?.runSeed);
const publicSession = (opened.data as any)?.session;
console.log('public session keys:', Object.keys(publicSession ?? {}).join(','));
console.log('reservation leaked in public payload:', JSON.stringify(publicSession).includes('reservation') || JSON.stringify(publicSession).includes(String(openedSession?.reservationPriceCents)));

console.log('\n=== 3. Offers across rounds (geometric concession schedule) ===');
const sessionId = openedSession.id;
const counters: any[] = [];
let accepted = false;
let agreedPrice: number | null = null;
const reservations: number[] = [];
for (let round = 1; round <= 4 && !accepted; round += 1) {
  // Offer a low price to force a counter each round.
  const offerPrice = 300;
  const result = await invokeTool(session, 'make_negotiation_offer', {
    sessionId,
    priceCents: offerPrice,
    quantity: 1000,
    unit: 'bu',
  });
  const persisted = stateOf().negotiation.sessions.find((s: any) => s.id === sessionId);
  const data: any = result.data;
  counters.push({
    round,
    code: result.code,
    counterOfferCents: data?.counterOfferCents,
    status: persisted?.status,
    relationshipScore: persisted?.relationshipScore,
    offers: persisted?.offers?.length,
  });
  if (result.code === 'ACCEPTED') {
    accepted = true;
    agreedPrice = (data?.session?.agreedPriceCents) ?? null;
  }
}
console.log(JSON.stringify(counters, null, 2));
console.log('accepted:', accepted, 'agreedPrice:', agreedPrice);

// Chase the counter to acceptance: offer exactly the last counter.
let chaseRounds = 0;
while (!accepted && chaseRounds < 4) {
  const persisted = stateOf().negotiation.sessions.find((s: any) => s.id === sessionId);
  if (persisted?.status !== 'open') break;
  const lastCounter = [...persisted.offers].reverse().find((o: any) => o.by === 'counterparty');
  const offerPrice = lastCounter?.priceCents ?? 0;
  const res = await invokeTool(session, 'make_negotiation_offer', {
    sessionId,
    priceCents: offerPrice,
    quantity: 1000,
    unit: 'bu',
  });
  chaseRounds += 1;
  console.log(`chase round ${chaseRounds}: offer=${offerPrice} -> ${res.code} counter=${(res.data as any)?.counterOfferCents}`);
  if (res.code === 'ACCEPTED') {
    accepted = true;
    agreedPrice = (res.data as any)?.session?.agreedPriceCents ?? null;
  }
}
console.log('after chase: accepted=', accepted, 'agreedPrice=', agreedPrice);

console.log('\n=== 4. Agreed price vs engine mark / band ===');
const markCents = stateOf().market?.pricesCents?.corn;
const band = { min: Math.floor(markCents * 0.5), max: Math.ceil(markCents * 2) };
console.log('markCents:', markCents, 'band:', JSON.stringify(band), 'agreed:', agreedPrice, 'withinBand:', agreedPrice !== null && agreedPrice >= band.min && agreedPrice <= band.max);

console.log('\n=== 5. Settle with a caller-supplied priceCents=1 (must be ignored) ===');
const cashBefore = accountBalanceCents(stateOf().ledger, 'cash');
const standingBefore = getBuyerStanding(stateOf(), openedSession.counterpartyId);
const settled = await invokeTool(session, 'settle_negotiated_sale', {
  sessionId,
  priceCents: 1,
  lotId: 'LOT-NEG-1',
  quantity: 1000,
});
console.log('settle code:', settled.code);
console.log('settle data:', JSON.stringify(settled.data));
const after = stateOf();
const cashAfter = accountBalanceCents(after.ledger, 'cash');
const standingAfter = getBuyerStanding(after, openedSession.counterpartyId);
const lotAfter = after.inventory.find((l: any) => l.id === 'LOT-NEG-1');
console.log('cash before/after/delta:', cashBefore, cashAfter, cashAfter - cashBefore);
console.log('expected revenue:', (agreedPrice ?? 0) * 1000);
console.log('lot quantity after:', lotAfter?.quantity);
console.log('buyer standing before/after:', JSON.stringify(standingBefore), JSON.stringify(standingAfter));
console.log('finance.cashCents == ledger cash:', after.finance.cashCents === cashAfter);
assertLedgerBalanced(after.ledger);
console.log('ledger balanced: true');

console.log('\n=== 6. Settle again (double-settle guard) ===');
const again = await invokeTool(session, 'settle_negotiated_sale', { sessionId });
console.log('re-settle code:', again.code);

console.log('\n=== 7. Hard band: force an out-of-band accepted session ===');
const forced = {
  ...stateOf(),
  negotiation: {
    ...stateOf().negotiation,
    sessions: [
      ...stateOf().negotiation.sessions,
      {
        id: 'NEG-OUT-OF-BAND',
        counterpartyId: openedSession.counterpartyId,
        counterpartyKind: 'buyer',
        subjectKind: 'output',
        subjectId: 'LOT-NEG-1',
        fairPriceCents: markCents,
        runSeed: '1',
        status: 'accepted',
        openedYearIndex: 0,
        openedDay: 1,
        expiresYearIndex: 0,
        expiresDay: 365,
        maxRounds: 4,
        reservationPriceCents: markCents,
        relationshipScore: 50,
        offers: [
          { round: 1, by: 'farmer', priceCents: markCents * 10, quantity: 10, unit: 'bu', yearIndex: 0, day: 1 },
        ],
      },
    ],
  },
};
session.run = { ...session.run, state: forced } as typeof session.run;
const outOfBand = await invokeTool(session, 'settle_negotiated_sale', {
  sessionId: 'NEG-OUT-OF-BAND',
  lotId: 'LOT-NEG-1',
  priceCents: markCents * 10,
});
console.log('out-of-band settle code:', outOfBand.code);
console.log('out-of-band data:', JSON.stringify(outOfBand.data));
const forcedAfter = stateOf().negotiation.sessions.find((s: any) => s.id === 'NEG-OUT-OF-BAND');
console.log('forced session status after rejection:', forcedAfter?.status, forcedAfter?.note);
console.log('cash unchanged after rejection:', accountBalanceCents(stateOf().ledger, 'cash') === cashAfter);
