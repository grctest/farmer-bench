import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { settleFieldWeatherAndSoil } from '../../src/farmbench/engine/agronomy-field-weather.ts';
import {
  advanceGreenhouseNight,
  greenhouseDiseaseFactorForDay,
} from '../../src/farmbench/engine/greenhouse-climate.ts';
import { estimateCalibratedHarvestMoisturePct } from '../../src/farmbench/engine/harvest-moisture.ts';
import { buildObservationContext } from '../../src/farmbench/engine/observe-views.ts';
import { microclimateGridCouplingEnabledFor } from '../../src/farmbench/engine/run-config.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  cellWeatherInputs,
  standardCellWeatherFor,
} from '../../src/farmbench/engine/spatial/weather-field.ts';
import type { FieldState } from '../../src/farmbench/engine/state/field-state.ts';
import {
  convectiveCellForDay,
  dailyWeather,
  fieldLocationFromId,
  fieldWeather,
  forecastWeather,
  frostPocketOffsetForProfile,
  hailDamageForField,
  MICROCLIMATE_CATALOG,
  microclimateForIdentity,
  weatherForField,
  weatherForRunDay,
} from '../../src/farmbench/engine/weather.ts';
import {
  harvestFrostOutcome,
  harvestFrostRefusal,
} from '../../src/farmbench/tools/harvest-gates.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#microclimate-tails]]
const SEED = 'microclimate-tails-seed';
const PARCEL = 'home_place_40';

function opened() {
  return buildStartingState(awaitCatalog);
}

const awaitCatalog = await loadCatalogBundle();

describe('microclimate catalog seeding', () => {
  test('opening fields receive deterministic non-neutral catalog profiles', () => {
    const state = opened();
    const field = state.fields[0];
    expect(field?.microclimate).toBeDefined();
    expect(field?.microclimate).toEqual(
      microclimateForIdentity(field?.id ?? '', field?.parcelId ?? ''),
    );
    // The identity hash draws from the non-neutral catalog slots, so the
    // opening field is never the neutral benchmark loam.
    const neutral = MICROCLIMATE_CATALOG.find(
      (entry) => entry.id === 'benchmark-loam',
    );
    expect(field?.microclimate).not.toEqual({
      relativeElevationM: neutral?.relativeElevationM ?? 0,
      frostPocketOffsetC: neutral?.frostPocketOffsetC ?? 0,
      drydownRatePctPerDay: neutral?.drydownRatePctPerDay ?? 0,
      hailRiskMultiplier: neutral?.hailRiskMultiplier ?? 1,
    });
    expect(microclimateForIdentity('F-002', PARCEL)).not.toEqual(
      microclimateForIdentity('F-004', PARCEL),
    );
    expect(
      MICROCLIMATE_CATALOG.some(
        (entry) => entry.slopePct > 0 && entry.aspect !== 'flat',
      ),
    ).toBe(true);
  });

  test('a neutral profile keeps unprofiled weather behaviour', () => {
    const state = opened();
    const field = state.fields[0];
    const regional = dailyWeather(SEED, 180);
    const neutral = {
      relativeElevationM: 0,
      frostPocketOffsetC: 0,
      drydownRatePctPerDay: 0,
      hailRiskMultiplier: 1,
    };
    expect(fieldWeather(regional, SEED, field?.id ?? '', 180, neutral)).toEqual(
      fieldWeather(regional, SEED, field?.id ?? '', 180),
    );
    expect(frostPocketOffsetForProfile()).toBe(0);
  });
});

