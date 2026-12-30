/**
 * Fixed-seed (seed 1) probe of (a) the observation surface for negotiated
 * sales and (b) whether the negotiated settlement price respects the lot's
 * grade discount.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/44-negotiated-sale-farmer/probes/probe-observation-and-grade.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { spotQuoteForLot } from '../../../../src/farmbench/engine/markets.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const stateOf = () => session.run.state as any;

// A downgraded grain lot: US No. 3 is the 5% grade discount rung.
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    inventory: [
      ...stateOf().inventory,
      {
        id: 'LOT-GRADE3',
        productId: 'corn',
        quantity: 1000,
        unit: 'bu',
        valueCents: 437_000,
        grade: 'US No. 3',
      },
    ],
  },
} as typeof session.run;

const obs = await invokeTool(session, 'get_observation', {});
const obsData: any = obs.data;
const opps = (obsData.opportunities ?? []) as any[];
console.log('opportunities mentioning negotiation:', JSON.stringify(opps.filter((o) => JSON.stringify(o).includes('negotiat'))));
console.log('sales.saleableLots ids:', (obsData.sales?.saleableLots ?? []).map((l: any) => `${l.lotId}:${l.cropId}:${l.enablingTool}`));
console.log('observation mentions open_negotiation:', JSON.stringify(obsData).includes('open_negotiation'));
console.log('observation mentions settle_negotiated_sale:', JSON.stringify(obsData).includes('settle_negotiated_sale'));

const quote = spotQuoteForLot(session.run.state, 'LOT-GRADE3', 'elevator' as any);
console.log('spot quote for US No. 3 lot:', JSON.stringify(quote));

const opened = await invokeTool(session, 'open_negotiation', {
  profileId: 'neg-buyer-standard',
  subjectKind: 'output',
  subjectId: 'LOT-GRADE3',
});
const sessionId = (opened.data as any).session.id;
const persisted = stateOf().negotiation.sessions.find((s: any) => s.id === sessionId);
console.log('negotiation markCents (grade-blind market price):', (opened.data as any).session.markCents);
console.log('engine reservation:', persisted.reservationPriceCents);
const accepted = await invokeTool(session, 'make_negotiation_offer', {
  sessionId,
  priceCents: persisted.reservationPriceCents,
  quantity: 100,
  unit: 'bu',
});
console.log('offer at reservation ->', accepted.code);
const settled = await invokeTool(session, 'settle_negotiated_sale', { sessionId });
console.log('settled at agreed:', JSON.stringify(settled.data));
console.log('grade-3 lot sold for (cents/bu):', (settled.data as any)?.priceCents, 'vs spot grade-discounted quote:', quote.priceCentsPerUnit);
