/**
 * Fixed-seed probe (seed 1): forecast interval, submission, scoring and
 * decision-effect loop on the public dispatcher.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/forecast-skill-auditor-farmer/probes/probe-forecast-loop.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  availableTools,
  createSession,
  invokeTool,
  sessionState,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const run = await createRun({ seed });
const session = createSession(run);

function pick<T>(value: T, keys: readonly string[]): Record<string, unknown> | null {
  if (value === null || typeof value !== 'object') return null;
  const rec = value as Record<string, unknown>;
  const selected: Record<string, unknown> = {};
  for (const key of keys) selected[key] = rec[key];
  return selected;
}

// 1. Orientation
const obs: any = await invokeTool(session, 'get_observation', {});
out.orientation = {
  code: obs.code,
  weatherForecastOutlookPresent: obs.data?.weather?.forecastOutlook !== undefined,
  weatherForecastOutlookDays: obs.data?.weather?.forecastOutlook?.length ?? null,
  firstForecastBand: obs.data?.weather?.forecastOutlook?.[0] ?? null,
  fieldWeatherOutlookPresent: obs.data?.fields?.[0]?.weatherOutlook !== undefined,
  fieldWeatherOutlookBand: obs.data?.fields?.[0]?.weatherOutlook?.forecast?.band ?? null,
  fieldWeatherOutlookEnablingTool: obs.data?.fields?.[0]?.weatherOutlook?.enablingTool ?? null,
  forecastEnablingToolsInObservation: JSON.stringify(obs.data).match(
    /submit_forecast|get_forecast_calibration|get_weather_forecast/g,
  ),
  toolsAvailable: availableTools(session).filter((name) =>
    /forecast|weather/i.test(name),
  ),
};

// 2. Weather interval at decreasing horizons
const wf: any = await invokeTool(session, 'get_weather_forecast', { days: 7 });
const forecasts = wf.data?.forecasts ?? [];
out.weatherInterval = {
  code: wf.code,
  availableDays: wf.data?.availableDays,
  bandDetail: wf.data?.bandDetail,
  horizons: forecasts.map((entry: any) => ({
    day: entry.targetDay,
    horizonDays: entry.horizonDays,
    tMaxC: entry.confidence?.tMaxC,
    tMaxCWidthPts:
      Math.round((entry.confidence.tMaxC.p90 - entry.confidence.tMaxC.p10) * 10) / 10,
    precipMm: entry.confidence?.precipMm,
    variableTag: entry.confidence?.tMaxC?.variable ?? null,
    bandUnordered: entry.confidence?.tMaxC?.p10 > entry.confidence?.tMaxC?.p90,
  })),
};

// 3. Submission: weather and price on the public path
const start = sessionState(session).clock;
const weatherSub: any = await invokeTool(session, 'submit_forecast', {
  variable: 'tMaxC',
  targetDay: start.day + 2,
  value: 20,
  p10: 10,
  p90: 30,
});
const priceSub: any = await invokeTool(session, 'submit_forecast', {
  variable: 'price',
  subjectId: 'corn',
  targetDay: start.day + 2,
  value: 500,
  p10: 450,
  p90: 550,
});
const badPriceSub: any = await invokeTool(session, 'submit_forecast', {
  variable: 'price',
  subjectId: 'not_a_crop',
  targetDay: start.day + 2,
  value: 500,
});
const badInterval: any = await invokeTool(session, 'submit_forecast', {
  variable: 'price',
  subjectId: 'corn',
  targetDay: start.day + 2,
  value: 500,
  p10: 0,
  p90: 500,
});
const pastSub: any = await invokeTool(session, 'submit_forecast', {
  variable: 'tMaxC',
  targetDay: 1,
  targetYearIndex: 0,
  value: 20,
});
out.submission = {
  weather: pick(weatherSub, ['code', 'data']),
  price: pick(priceSub, ['code', 'data']),
  badPriceSubject: pick(badPriceSub, ['code', 'data']),
  zeroFloorPriceInterval: pick(badInterval, ['code', 'data']),
  pastTarget: pick(pastSub, ['code', 'data']),
  persistedSubmissions: (sessionState(session) as any).extendedSystems?.infoNetwork?.forecastSubmissions ?? null,
};

// 4. Calibration before the target day (all should be pending)
const before: any = await invokeTool(session, 'get_forecast_calibration', {
  includeErrors: true,
});
out.calibrationBeforeTarget = {
  code: before.code,
  submissions: before.data?.submissions,
  verified: before.data?.verified,
  pending: before.data?.pending,
  intervalCoverage: before.data?.intervalCoverage,
  byVariableKeys: Object.keys(before.data?.byVariable ?? {}),
};

// 5. Advance two days so the target day closes and both are scored.
for (let i = 0; i < 2; i += 1) {
  await invokeTool(session, 'advance_one_day', {});
}
const after: any = await invokeTool(session, 'get_forecast_calibration', {
  includeErrors: true,
});
const afterClock = sessionState(session).clock;
out.calibrationAfterTarget = {
  code: after.code,
  clock: afterClock,
  submissions: after.data?.submissions,
  verified: after.data?.verified,
  pending: after.data?.pending,
  byVariable: after.data?.byVariable,
  intervalCoverage: after.data?.intervalCoverage,
  mixedUnits: after.data?.mixedUnits,
  errors: after.data?.errors,
};

// 6. Score at settlement (end of year check helper)
const score: any = await invokeTool(session, 'get_score', {});
out.scoreSurface = pick(score, ['code', 'data']);

console.log(JSON.stringify(out, null, 2));
