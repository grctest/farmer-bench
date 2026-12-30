/**
 * Fixed-seed (seed 1) year-boundary probe for the futures-curve audit: a
 * delivery day behind the current day must price and store next year's contract
 * in both `get_futures_curve` and `buy_futures`.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const run = await createRun({ seed: SEED });
const session = createSession(run);
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    clock: { ...session.run.state.clock, yearIndex: 0, day: 300, phase: 'morning', ticks: 299 * 4 },
  },
};
const log = (label: string, payload: unknown): void => {
  console.log(`${label} ${JSON.stringify(payload)}`);
};

const curve = await invokeTool(session, 'get_futures_curve', { crop_id: 'corn' });
log('CURVE_AT_DAY_300', {
  code: curve.code,
  spotCents: (curve.data as Record<string, unknown>)['spotCents'],
  quotes: (curve.data as Record<string, unknown>)['quotes'],
});

const buy = await invokeTool(session, 'buy_futures', {
  crop: 'corn',
  qty: 10,
  side: 'short',
  deliveryDay: 30,
});
log('BUY_DAY_30_FROM_DAY_300', { code: buy.code, data: buy.data });
