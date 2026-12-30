/**
 * Fixed-seed probe (seed 1): a price forecast for day 2 and day 3 is scored
 * once the nightly market close for the target day exists in closeHistory.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/forecast-skill-auditor-farmer/probes/probe-price-scored.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
  sessionState,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed, timeline: [] as unknown[] };
const run = await createRun({ seed });
const session = createSession(run);

await invokeTool(session, 'submit_forecast', {
  variable: 'price',
  subjectId: 'corn',
  targetDay: 2,
  value: 500,
  p10: 400,
  p90: 700,
});
await invokeTool(session, 'submit_forecast', {
  variable: 'price',
  subjectId: 'corn',
  targetDay: 3,
  value: 500,
  p10: 400,
  p90: 700,
});
await invokeTool(session, 'submit_forecast', {
  variable: 'tMaxC',
  targetDay: 2,
  value: 12,
  p10: 0,
  p90: 30,
});

for (let step = 0; step < 3; step += 1) {
  const clock = sessionState(session).clock;
  const cal: any = await invokeTool(session, 'get_forecast_calibration', {});
  const state: any = sessionState(session);
  (out.timeline as unknown[]).push({
    clock,
    closeHistoryDays: state.market?.closeHistory?.map((e: any) => e.day) ?? null,
    verified: cal.data?.verified,
    pending: cal.data?.pending,
    priceMetrics: cal.data?.byVariable?.price ?? null,
    intervalCoverage: cal.data?.intervalCoverage,
    errors: cal.data?.errors,
  });
  await invokeTool(session, 'advance_one_day', {});
}
console.log(JSON.stringify(out, null, 2));
