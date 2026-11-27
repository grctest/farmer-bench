/** Fixed-seed --seed 1 A/B probe for the owned-sensor-noise farmer audit.
 *
 * Uses invokeToolCore with countRound=false so the round-budget auto-close does
 * not interleave engine ticks between observations. All calls still run through
 * the public dispatcher core (state commit, tool validation, envelopes).
 */
import { createRun, navSnapshot } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeToolCore } from '../../../../src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY } from '../../../../src/farmbench/tools/registry.ts';
import { computeNav, scoreFarmRun } from '../../../../src/farmbench/engine/scoring.ts';
import {
  SENSOR_CATALOG,
  sensorNoiseMultiplier,
  weatherSensorMultiplier,
  sensorDefinition,
} from '../../../../src/farmbench/engine/info-sensors.ts';
import { forecastWeatherWithConfidence } from '../../../../src/farmbench/engine/weather.ts';
import { sensorIrrigationAdvice, moistureNoiseMultiplier } from '../../../../src/farmbench/engine/sensor-irrigation.ts';

const SEED = '1';
const call = (session: ReturnType<typeof createSession>, name: string, args: unknown = {}) =>
  invokeToolCore(session, name, args, undefined, false);

const names = TOOL_REGISTRY.map((t) => t.name);
const sensorTools = names.filter((n) =>
  /sensor|forecast|irrigation|scout|observation/i.test(n),
);

const helper = await createRun({ seed: SEED });
const fieldId = helper.state.fields[0].id;
const fieldSoil = {
  waterMm: helper.state.fields[0].soil.waterMm,
  fieldCapacityMm: helper.state.fields[0].soil.fieldCapacityMm,
};

function forecastBand(data: unknown) {
  const d = data as { forecasts?: { confidence?: Record<string, { p10: number; p50: number; p90: number }> }[] };
  const c = d.forecasts?.[0]?.confidence?.['tMaxC'];
  return c ? { p10: c.p10, p50: c.p50, p90: c.p90, width: Math.round((c.p90 - c.p10) * 100) / 100 } : null;
}

