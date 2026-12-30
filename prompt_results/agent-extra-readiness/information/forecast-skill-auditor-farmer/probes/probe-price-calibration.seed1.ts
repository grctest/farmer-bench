/**
 * Fixed-seed probe (seed 1): can a price forecast be submitted and scored on
 * the public dispatcher once the target day's market close is recorded?
 *
 * Run: bun prompt_results/agent-extra-readiness/information/forecast-skill-auditor-farmer/probes/probe-price-calibration.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
  sessionState,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const run = await createRun({ seed });
const session = createSession(run);

const start = sessionState(session).clock;
const weather: any = await invokeTool(session, 'submit_forecast', {
  variable: 'tMaxC',
  targetDay: start.day + 2,
  value: 12,
  p10: 0,
  p90: 30,
});
const price: any = await invokeTool(session, 'submit_forecast', {
  variable: 'price',
  subjectId: 'corn',
  targetDay: start.day + 2,
  value: 500,
  p10: 400,
  p90: 700,
});
const rain: any = await invokeTool(session, 'submit_forecast', {
  variable: 'rainProbability',
  targetDay: start.day + 2,
  value: 50,
  p10: 0,
  p90: 100,
});
out.submitted = {
  weather: weather.code,
  price: price.code,
  rain: rain.code,
  priceSubmission: price.data?.submission ?? null,
};

const before: any = await invokeTool(session, 'get_forecast_calibration', {});
out.beforeClose = {
  clock: sessionState(session).clock,
  submissions: before.data?.submissions,
  verified: before.data?.verified,
  pending: before.data?.pending,
  closeHistoryLength: (sessionState(session) as any).market?.closeHistory?.length ?? null,
};

for (let i = 0; i < 2; i += 1) {
  await invokeTool(session, 'advance_one_day', {});
}
out.afterClose = {
  clock: sessionState(session).clock,
  closeHistoryLength: (sessionState(session) as any).market?.closeHistory?.length ?? null,
  lastClose: (sessionState(session) as any).market?.lastClose ?? null,
};

const cal: any = await invokeTool(session, 'get_forecast_calibration', {});
out.calibration = {
  code: cal.code,
  data: cal.data,
};

const voi: any = await invokeTool(session, 'get_value_of_information', {});
out.valueOfInformation = {
  code: voi.code,
  forecastCalibration: voi.data?.forecastCalibration
    ? {
        submissions: voi.data.forecastCalibration.submissions,
        verified: voi.data.forecastCalibration.verified,
        pending: voi.data.forecastCalibration.pending,
        byVariable: voi.data.forecastCalibration.byVariable,
        intervalCoverage: voi.data.forecastCalibration.intervalCoverage,
        actual: voi.data.forecastCalibration.actual ?? null,
      }
    : null,
  forecastPricing: voi.data?.pricing?.forecast ?? null,
};

console.log(JSON.stringify(out, null, 2));
