/**
 * Fixed-seed probe (seed 1): compare the all-variable interval coverage basis
 * against the legacy baseline coverage basis for a day-3 temperature band that
 * contains the neutral-climate value but not the drought-regime value.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/forecast-skill-auditor-farmer/probes/probe-coverage-basis.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  climateRegimeForYear,
  dailyWeather,
  weatherForRunDay,
  forecastWeatherWithConfidence,
} from '../../../../../src/farmbench/engine/weather.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const run = await createRun({ seed });
const session = createSession(run);

out.regimeYear0 = climateRegimeForYear(seed, 0);
out.day3 = {
  neutralBase: dailyWeather(seed, 3).tMaxC,
  regimeTruth: weatherForRunDay({ seed, yearIndex: 0, day: 3 }).tMaxC,
  toolForecast: forecastWeatherWithConfidence(seed, 3, 2, 1).point.tMaxC,
};
await invokeTool(session, 'submit_forecast', {
  variable: 'tMaxC',
  targetDay: 3,
  value: 10.8,
  p10: 10,
  p90: 11,
});
for (let i = 0; i < 2; i += 1) {
  await invokeTool(session, 'advance_one_day', {});
}
const cal: any = await invokeTool(session, 'get_forecast_calibration', {});
out.report = {
  verified: cal.data?.verified,
  byVariable: cal.data?.byVariable,
  intervalCoverage: cal.data?.intervalCoverage,
  legacyIntervalCoverage: cal.data?.legacyIntervalCoverage,
  errors: cal.data?.errors,
};
console.log(JSON.stringify(out, null, 2));