async function buildArm(label: string, buy: boolean) {
  const run = await createRun({ seed: SEED });
  const session = createSession(run);
  const out: Record<string, unknown> = { arm: label, seed: SEED, fieldId, fieldSoil };

  out.cashStart = session.run.state.finance.cashCents;
  out.navStart = computeNav(session.run.state).navCents;
  out.navBreakdownStart = computeNav(session.run.state);
  out.sensorStateCountStart = (session.run.state.sensors ?? []).length;
  out.infoSensorsCountStart = (
    (session.run.state.extendedSystems?.infoNetwork as { sensors?: unknown[] } | undefined)?.sensors ?? []
  ).length;

  const obs = await call(session, 'get_observation');
  out.observation = {
    ok: obs.ok,
    keys: obs.ok ? Object.keys(obs.data as object).sort() : [],
    navCentsField: obs.ok
      ? (obs.data as Record<string, unknown>)['navCents'] ?? null
      : null,
    financeKeys: obs.ok
      ? Object.keys(((obs.data as Record<string, unknown>)['finance'] as object) ?? {}).sort()
      : [],
    hasSensorsKey: obs.ok ? Object.hasOwn(obs.data as object, 'sensors') : null,
    hasSensorCapitalKey: obs.ok ? Object.hasOwn(obs.data as object, 'sensorCapitalCents') : null,
    hasForecastKey: obs.ok ? Object.hasOwn(obs.data as object, 'forecast') : null,
  };

  const getSensors = await call(session, 'get_sensors');
  out.getSensors = {
    ok: getSensors.ok,
    dataKeys: getSensors.ok ? Object.keys(getSensors.data as object).sort() : [],
    activeCount: getSensors.ok ? ((getSensors.data as Record<string, unknown>)['sensors'] as unknown[]).length : null,
    catalogCount: getSensors.ok ? ((getSensors.data as Record<string, unknown>)['catalogue'] as unknown[]).length : null,
    data: getSensors.ok ? getSensors.data : { code: getSensors.code },
  };

  const fc0 = await call(session, 'get_weather_forecast', { days: 1 });
  out.forecastBefore = { ok: fc0.ok, band: fc0.ok ? forecastBand(fc0.data) : { code: fc0.code } };

  const irr0 = await call(session, 'schedule_irrigation', { field_id: fieldId });
  out.irrigationBefore = {
    ok: irr0.ok,
    code: irr0.code,
    advice: irr0.ok ? (irr0.data as Record<string, unknown>)['advice'] : irr0.data,
  };

  const cashBeforeBuy = session.run.state.finance.cashCents;
  if (buy) {
    const b1 = await call(session, 'buy_sensor', { sensor_id: 'soil_moisture_probe', field_id: fieldId });
    out.buyProbe = {
      ok: b1.ok,
      code: b1.code,
      dataKeys: b1.ok ? Object.keys(b1.data as object).sort() : [],
      noiseMultiplier: b1.ok ? (b1.data as Record<string, unknown>)['noiseMultiplier'] : null,
    };
    out.probeCashDebitCents = cashBeforeBuy - session.run.state.finance.cashCents;
    out.sensorStateCountAfterProbe = (session.run.state.sensors ?? []).length;
    out.infoSensorsCountAfterProbe = (
      (session.run.state.extendedSystems?.infoNetwork as { sensors?: unknown[] } | undefined)?.sensors ?? []
    ).length;
    out.navAfterProbe = computeNav(session.run.state);

    const infoSensors = (session.run.state.extendedSystems?.infoNetwork as { sensors?: never[] } | undefined)?.sensors as never;
    const current = { yearIndex: session.run.state.clock.yearIndex, day: session.run.state.clock.day };
    out.sensorNoiseMultiplierProbe = sensorNoiseMultiplier(infoSensors, ['soil_probe'], fieldId, current);
    out.sensorNoiseMultiplierMoistureFocus = sensorNoiseMultiplier(infoSensors, ['weather_station', 'soil_probe'], fieldId, current);

    const irr1 = await call(session, 'schedule_irrigation', { field_id: fieldId });
    out.irrigationAfterProbe = {
      ok: irr1.ok,
      code: irr1.code,
      advice: irr1.ok ? (irr1.data as Record<string, unknown>)['advice'] : irr1.data,
    };

    const cashBeforeStation = session.run.state.finance.cashCents;
    const b2 = await call(session, 'buy_sensor', { sensor_id: 'farm_weather_station' });
    out.buyStation = { ok: b2.ok, code: b2.code };
    out.stationCashDebitCents = cashBeforeStation - session.run.state.finance.cashCents;
    out.weatherSensorMultiplierAfterStation = weatherSensorMultiplier(
      (session.run.state.extendedSystems?.infoNetwork as { sensors?: never[] } | undefined)?.sensors as never,
      current,
    );
    out.navAfterStation = computeNav(session.run.state);
    out.sensorStateAfterStation = session.run.state.sensors ?? [];

    const fc1 = await call(session, 'get_weather_forecast', { days: 1 });
    out.forecastAfterStation = { ok: fc1.ok, band: fc1.ok ? forecastBand(fc1.data) : { code: fc1.code } };

    const scout = await call(session, 'scout_field_visit', { field_id: fieldId, focus: 'moisture' });
    out.scoutAfter = scout.ok ? scout.data : { code: scout.code };

    // Persist ownership across a full day via end_phase / end_day.
    const advances: { tool: string; ok: boolean; code: string | null; day: number; phase: string }[] = [];
    for (let i = 0; i < 6; i += 1) {
      let tool = 'end_phase';
      let r = await call(session, tool);
      if (!r.ok && r.code === 'PHASE_NOT_ALLOWED') {
        tool = 'end_day';
        r = await call(session, tool);
      }
      advances.push({ tool, ok: r.ok, code: r.code, day: session.run.state.clock.day, phase: session.run.state.clock.phase });
      if (!r.ok) break;
    }
    out.advance = {
      advances,
      clockAfter: { ...session.run.state.clock },
      sensorStateStill: (session.run.state.sensors ?? []).length,
      infoSensorsStill: (
        (session.run.state.extendedSystems?.infoNetwork as { sensors?: unknown[] } | undefined)?.sensors ?? []
      ).length,
      navAfterAdvance: computeNav(session.run.state),
      navSnapshotAfterAdvance: navSnapshot(session.run),
    };
  } else {
    const irrRepeat = await call(session, 'schedule_irrigation', { field_id: fieldId });
    out.irrigationControlRepeat = {
      ok: irrRepeat.ok,
      advice: irrRepeat.ok ? (irrRepeat.data as Record<string, unknown>)['advice'] : irrRepeat.data,
    };
  }

  return out;
}

const control = await buildArm('no_purchase', false);
const purchased = await buildArm('buy_soil_probe_and_weather_station', true);

const directNoSensor = sensorIrrigationAdvice(helper.state.fields[0], undefined, { yearIndex: 0, day: 1 }, SEED);
const directProbeSensor = sensorIrrigationAdvice(
  helper.state.fields[0],
  [{ id: 'SEN-1', kind: 'soil_probe', active: true, accuracy: 0.38, drift: 0, installedYearIndex: 0, installedDay: 1, coverageAcres: 60, sensorId: 'soil_moisture_probe' }],
  { yearIndex: 0, day: 1 },
  SEED,
);

const report = {
  seed: SEED,
  catalog: SENSOR_CATALOG.map((s) => ({ id: s.id, kind: s.kind, noiseMultiplier: s.noiseMultiplier, costCents: s.costCents })),
  toolSurface: { count: names.length, sensorTools },
  helperSignatures: {
    forecastWeatherWithConfidenceArity: forecastWeatherWithConfidence.length,
    forecastWeatherWithConfidenceSource: forecastWeatherWithConfidence.toString().slice(0, 200),
    sensorIrrigationAdviceArity: sensorIrrigationAdvice.length,
    sensorNoiseMultiplierArity: sensorNoiseMultiplier.length,
  },
  directHelperContrast: {
    noSensor: directNoSensor,
    withActiveSoilProbe: directProbeSensor,
    moistureNoiseNoSensor: moistureNoiseMultiplier(undefined, fieldId, { yearIndex: 0, day: 1 }),
    forecastHelperNoSensorParameter: forecastWeatherWithConfidence(SEED, 2, 1, 1),
  },
  scoreFarmRunArity: scoreFarmRun.length,
  control,
  purchased,
};

console.log(JSON.stringify(report, null, 2));
