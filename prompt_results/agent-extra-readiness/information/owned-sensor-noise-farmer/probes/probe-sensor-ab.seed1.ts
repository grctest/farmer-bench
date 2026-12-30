/**
 * Fixed-seed A/B probe (seed 1) for the owned-sensor-noise farmer lens.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/owned-sensor-noise-farmer/probes/probe-sensor-ab.seed1.ts
 *
 * Exercises the public dispatcher: orientation, buy_sensor, ownership
 * persistence across a tick, noise tightening, irrigation-advice change,
 * weather-station forecast-band tightening and the NAV sensor bucket.
 */
import { createRun, navSnapshot } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { availableToolsForState } from '../../../../../src/farmbench/tools/registry.ts';
import {
  sensorNoiseMultiplier,
} from '../../../../../src/farmbench/engine/info-sensors.ts';
import {
  moistureNoiseMultiplier,
  sensorIrrigationAdvice,
} from '../../../../../src/farmbench/engine/sensor-irrigation.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

// ---------- A: no sensor ----------
const runA = await createRun({ seed });
const sessionA = createSession(runA);
const obsA: any = await invokeTool(sessionA, 'get_observation');
const fieldId = obsA.data.fields[0].id;

// ---------- B: buy a soil probe through the dispatcher ----------
const runB = await createRun({ seed });
const sessionB = createSession(runB);
const obsB0: any = await invokeTool(sessionB, 'get_observation');

const toolNames = availableToolsForState(
  sessionB.run.state,
  sessionB.run.state.clock.phase,
).map((t: any) => t.name ?? t.tool?.name);
out.orientation = {
  buySensorRegistered: toolNames.includes('buy_sensor'),
  getSensorsRegistered: toolNames.includes('get_sensors'),
  observationHasSensorCatalogue: Array.isArray(obsB0.data.catalogues?.sensors),
  observationSensorCatalogueFirst: obsB0.data.catalogues?.sensors?.[0] ?? null,
  observationCatalogueEnablingTool: obsB0.data.catalogues?.enablingTool ?? null,
  observationInfoSlicePresentBeforeAnyInfoCall: obsB0.data.info !== undefined,
  infoNetworkTool: await (async () => {
    const r: any = await invokeTool(sessionB, 'get_info_network');
    return {
      code: r.code,
      hasSensors: Array.isArray(r.data?.catalogue?.sensors),
      firstSensor: r.data?.catalogue?.sensors?.[0] ?? null,
      enablingToolOnSnapshot: r.data?.enablingTool ?? null,
    };
  })(),
  getSensorsTool: await (async () => {
    const r: any = await invokeTool(sessionB, 'get_sensors');
    return {
      code: r.code,
      installed: r.data?.sensors?.length,
      catalogueCount: r.data?.catalogue?.length,
      enablingTool: r.data?.enablingTool ?? null,
    };
  })(),
  valueOfInformation: await (async () => {
    const r: any = await invokeTool(sessionB, 'get_value_of_information');
    return {
      code: r.code,
      firstPricingSensor: r.data?.pricing?.sensors?.[0] ?? null,
    };
  })(),
};

const before = sessionB.run.state;
const cashBefore = before.finance.cashCents;
const navBefore = navSnapshot(sessionB.run);
const buy: any = await invokeTool(sessionB, 'buy_sensor', {
  sensorId: 'soil_moisture_probe',
  fieldId,
});
const after = sessionB.run.state;
out.purchase = {
  code: buy.code,
  costCents: buy.data?.costCents,
  ownerHours: buy.data?.ownerHours,
  cashBeforeCents: cashBefore,
  cashAfterCents: after.finance.cashCents,
  cashDeltaCents: after.finance.cashCents - cashBefore,
  infoSensors: after.extendedSystems?.infoNetwork?.sensors?.length ?? null,
  stateSensors: after.sensors?.length ?? null,
  stateSensorRecord: after.sensors?.[0] ?? null,
  infoSensorRecord: after.extendedSystems?.infoNetwork?.sensors?.[0] ?? null,
};