describe('field microclimate tails', () => {
  const low = microclimateForIdentity('F-001', PARCEL);
  const ridge = microclimateForIdentity('F-003', PARCEL);
  const days = Array.from({ length: 7 }, (_, index) => 200 + index);

  test('frost pocket and elevation shift field temperature in reachable bounds', () => {
    const lowWeather = weatherForField({
      seed: SEED,
      yearIndex: 0,
      day: 180,
      fieldId: 'F-002',
      profile: low,
    });
    const ridgeWeather = weatherForField({
      seed: SEED,
      yearIndex: 0,
      day: 180,
      fieldId: 'F-003',
      profile: ridge,
    });
    expect(frostPocketOffsetForProfile(low)).toBeLessThan(0);
    expect(frostPocketOffsetForProfile(ridge)).toBeGreaterThan(0);
    expect(lowWeather.tMinC).toBeLessThan(ridgeWeather.tMinC);
    expect(frostPocketOffsetForProfile(low)).toBeGreaterThanOrEqual(-3);
    expect(frostPocketOffsetForProfile(ridge)).toBeLessThanOrEqual(3);
  });

  test('hail exposure and drydown rate differ between seeded profiles', () => {
    const swath = hailDamageForField({
      regionalIntensity: 0.9,
      swathIntensity: 0.8,
      hailRiskMultiplier: low.hailRiskMultiplier ?? 1,
    });
    const exposed = hailDamageForField({
      regionalIntensity: 0.9,
      swathIntensity: 0.8,
      hailRiskMultiplier: ridge.hailRiskMultiplier ?? 1,
    });
    expect(exposed).toBeGreaterThan(swath);
    const moistureFor = (fieldId: string, profile: typeof low): number => {
      const weatherDays = days.map((day) =>
        weatherForField({
          seed: SEED,
          yearIndex: 0,
          day,
          fieldId,
          profile,
        }),
      );
      const rate = profile.drydownRatePctPerDay ?? 0;
      return estimateCalibratedHarvestMoisturePct({
        cropId: 'corn',
        baseDrydownRatePctPerDay: rate,
        drydownRateOverridePctPerDay: rate,
        maturityMoisturePct: 30,
        rewetPctPerMm: 0.4,
        baseTemperatureC: 10,
        weatherDays,
        relativeHumidityPct: weatherDays.map((day) => day.relativeHumidityPct),
      });
    };
    expect(moistureFor('F-003', ridge)).toBeLessThan(moistureFor('F-002', low));
  });

  test('forecast basis and settlement resolve the same field weather', () => {
    const state = opened();
    const field: FieldState = {
      ...(state.fields[0] as FieldState),
      id: 'F-003',
      microclimate: ridge,
    };
    const context = {
      completedClock: { yearIndex: 0, day: 180, phase: 'morning', ticks: 719 },
    };
    const basis = weatherForField({
      seed: SEED,
      yearIndex: 0,
      day: 180,
      fieldId: field.id,
      profile: ridge,
    });
    const settled = settleFieldWeatherAndSoil({
      state,
      field,
      weather: weatherForRunDay({ seed: SEED, yearIndex: 0, day: 180 }),
      seed: SEED,
      context: context as never,
      drought: false,
      frost: false,
      notices: [],
      repairOrders: [],
      burstRepairs: [],
      nextWorkOrderNumber: 1,
    });
    expect(settled.localWeather.tMinC).toBe(basis.tMinC);
    expect(settled.localWeather.precipMm).toBe(basis.precipMm);
    const forecast = forecastWeather(SEED, 180, 0, 180, {
      fieldId: field.id,
      profile: ridge,
      yearIndex: 0,
    });
    expect(Math.abs(forecast.tMinC - basis.tMinC)).toBeLessThanOrEqual(1);
    const outlook = buildObservationContext(state, { seed: SEED }).fields.find(
      (row) => row.id === 'F-001',
    ) as {
      weatherOutlook?: {
        day: number;
        settled: { tMinC: number };
        forecast: { tMinC: number };
      };
    };
    expect(outlook.weatherOutlook?.settled.tMinC).toBe(
      weatherForField({
        seed: SEED,
        yearIndex: state.clock.yearIndex,
        day: outlook.weatherOutlook?.day ?? state.clock.day,
        fieldId: 'F-001',
        profile: state.fields[0]?.microclimate,
      }).tMinC,
    );
    expect(typeof outlook.weatherOutlook?.forecast.tMinC).toBe('number');
  });

  test('frost settlement keeps the field pocket instead of a global floor', () => {
    const state = opened();
    const context = {
      completedClock: { yearIndex: 0, day: 180, phase: 'morning', ticks: 719 },
    };
    const killFor = (id: string, profile: typeof low): number => {
      const field: FieldState = {
        ...(state.fields[0] as FieldState),
        id,
        microclimate: profile,
      };
      return settleFieldWeatherAndSoil({
        state,
        field,
        weather: dailyWeather(SEED, 180),
        seed: SEED,
        context: context as never,
        drought: false,
        frost: true,
        notices: [],
        repairOrders: [],
        burstRepairs: [],
        nextWorkOrderNumber: 1,
      }).frostKillMinC;
    };
    const lowKill = killFor('F-002', low);
    const ridgeKill = killFor('F-003', ridge);
    expect(lowKill).toBeLessThan(ridgeKill);
    expect(lowKill).toBeGreaterThanOrEqual(-5.5);
    expect(ridgeKill).toBeLessThanOrEqual(-0.5);
  });
});

