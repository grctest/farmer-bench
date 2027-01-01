/**
 * Summer heat-spike farmer readiness regression tests (prompt 79):
 * regime-aware spike probability, run-config toggle, forecast band/today
 * uplift, worker heat injury projection/alert, humidity-capped heat factor,
 * and the single applySeededHeatSpike seam.
 */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { injuryRiskFor } from '../../../src/farmbench/engine/labor-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { environmentalReadinessAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { heatInjuryFactor } from '../../../src/farmbench/engine/safety-system.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  applyClimateRegime,
  applySeededHeatSpike,
  dailyWeather,
  HEAT_SPIKE_MAX_UPLIFT_C,
  HEAT_SPIKE_PROBABILITY,
  heatSpikeProbabilityForRegime,
  heatSpikeUpliftForDay,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#summer heat-spike readiness]]
const SPIKE_SEED = '1';
const SPIKE_DAY = 143;

function hotWorkerState(runState: FarmState): FarmState {
  const hired = {
    id: 'W-HEAT',
    role: 'operator' as const,
    skill: 1,
    hourlyWageCents: 2000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
  };
  return {
    ...runState,
    clock: {
      ...runState.clock,
      day: SPIKE_DAY,
      ticks: (SPIKE_DAY - 1) * 4 + 3,
    },
    labour: { workers: [hired], wagesPayableCents: 0 },
  } as FarmState;
}

