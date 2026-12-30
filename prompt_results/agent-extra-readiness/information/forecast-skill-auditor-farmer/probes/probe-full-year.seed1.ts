/**
 * Fixed-seed probe (seed 1): a 365-day season on the public dispatcher that
 * submits weather and price forecasts, sleeps in 30-day chunks and records
 * whether calibration scoring actually settles over the year.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/forecast-skill-auditor-farmer/probes/probe-full-year.seed1.ts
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

const start = sessionState(session).clock;
const submissions = [
  { variable: 'tMaxC', targetDay: 3, value: 12, p10: 0, p90: 30 },
  { variable: 'price', subjectId: 'corn', targetDay: 3, value: 500, p10: 400, p90: 600 },
  { variable: 'rainProbability', targetDay: 30, value: 50, p10: 0, p90: 100 },
  { variable: 'price', subjectId: 'soybean', targetDay: 200, value: 1100, p10: 800, p90: 1400 },
];
const submitCodes: unknown[] = [];
for (const args of submissions) {
  const r: any = await invokeTool(session, 'submit_forecast', args);
  submitCodes.push({ args, code: r.code, message: r.data?.message ?? r.data?.reason ?? null });
}
out.startClock = start;
out.submitCodes = submitCodes;

let steps = 0;
while (steps < 13) {
  const before = sessionState(session).clock;
  if (before.day >= 365 && before.yearIndex >= 1) break;
  const r: any = await invokeTool(session, 'end_phase', {
    wake_in_days: 30,
    interrupt: 'none',
  });
  const clock = sessionState(session).clock;
  const cal: any = await invokeTool(session, 'get_forecast_calibration', {});
  (out.timeline as unknown[]).push({
    step: steps,
    sleepCode: r.code,
    clock,
    calibration: {
      submissions: cal.data?.submissions,
      verified: cal.data?.verified,
      pending: cal.data?.pending,
      byVariable: cal.data?.byVariable,
      intervalCoverage: cal.data?.intervalCoverage,
      mixedUnits: cal.data?.mixedUnits,
    },
  });
  steps += 1;
  if (clock.day === before.day && clock.yearIndex === before.yearIndex) break;
}

const finalClock = sessionState(session).clock;
const finalCal: any = await invokeTool(session, 'get_forecast_calibration', {});
const voi: any = await invokeTool(session, 'get_value_of_information', {});
const state: any = sessionState(session);
out.final = {
  clock: finalClock,
  calendar: {
    yearIndex: finalClock.yearIndex,
    day: finalClock.day,
    ticks: finalClock.ticks,
  },
  calibration: {
    submissions: finalCal.data?.submissions,
    verified: finalCal.data?.verified,
    pending: finalCal.data?.pending,
    byVariable: finalCal.data?.byVariable,
    intervalCoverage: finalCal.data?.intervalCoverage,
    errors: finalCal.data?.errors,
  },
  valueOfInformationForecastCalibration: voi.data?.forecastCalibration
    ? {
        verified: voi.data.forecastCalibration.verified,
        pending: voi.data.forecastCalibration.pending,
        byVariableKeys: Object.keys(voi.data.forecastCalibration.byVariable ?? {}),
        intervalCoverage: voi.data.forecastCalibration.intervalCoverage,
        actual: voi.data.forecastCalibration.actual ?? null,
      }
    : null,
  closeHistoryLength: state.market?.closeHistory?.length ?? null,
  lastClose: state.market?.lastClose ?? null,
  finalNavCents: finalCal.navCents,
  bankrupt: finalCal.data?.bankrupt ?? null,
};
out.elapsedSteps = steps;
console.log(JSON.stringify(out, null, 2));