describe('standard cell weather', () => {
  const low = microclimateForIdentity('F-001', PARCEL);

  test('a bounded read returns correlated, deterministic per-cell values', () => {
    const day = 200;
    const weather = dailyWeather(SEED, day);
    const input = {
      seed: SEED,
      fieldId: 'F-002',
      weather,
      day,
      widthM: 20_000,
      lengthM: 20_000,
      cols: 4,
      rows: 4,
    };
    const near = standardCellWeatherFor({ ...input, row: 3, col: 3 });
    const far = standardCellWeatherFor({ ...input, row: 0, col: 0 });
    expect(standardCellWeatherFor({ ...input, row: 3, col: 3 })).toEqual(near);
    const location = fieldLocationFromId('F-002');
    const cell = convectiveCellForDay(SEED, day);
    const nearKm =
      Math.hypot(location.xM + 7500 - cell.xM, location.yM + 7500 - cell.yM) /
      1000;
    const farKm =
      Math.hypot(location.xM - 7500 - cell.xM, location.yM - 7500 - cell.yM) /
      1000;
    expect(farKm).toBeGreaterThan(nearKm);
    expect(near.correlation).toBeGreaterThan(far.correlation);
    expect(near.precipMm).toBeGreaterThanOrEqual(0);
    expect(near.precipMm).toBeLessThanOrEqual(weather.precipMm * 1.75 + 0.1);
    expect(far.precipMm).toBeLessThanOrEqual(weather.precipMm * 1.75 + 0.1);
    const dry = standardCellWeatherFor({
      ...input,
      row: 3,
      col: 3,
      weather: dailyWeather(SEED, 180),
      day: 180,
    });
    expect(dry.precipMm).toBe(0);
  });

  test('a placed profile shifts cell temperature and exposure', () => {
    const day = 200;
    const weather = dailyWeather(SEED, day);
    const base = {
      seed: SEED,
      fieldId: 'F-002',
      weather,
      day,
      widthM: 20_000,
      lengthM: 20_000,
      cols: 4,
      rows: 4,
      col: 3,
      row: 3,
    };
    const plain = standardCellWeatherFor(base);
    const profiled = standardCellWeatherFor({ ...base, profile: low });
    expect(profiled.tMinC).toBeLessThan(plain.tMinC);
    const storm = convectiveCellForDay(SEED, day);
    const relocated = standardCellWeatherFor({
      ...base,
      locationM: { xM: storm.xM + 20_000, yM: storm.yM + 20_000 },
    });
    expect(relocated.correlation).not.toBe(plain.correlation);
  });

  test('cell inputs apply the CellWeatherDelta on the settlement path', () => {
    const day = 200;
    const weather = dailyWeather(SEED, day);
    const wired = cellWeatherInputs(
      weather.precipMm / 4,
      weather.tMinC,
      weather.tMaxC,
      {
        tempDeltaC: 0.4,
        precipFactor: 0.8,
        hailSwath01: 0,
        driftExposure01: 0,
      },
    );
    expect(wired.precipMm).toBeCloseTo((weather.precipMm / 4) * 0.8, 10);
    expect(wired.tMinC).toBe(Math.round((weather.tMinC + 0.4) * 10) / 10);
    expect(wired.tMaxC).toBe(Math.round((weather.tMaxC + 0.4) * 10) / 10);
  });
});