describe('summer heat-spike readiness', () => {
  test('heat regime raises the spike probability over neutral and cool', () => {
    expect(heatSpikeProbabilityForRegime('heat')).toBeGreaterThan(
      HEAT_SPIKE_PROBABILITY,
    );
    expect(heatSpikeProbabilityForRegime('cool')).toBeLessThan(
      HEAT_SPIKE_PROBABILITY,
    );
    let heat = 0;
    let neutral = 0;
    let cool = 0;
    for (let seedIndex = 1; seedIndex <= 12; seedIndex += 1) {
      const seed = `regime-scan-${seedIndex}`;
      for (let day = 93; day <= 184; day += 1) {
        if (heatSpikeUpliftForDay(seed, day, 'heat') > 0) heat += 1;
        if (heatSpikeUpliftForDay(seed, day, 'neutral') > 0) neutral += 1;
        if (heatSpikeUpliftForDay(seed, day, 'cool') > 0) cool += 1;
      }
    }
    expect(heat).toBeGreaterThan(neutral);
    expect(neutral).toBeGreaterThan(cool);
  });

  test('run config heatSpikeEnabled cancels the seeded spike for one seed', async () => {
    const on = await createRun({ seed: SPIKE_SEED });
    const off = await createRun({ seed: SPIKE_SEED, heatSpikeEnabled: false });
    expect(on.state.climate?.heatSpikeEnabled).toBeUndefined();
    expect(off.state.climate?.heatSpikeEnabled).toBe(false);
    const onWeather = weatherForRunDay({
      seed: SPIKE_SEED,
      climate: on.state.climate,
      yearIndex: 0,
      day: SPIKE_DAY,
    });
    const offWeather = weatherForRunDay({
      seed: SPIKE_SEED,
      climate: off.state.climate,
      yearIndex: 0,
      day: SPIKE_DAY,
    });
    expect(onWeather.tMaxC - offWeather.tMaxC).toBeCloseTo(
      heatSpikeUpliftForDay(SPIKE_SEED, SPIKE_DAY, 'neutral'),
      1,
    );
    expect(onWeather.tMaxC).toBeGreaterThan(offWeather.tMaxC);
  });

  test('applySeededHeatSpike is the shared seam and dailyWeather stays base-only', () => {
    const base = dailyWeather(SPIKE_SEED, SPIKE_DAY);
    const applied = applyClimateRegime(base, 'neutral', SPIKE_SEED);
    const seam = applySeededHeatSpike(base, SPIKE_SEED, 'neutral');
    expect(seam.tMaxC).toBe(applied.tMaxC);
    expect(seam.tMinC).toBe(applied.tMinC);
    expect(applied.tMaxC).toBeGreaterThan(base.tMaxC);
  });

  test('observation, forecast and get_field_status publish the spike band', async () => {
    const run = await createRun({ seed: SPIKE_SEED });
    const observation = buildObservation(run.state, {
      navCents: 0,
      seed: SPIKE_SEED,
    });
    const band = observation.weather?.spikeProbabilityBand;
    expect(band?.probabilityPct).toBe(Math.round(HEAT_SPIKE_PROBABILITY * 100));
    expect(band?.maxUpliftC).toBe(HEAT_SPIKE_MAX_UPLIFT_C);
    expect(band?.basis).toContain('applyClimateRegime');
    expect(band?.todayUpliftC).toBe(
      heatSpikeUpliftForDay(SPIKE_SEED, 1, 'neutral'),
    );

    const session = createSession({ ...run, state: run.state });
    const forecast = await invokeTool(session, 'get_weather_forecast', {
      days: 2,
    });
    expect(forecast.code).toBe('OK');
    const forecastBand = (forecast.data as Record<string, unknown>)[
      'spikeProbabilityBand'
    ] as { minUpliftC: number; maxUpliftC: number } | undefined;
    expect(forecastBand?.minUpliftC).toBe(5);
    expect(forecastBand?.maxUpliftC).toBe(HEAT_SPIKE_MAX_UPLIFT_C);

    const firstField = run.state.fields[0];
    expect(firstField).toBeDefined();
    const fieldStatus = await invokeTool(session, 'get_field_status', {
      fieldId: firstField?.id ?? '',
    });
    expect(fieldStatus.code).toBe('OK');
    const rows = (
      fieldStatus.data as { fields?: readonly Record<string, unknown>[] }
    ).fields;
    const fieldBand = rows?.[0]?.['spikeProbabilityBand'] as
      | { maxUpliftC: number }
      | undefined;
    expect(fieldBand?.maxUpliftC).toBe(HEAT_SPIKE_MAX_UPLIFT_C);
  });

  test('heatInjuryFactor is capped and humidity-aware', () => {
    expect(heatInjuryFactor(20)).toBe(1);
    expect(heatInjuryFactor(32)).toBe(1);
    expect(heatInjuryFactor(38)).toBeGreaterThan(1);
    expect(heatInjuryFactor(60, 90)).toBeLessThanOrEqual(1.6);
    expect(heatInjuryFactor(36, 85)).toBeGreaterThan(heatInjuryFactor(36, 30));
  });

  test('hot day emits a worker heat alert and projects the real heat risk', async () => {
    const run = await createRun({ seed: SPIKE_SEED });
    const hotState = hotWorkerState(run.state);
    const hotWeather = weatherForRunDay({
      seed: SPIKE_SEED,
      climate: hotState.climate,
      yearIndex: 0,
      day: SPIKE_DAY,
      events: hotState.events,
      tick: hotState.clock.ticks,
    });
    expect(hotWeather.tMaxC).toBeGreaterThanOrEqual(32);
    const alerts = environmentalReadinessAlerts(hotState, hotWeather);
    const workerHeat = alerts.find((alert) =>
      alert.id.includes('worker:heat_safety'),
    );
    expect(workerHeat).toBeDefined();
    expect(workerHeat?.enablingTool).toBe('buy_ppe');

    const session = createSession({ ...run, state: hotState });
    const performance = await invokeTool(session, 'get_worker_performance', {
      workerId: 'W-HEAT',
    });
    expect(performance.code).toBe('OK');
    const data = performance.data as {
      readonly heatFactor?: number;
      readonly injuryRiskPct?: number;
    };
    expect(data.heatFactor).toBeGreaterThan(1);
    const worker = hotState.labour?.workers[0];
    expect(worker).toBeDefined();
    const expectedRisk =
      worker === undefined
        ? 0
        : Math.round(
            injuryRiskFor(
              hotState,
              worker,
              worker.shiftHours,
              data.heatFactor ?? 1,
            ) * 10000,
          ) / 100;
    expect(data.injuryRiskPct).toBe(expectedRisk);
  });
});
