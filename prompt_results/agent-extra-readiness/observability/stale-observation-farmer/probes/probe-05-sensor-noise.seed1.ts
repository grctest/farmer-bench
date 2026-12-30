/**
 * Seed-1 probe: does an installed sensor reach an imagery reading's noise and
 * confidence? Which sensor kinds count, and does the sensor expire?
 * Run: bun prompt_results/agent-extra-readiness/observability/stale-observation-farmer/probes/probe-05-sensor-noise.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool, sessionState } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { sensorNoiseMultiplier, weatherSensorMultiplier } from '../../../../../src/farmbench/engine/info-sensors.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run) as any;

const status = () => invokeTool(session, 'get_imagery_status', {});
const latest = async () => {
  const s: any = await status();
  const orders = s.data?.orders ?? [];
  return orders[orders.length - 1];
};

const baselineOrder: any = await invokeTool(session, 'order_imagery', { fieldId: 'F-001', productId: 'satellite_ndvi' });
const baseline = await latest();

const buyStation: any = await invokeTool(session, 'buy_sensor', { sensorId: 'farm_weather_station' });
const stationOrder: any = await invokeTool(session, 'order_imagery', { fieldId: 'F-001', productId: 'satellite_ndvi' });
const withStation = await latest();

const buyProbe: any = await invokeTool(session, 'buy_sensor', { sensorId: 'soil_moisture_probe', fieldId: 'F-001' });
const probeOrder: any = await invokeTool(session, 'order_imagery', { fieldId: 'F-001', productId: 'satellite_ndvi' });
const withProbe = await latest();

const st: any = sessionState(session);
const sensors = st.extendedSystems?.infoNetwork?.sensors ?? [];
const obs: any = await invokeTool(session, 'get_observation', {});
const sensorList: any = await invokeTool(session, 'get_sensors', {});

const now = { yearIndex: st.clock.yearIndex, day: st.clock.day };
const station = sensors.find((s: any) => s.sensorId === 'farm_weather_station');
const expiredClock = { yearIndex: station.expiresYearIndex, day: station.expiresDay };
const afterExpiryClock = {
  yearIndex: station.expiresYearIndex + Math.floor((station.expiresDay) / 365),
  day: (station.expiresDay % 365) + 1,
};

console.log(JSON.stringify({
  seed,
  orders: {
    baseline: { id: baselineOrder.data?.orderId, confidence: baseline?.confidence, values: baseline?.values, advice: baseline?.advice },
    withWeatherStation: { id: stationOrder.data?.orderId, confidence: withStation?.confidence, values: withStation?.values },
    withSoilProbeAlso: { id: probeOrder.data?.orderId, confidence: withProbe?.confidence, values: withProbe?.values },
  },
  purchases: {
    weatherStation: { ok: buyStation.ok, code: buyStation.code, data: buyStation.data },
    soilProbe: { ok: buyProbe.ok, code: buyProbe.code, data: buyProbe.data },
  },
  installedSensorSummaries: sensors.map((s: any) => ({
    id: s.id, sensorId: s.sensorId, kind: s.kind, fieldId: s.fieldId,
    noiseMultiplier: s.noiseMultiplier, expiresYearIndex: s.expiresYearIndex, expiresDay: s.expiresDay,
  })),
  multipliers: {
    weatherNow: weatherSensorMultiplier(sensors, now),
    allKindsNow: sensorNoiseMultiplier(sensors, ['weather_station', 'soil_probe'], 'F-001', now),
    weatherAtExpiryDay: weatherSensorMultiplier(sensors, expiredClock),
    weatherAfterExpiry: weatherSensorMultiplier(sensors, { yearIndex: now.yearIndex + 12, day: 1 }),
  },
  getSensors: {
    sensors: (sensorList.data?.sensors ?? []).map((s: any) => ({ sensorId: s.sensorId, noiseMultiplier: s.noiseMultiplier, fieldId: s.fieldId })),
    expired: (sensorList.data?.expired ?? []).length,
  },
  observationSensorCoverage: obs.data?.info?.sensorCoverage ?? obs.data?.sensorCoverage ?? null,
}, null, 2));