describe('field-microclimate readiness contracts', () => {
  test('harvest frost gate resolves the field pocket and names its override tool', () => {
    const openedState = opened();
    const field = openedState.fields[0] as FieldState;
    const state = { ...openedState, clock: { ...openedState.clock, day: 226 } };
    const neutral = {
      ...field,
      microclimate: {
        relativeElevationM: 0,
        frostPocketOffsetC: 0,
        drydownRatePctPerDay: 0.6,
        hailRiskMultiplier: 1,
      },
    };
    const pocket = {
      ...field,
      microclimate: {
        relativeElevationM: -12,
        frostPocketOffsetC: -3,
        drydownRatePctPerDay: 0.6,
        hailRiskMultiplier: 1,
      },
    };
    const neutralGate = harvestFrostOutcome({
      state,
      field: neutral,
      cropId: 'corn',
      seed: '1',
    });
    const pocketGate = harvestFrostOutcome({
      state,
      field: pocket,
      cropId: 'corn',
      seed: '1',
    });
    expect(neutralGate.gated).toBe(false);
    expect(pocketGate.gated).toBe(true);
    const refusal = harvestFrostRefusal('F-001', 'corn', pocketGate);
    expect(refusal.data['enablingTool']).toBe('harvest_field');
    expect(refusal.data['overrideArg']).toBe('frostOverride');
  });

  test('set_field_microclimate charges a survey and clamps the profile range', () => {
    const state = opened();
    const result = findTool('set_field_microclimate')?.invoke(
      state,
      {
        fieldId: 'F-001',
        frostPocketOffsetC: -9,
        hailRiskMultiplier: 0,
        drydownRatePctPerDay: 0,
      },
      { catalog: awaitCatalog, seed: '1' },
    );
    expect(result?.code).toBe('OK');
    const row = result?.data as {
      readonly costCents: number;
      readonly microclimate: {
        readonly frostPocketOffsetC: number;
        readonly hailRiskMultiplier: number;
        readonly drydownRatePctPerDay: number;
      };
    };
    expect(row.costCents).toBe(15_000);
    expect(row.microclimate.frostPocketOffsetC).toBe(-3);
    expect(row.microclimate.hailRiskMultiplier).toBe(0.25);
    expect(row.microclimate.drydownRatePctPerDay).toBe(0.01);
    expect(result?.state.finance.cashCents).toBe(
      state.finance.cashCents - 15_000,
    );
  });

  test('grid coupling defaults on and the status reads publish the profile', () => {
    expect(microclimateGridCouplingEnabledFor(undefined)).toBe(true);
    expect(
      microclimateGridCouplingEnabledFor({
        microclimateGridCouplingEnabled: false,
      } as never),
    ).toBe(false);
    const state = opened();
    const statusTool = findTool('get_field_status');
    if (statusTool === undefined) throw new Error('status tool missing');
    const status = statusTool.invoke(
      state,
      {},
      { catalog: awaitCatalog, seed: '1' },
    );
    const statusRow = (
      status.data as { fields: readonly Record<string, unknown>[] }
    ).fields[0];
    expect(statusRow?.['microclimate']).toBeDefined();
    expect(statusRow?.['localWeather']).toBeDefined();
    const microTool = findTool('get_field_microclimate');
    if (microTool === undefined) throw new Error('microclimate tool missing');
    const micro = microTool.invoke(
      state,
      {},
      { catalog: awaitCatalog, seed: '1' },
    );
    const microRow = (
      micro.data as {
        microclimates: readonly Record<string, unknown>[];
      }
    ).microclimates[0];
    expect(microRow?.['explicit']).toBe(true);
    expect(microRow?.['cellWeather']).toBeDefined();
    const outlookTool = findTool('get_field_harvest_outlook');
    if (outlookTool === undefined) throw new Error('outlook tool missing');
    const outlook = outlookTool.invoke(
      state,
      { fieldId: 'F-001' },
      { catalog: awaitCatalog, seed: '1' },
    );
    const outlookRow = (
      outlook.data as {
        fields: readonly Record<string, unknown>[];
      }
    ).fields[0];
    expect(outlookRow?.['predictedMoisturePct']).toBeNull();
  });
});

describe('greenhouse live humidity path', () => {
  test('night drift uses outside RH and the published target', () => {
    const state = opened();
    const clock = state.clock;
    const withTarget = (targetHumidityPct: number) => ({
      ...state,
      fields: [
        {
          ...(state.fields[0] as FieldState),
          greenhouseClimate: {
            mode: 'vent' as const,
            setpointC: 18,
            humidityPct: 50,
            targetHumidityPct,
            degreeHours: 0,
            stickyCount: 0,
            lastScoutYearIndex: 0,
            lastScoutDay: 1,
            beneficialReleases: 0,
          },
        },
      ],
    });
    const humid = advanceGreenhouseNight(withTarget(95), clock, SEED);
    const dry = advanceGreenhouseNight(withTarget(30), clock, SEED);
    expect(
      humid.fields[0]?.greenhouseClimate?.humidityPct ?? 0,
    ).toBeGreaterThan(dry.fields[0]?.greenhouseClimate?.humidityPct ?? 0);
    const outside = dailyWeather(SEED, clock.day).relativeHumidityPct;
    expect(
      greenhouseDiseaseFactorForDay(SEED, clock.day, {
        humidityPct: 90,
        mode: 'vent',
      }),
    ).not.toBe(
      greenhouseDiseaseFactorForDay(SEED, clock.day, {
        humidityPct: 90,
        mode: 'closed',
      }),
    );
    expect(outside).toBeGreaterThan(0);
  });
});