const obsB1: any = await invokeTool(sessionB, 'get_observation');
const advBefore = obsB0.data.fields[0].irrigationAdvice;
const advAfter = obsB1.data.fields[0].irrigationAdvice;
out.advice = { before: advBefore, after: advAfter, sensorCoverage: obsB1.data.info?.sensorCoverage ?? null };

// Pure engine checks on the same field state
const cur = { yearIndex: after.clock.yearIndex, day: after.clock.day };
out.noise = {
  infoSensorNoiseBefore: sensorNoiseMultiplier(before.extendedSystems?.infoNetwork?.sensors, ['soil_probe'], fieldId, cur),
  infoSensorNoiseAfter: sensorNoiseMultiplier(after.extendedSystems?.infoNetwork?.sensors, ['soil_probe'], fieldId, cur),
  moistureNoiseBefore: moistureNoiseMultiplier(before.sensors, fieldId, cur),
  moistureNoiseAfter: moistureNoiseMultiplier(after.sensors, fieldId, cur),
  adviceBefore: sensorIrrigationAdvice(before.fields[0], before.sensors, cur, seed),
  adviceAfter: sensorIrrigationAdvice(after.fields[0], after.sensors, cur, seed),
};

// Dispatcher decision: schedule_irrigation with and without the sensor
const scheduleA: any = await invokeTool(sessionA, 'schedule_irrigation', { fieldId });
const scheduleB: any = await invokeTool(sessionB, 'schedule_irrigation', { fieldId });
out.irrigationDecision = {
  withoutSensor: { code: scheduleA.code, data: scheduleA.data },
  withSensor: { code: scheduleB.code, data: scheduleB.data },
};

// NAV sensor bucket immediately after purchase
const navAfter = navSnapshot(sessionB.run);
const breakdown: any = await invokeTool(sessionB, 'get_nav_breakdown');
out.nav = {
  before: navBefore,
  after: navAfter,
  navDeltaCents: navAfter.navCents - navBefore.navCents,
  breakdownSensors: breakdown.data?.components?.sensors ?? breakdown.data?.components?.holding?.sensors ?? null,
  breakdownCash: breakdown.data?.components?.cash ?? null,
  breakdownBalanced: breakdown.data?.reconciliation?.balanced ?? null,
};

// ---------- persistence across one full day tick ----------
for (let i = 0; i < 4; i++) {
  await invokeTool(sessionB, 'end_phase');
}
const sensorsDay2: any = await invokeTool(sessionB, 'get_sensors');
out.persistence = {
  clockAfter: { yearIndex: sessionB.run.state.clock.yearIndex, day: sessionB.run.state.clock.day, phase: sessionB.run.state.clock.phase },
  installedCount: sensorsDay2.data?.sensors?.length ?? null,
  firstStillOwned: sensorsDay2.data?.sensors?.[0] ?? null,
  nav: navSnapshot(sessionB.run),
};

// ---------- weather station: forecast confidence narrowing ----------
const runW = await createRun({ seed });
const sessionW = createSession(runW);
const fcBefore: any = await invokeTool(sessionW, 'get_weather_forecast', { days: 2 });
const obsW0: any = await invokeTool(sessionW, 'get_observation');
const buyW: any = await invokeTool(sessionW, 'buy_sensor', { sensorId: 'farm_weather_station' });
const fcAfter: any = await invokeTool(sessionW, 'get_weather_forecast', { days: 2 });
const obsW1: any = await invokeTool(sessionW, 'get_observation');
out.forecast = {
  buyWeatherStation: { code: buyW.code, costCents: buyW.data?.costCents },
  getWeatherForecastBandBefore: fcBefore.data?.forecasts?.[0]?.confidence ?? null,
  getWeatherForecastBandAfter: fcAfter.data?.forecasts?.[0]?.confidence ?? null,
  observationForecastOutlookBefore: obsW0.data.weather?.forecastOutlook?.[0]?.tMaxC ?? null,
  observationForecastOutlookAfter: obsW1.data.weather?.forecastOutlook?.[0]?.tMaxC ?? null,
  observationFieldWeatherOutlookAfter: obsW1.data.fields?.[0]?.weatherOutlook?.forecast?.band?.tMaxC ?? null,
};

console.log(JSON.stringify(out, null, 2));
