/**
 * Short seed-1 dispatcher probe for the implemented futures-curve fixes:
 * schema args (F-01), observation surfacing (F-02), expiry-aware fee (F-03),
 * roll transparency (F-04), price echo (F-05), curve provenance (F-06).
 * Run from repo root:
 *   bun prompt_results/agent-sales-readiness-v2/futures-curve-farmer/probes/probe-futures-curve-v2-short.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../../src/farmbench/engine/ledger.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const run = await createRun({ seed: SEED });
const session = createSession(run);
const log = (label: string, payload: unknown): void => {
  console.log(`${label} ${JSON.stringify(payload)}`);
};

const curve = await invokeTool(session, 'get_futures_curve', {
  cropId: 'corn',
  deliveryDays: [30, 90, 180],
});
log('CURVE_SELECTED_DAYS', {
  code: curve.code,
  rows: (curve.data as { quotes?: unknown[] }).quotes,
});

const near = await invokeTool(session, 'buy_futures', {
  crop: 'corn',
  qty: 5000,
  side: 'short',
  deliveryDay: 90,
  priceCentsPerBu: 1,
  entryPriceCents: 1,
});
const nearData = near.data as Record<string, unknown>;
log('BUY_NEAR', {
  code: near.code,
  entryPriceCents: nearData['entryPriceCents'],
  feeCents: nearData['feeCents'],
  ignoredArgs: nearData['ignoredArgs'],
});

const deferred = await invokeTool(session, 'buy_futures', {
  crop: 'corn',
  qty: 5000,
  side: 'short',
  deliveryDay: 180,
});
const deferredData = deferred.data as Record<string, unknown>;
log('BUY_DEFERRED', {
  code: deferred.code,
  entryPriceCents: deferredData['entryPriceCents'],
  feeCents: deferredData['feeCents'],
});

const roundTrip = await invokeTool(session, 'close_position', {
  positionId: String(deferredData['id']),
  priceCents: 1,
});
log('CLOSE_FORGED_PRICE', {
  code: roundTrip.code,
  exitPriceCents: (roundTrip.data as Record<string, unknown>)['exitPriceCents'],
  feeCents: (roundTrip.data as Record<string, unknown>)['feeCents'],
  ignoredArgs: (roundTrip.data as Record<string, unknown>)['ignoredArgs'],
});

const rolled = await invokeTool(session, 'roll_futures', {
  positionId: String(nearData['id']),
  deliveryDay: 180,
});
log('ROLL_FORWARD', { code: rolled.code, data: rolled.data });

const observation = await invokeTool(session, 'get_observation', {});
const sales = (observation.data as Record<string, unknown>)['sales'] as
  | Record<string, unknown>
  | undefined;
log('OBSERVATION', {
  code: observation.code,
  hasFuturesCurve: sales?.['futuresCurve'] !== undefined,
  marketPositions: sales?.['marketPositions'] ?? null,
  opportunities: ((observation.data as Record<string, unknown>)[
    'opportunities'
  ] as { id?: string }[] | undefined)?.map((item) => item.id),
});

const atDay300 = {
  ...session.run,
  state: {
    ...session.run.state,
    clock: {
      ...session.run.state.clock,
      yearIndex: 0,
      day: 300,
      phase: 'morning' as const,
      ticks: 299 * 4,
    },
  },
};
session.run = atDay300;
const wrapped = await invokeTool(session, 'get_futures_curve', {
  crop: 'corn',
  deliveryDays: [30],
});
log('CURVE_DAY_300', { code: wrapped.code, rows: (wrapped.data as Record<string, unknown>)['quotes'] });

assertLedgerBalanced(session.run.state.ledger);
log('BALANCED', { ledgerBalanced: true });
