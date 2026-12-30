/**
 * Fixed-seed orientation probe for the summer heat-spike farmer lens (prompt 79).
 * Does the public climate readout disclose the seeded spike's probability and
 * band, and is the disclosure reachable through the tools an agent actually reads?
 * Run: bun prompt_results/agent-environmental-readiness-v2/summer-heat-spike-farmer/probes/probe-orientation.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  climateRegimeForYear,
  weatherForRunDay,
} from '../../../../src/farmbench/engine/weather.ts';
import { forecastWeatherWithConfidence } from '../../../../src/farmbench/engine/weather.ts';

const seed = '1';
const run = await createRun({ seed });
const session = createSession(run);
const out: Record<string, unknown> = { seed };

const obs = await invokeTool(session, 'get_observation');
const obsData = obs.data as any;
out.observation = {
  code: obs.code,
  weatherKeys: Object.keys(obsData.weather ?? {}),
  spikeProbabilityBand: obsData.weather?.spikeProbabilityBand ?? null,
  heatDome: obsData.weather?.heatDome ?? null,
  weatherNow: {
    tMinC: obsData.weather?.tMinC,
    tMaxC: obsData.weather?.tMaxC,
  },
  climateAtDay1: obsData.climate ?? null,
  derivedHasSpikeBand: obsData.infrastructure?.derived?.spikeProbabilityBand !== undefined,
  derivedSpikeBand: obsData.infrastructure?.derived?.spikeProbabilityBand ?? null,
  topLevelKeys: Object.keys(obsData).slice(0, 80),
};

const forecast = await invokeTool(session, 'get_weather_forecast', { days: 7 });
const forecastData = forecast.data as any;
out.weatherForecastTool = {
  code: forecast.code,
  dataKeys: Object.keys(forecastData ?? {}),
  hasSpikeBand: forecastData?.spikeProbabilityBand !== undefined,
  firstDayKeys: Object.keys(forecastData?.forecasts?.[0] ?? {}),
};

const climate = await invokeTool(session, 'get_climate');
const climateData = climate.data as any;
out.climateTool = {
  code: climate.code,
  dataKeys: Object.keys(climateData ?? {}),
  hasSpikeBand: climateData?.spikeProbabilityBand !== undefined,
  regimeAtDay1: climateData?.regime ?? null,
  computedRegimeSeed1Year0: climateRegimeForYear(seed, 0),
};

const fieldStatus = await invokeTool(session, 'get_field_status', {});
const fsData = fieldStatus.data as any;
const fsRow = fsData?.fields?.[0] ?? {};
out.fieldStatusTool = {
  code: fieldStatus.code,
  dataKeys: Object.keys(fsData ?? {}),
  rowHasSpikeBand: fsRow.spikeProbabilityBand !== undefined,
  rowKeysSample: Object.keys(fsRow).filter((k) => /heat|spike|weather/i.test(k)),
};

const safety = await invokeTool(session, 'get_safety_status');
const safetyData = safety.data as any;
out.safetyTool = {
  code: safety.code,
  heatFactor: safetyData?.heatFactor,
  strainExposureKeys: Object.keys(safetyData?.strainExposure?.[0] ?? {}),
};

// Walk the real run forward to a day just before a seeded spike and see what
// the observation exposes ahead of it. Seed 1 has spikes on days 160 and 162.
function setDay(day: number) {
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: { ...session.run.state.clock, yearIndex: 0, day, phase: 'morning', ticks: (day - 1) * 4 },
    },
  };
}
setDay(158);
const before = await invokeTool(session, 'get_observation');
const beforeData = before.data as any;
out.observedDay158 = {
  weather: {
    tMaxC: beforeData.weather?.tMaxC,
    tMinC: beforeData.weather?.tMinC,
    spikeProbabilityBand: beforeData.weather?.spikeProbabilityBand ?? null,
    forecastOutlook: beforeData.weather?.forecastOutlook ?? null,
  },
  anySpikeAlert: (beforeData.alerts ?? []).filter((a: any) =>
    /heat|spike/i.test(`${a.id} ${a.message}`),
  ).map((a: any) => ({ id: a.id, message: a.message })),
};

setDay(160);
const onDay = await invokeTool(session, 'get_observation');
const onData = onDay.data as any;
out.observedDay160 = {
  weather: {
    tMaxC: onData.weather?.tMaxC,
    tMinC: onData.weather?.tMinC,
    spikeProbabilityBand: onData.weather?.spikeProbabilityBand ?? null,
  },
  heatAlerts: (onData.alerts ?? []).filter((a: any) =>
    /heat|spike/i.test(`${a.id} ${a.message}`),
  ).map((a: any) => ({ id: a.id, message: a.message })),
};

// Forecast truth-blindness: does the tool's 1-day forecast for a spike day
// carry the spike uplift, or only the base draw?
const issued = 158;
const target = 160;
const point = forecastWeatherWithConfidence(seed, target, target - issued, issued);
const truth = weatherForRunDay({ seed, yearIndex: 0, day: target });
out.forecastVsTruthOnSpikeDay = {
  targetDay: target,
  issuedDay: issued,
  forecastPointTMaxC: point.point.tMaxC,
  truthTMaxC: truth.tMaxC,
  truthDeltaC: Math.round((truth.tMaxC - point.point.tMaxC) * 10) / 10,
};

console.log(JSON.stringify(out, null, 2));
