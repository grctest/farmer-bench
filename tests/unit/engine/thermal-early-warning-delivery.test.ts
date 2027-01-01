/** Thermal-index early warning: unified rule, delivery indices, alert severity. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  coldStressIndex,
  heatStressDanger,
  heatStressIndex,
  stressIsDangerous,
} from '../../../src/farmbench/engine/livestock-depth.ts';
import {
  domainObservationAlerts,
  publishedForecastBand,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import { herdClimateProjection } from '../../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  forecastWeatherWithConfidence,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[livestock-systems#Thermal indices]]
const catalog = await loadCatalogBundle();
const SEED = '1';
const context = { catalog, seed: SEED };

function herdState(overrides: Partial<HerdState> = {}): FarmState {
  const base = buildStartingState(catalog, { seed: SEED } as never);
  const template = base.livestock[0];
  if (template === undefined) throw new Error('missing starting herd');
  const herd: HerdState = {
    ...template,
    id: 'H-001',
    speciesId: 'layer',
    head: 60,
    valueCents: 48_000,
    healthPct: 100,
    feedReserveKg: 500,
    feedReserveValueCents: 15_000,
    waterReserveL: 4_000,
    productUnits: 0,
    feedLot: undefined,
    shelterKind: undefined,
    ventilationAirflowHours: undefined,
    ...overrides,
  };
  return { ...base, livestock: [herd] };
}

function firstMatchingDay(predicate: (day: number) => boolean): number {
  for (let day = 1; day <= 365; day += 1) {
    if (predicate(day)) return day;
  }
  throw new Error('no matching day');
}

describe('thermal early warning delivery', () => {
  test('F-4: forecast bands publish the same thermal indices as the herd projection', () => {
    const forecast = forecastWeatherWithConfidence(SEED, 150, 1, 149);
    const band = publishedForecastBand(forecast);
    const expected = herdClimateProjection({
      tMaxC: forecast.point.tMaxC,
      tMinC: forecast.point.tMinC,
      relativeHumidityPct: forecast.point.relativeHumidityPct,
      windMs: forecast.point.windMs,
    });
    expect(band.thi).toBe(expected.thi);
    expect(band.windChillC).toBe(expected.windChillC);
    expect(band.heatDanger).toBe(expected.heatDanger);
    expect(band.coldDanger).toBe(expected.coldDanger);
    expect(band.thermalEnablingTool).toBe('manage_livestock action:shelter');

    const state = herdState();
    const tool = findTool('get_weather_forecast');
    const result = tool?.invoke(state, { days: 1 }, context);
    const row = (
      result?.data as {
        readonly forecasts?: readonly {
          readonly thi?: number;
          readonly heatDanger?: boolean;
          readonly thermalEnablingTool?: string;
        }[];
      }
    )?.forecasts?.[0];
    expect(typeof row?.thi).toBe('number');
    expect(typeof row?.heatDanger).toBe('boolean');
    expect(row?.thermalEnablingTool).toBe('manage_livestock action:shelter');
  });

  test('F-2: get_herd_status thermal block publishes the enabling tool', () => {
    const tool = findTool('get_herd_status');
    const status = tool?.invoke(herdState(), { detail: 'herd' }, context);
    const thermal = (
      status?.data as {
        readonly herds?: readonly {
          readonly thermal?: { readonly enablingTool?: string };
        }[];
      }
    )?.herds?.[0]?.thermal;
    expect(thermal?.enablingTool).toBe('manage_livestock action:shelter');
  });

  test('F-6: the heat-window alert is high severity so the prompt keeps it', () => {
    const hotDay = firstMatchingDay(
      (day) => weatherForRunDay({ seed: SEED, yearIndex: 0, day }).tMaxC >= 32,
    );
    const base = herdState();
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: hotDay },
    };
    const alert = domainObservationAlerts(state, SEED).find((candidate) =>
      candidate.id.includes('heat_window:H-001'),
    );
    expect(alert).toBeDefined();
    expect(alert?.severity).toBe('high');
  });

  test('F-3: cold-window alert fires on a forecast wind chill in the danger band', () => {
    const coldDay = firstMatchingDay((day) => {
      const weather = weatherForRunDay({ seed: SEED, yearIndex: 0, day });
      return coldStressIndex(weather.tMinC, weather.windMs) <= -12;
    });
    const base = herdState();
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: coldDay },
    };
    const cold = domainObservationAlerts(state, SEED).find((candidate) =>
      candidate.id.includes('cold_window:H-001'),
    );
    expect(cold).toBeDefined();
    expect(cold?.message).toContain('manage_livestock action:shelter');
  });

  test('F-1: heat danger has one humidity-aware rule', () => {
    for (const rh of [20, 30, 50, 70, 90]) {
      expect(
        stressIsDangerous(heatStressIndex(32, rh), 'heat', rh),
        `rh ${rh}`,
      ).toBe(heatStressDanger(32, rh));
    }
    expect(heatStressDanger(31.4, 55.2)).toBe(false);
  });
});
