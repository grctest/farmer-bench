/**
 * Fixed-seed dispatcher probe: does the delivered decision-usable price signal
 * appear in the live observation surface? Seed '1', day 1 -> day 3.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/advice-rumour-price-signal-farmer/probes/probe-observation-surface.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { adviceSignalView } from '../../../../src/farmbench/engine/market-advice.ts';
import { buildSalesObservationSlices } from '../../../../src/farmbench/engine/observe-views.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
await invokeTool(session, 'get_advice', {
  source: 'market_analyst',
  topic: 'price',
  crop_id: 'corn',
});
for (let day = 0; day < 2; day += 1) {
  await invokeTool(session, 'advance_one_day', {});
}
const obs = await invokeTool(session, 'get_observation', {});
const data = obs.data as Record<string, unknown>;
const sales = data['sales'] as Record<string, unknown> | undefined;
const state = session.run.state;
const unbounded = buildSalesObservationSlices(state, false);
console.log(JSON.stringify({
  clock: state.clock,
  observationTopLevelKeys: Object.keys(data),
  salesPresent: sales !== undefined,
  salesKeys: sales === undefined ? null : Object.keys(sales),
  marketingPresent: sales?.['marketing'] !== undefined,
  marketing: sales?.['marketing'] ?? null,
  stateLastPriceSignal: adviceSignalView(state),
  unboundedMarketingPresent: unbounded !== undefined && unbounded.marketing !== undefined,
  unboundedMarketing: unbounded?.marketing ?? null,
  unboundedSalesJsonChars: unbounded === undefined ? 0 : JSON.stringify(unbounded).length,
}, null, 2));
