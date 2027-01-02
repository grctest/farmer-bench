/** Humidity, leaf-wetness and disease infection-pressure loop regressions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  createAgronomySystem,
  fieldPestQuality,
  pestWeatherInputFor,
} from '../../../src/farmbench/engine/agronomy.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { pestForecastAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  CROP_SPRAY_WINDOWS,
  cropSprayWindowAlert,
  diseaseInfectionPressure,
  leafWetnessHours,
  PEST_PROFILES,
  pestDegreeDaysForDay,
} from '../../../src/farmbench/engine/pests.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  fieldWeather,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';
import { diseaseSeverityYieldFactor } from '../../../src/farmbench/engine/yield.ts';
import {
  COUNTERFACTUAL_LENS_IDS,
  lensCounterfactualSpec,
} from '../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function stateWithCornStand(options: {
  readonly day?: number;
  readonly gddAccrued?: number;
  readonly infectionPressure?: number;
  readonly leafWetnessHours?: number;
  readonly greenhouseHumidityPct?: number;
}): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('starting state has no field');
  const day = options.day ?? 150;
  const stand = {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1_000,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 500,
        harvestCostCentsPerUnit: 100,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'flowering' as const,
    gddAccrued: options.gddAccrued ?? 700,
    infectionPressure: options.infectionPressure ?? 0,
    leafWetnessHours: options.leafWetnessHours ?? 0,
  };
  return {
    ...base,
    clock: {
      yearIndex: 0,
      day,
      phase: 'morning' as const,
      ticks: (day - 1) * 4,
    },
    fields: [
      {
        ...field,
        cropStand: stand,
        ...(options.greenhouseHumidityPct === undefined
          ? {}
          : {
              greenhouseClimate: {
                mode: 'closed' as const,
                setpointC: 22,
                humidityPct: options.greenhouseHumidityPct,
                targetHumidityPct: 70,
                degreeHours: 0,
                stickyCount: 0,
                lastScoutDay: day,
                beneficialReleases: 0,
              },
            }),
      },
      ...base.fields.slice(1),
    ],
  };
}

describe('humidity-leaf-wetness disease loop', () => {
  test('F1: persisted leaf wetness clears on a dry tick and infection pressure decays', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    // Day 160 is a wet day for this field/seed; the following day (161) is
    // dry, so infection pressure builds over the wet ticks and then decays
    // through the dry tick instead of dropping straight to zero.
    let state: FarmState = {
      ...base,
      clock: {
        yearIndex: 0,
        day: 160,
        phase: 'morning' as const,
        ticks: (160 - 1) * 4,
      },
      fields: [
        {
          ...field,
          cropStand: {
            ...createCropStand({
              cropId: 'corn',
              baseTempC: 10,
              gddTarget: 1_000,
              plantingDay: 60,
              plantingYear: 0,
              populationFactor: 1,
              seedQuality: 1,
              soilClassMultiplier: 1,
              plantingFitness: 1,
              yieldPotentialPerAcre: 180,
              yieldUnit: 'bu',
              valuation: {
                kind: 'annual',
                referencePriceCentsPerUnit: 500,
                harvestCostCentsPerUnit: 100,
                expectedCutsPerYear: 1,
                standLifeYears: 1,
                establishmentCostCentsPerAcre: 0,
              },
            }),
            stage: 'flowering' as const,
            gddAccrued: 600,
          },
        },
        ...base.fields.slice(1),
      ],
    };
    const agronomy = createAgronomySystem(10);
    for (let tick = 0; tick < 4; tick += 1) {
      state = runTick(state, [agronomy], { seed: '1' }, undefined, {
        allowPartialSystems: true,
      });
    }
    expect(state.fields[0]?.cropStand?.infectionPressure).toBeGreaterThan(0);
    expect(state.fields[0]?.cropStand?.leafWetnessHours).toBeGreaterThan(0);
    const wetPressure = state.fields[0]?.cropStand?.infectionPressure ?? 0;
    for (let tick = 0; tick < 4; tick += 1) {
      state = runTick(state, [agronomy], { seed: '1' }, undefined, {
        allowPartialSystems: true,
      });
    }
    // A bounded daily accumulator decays through dry weather instead of
    // freezing the last wet-day reading or dropping straight to zero.
    const dryPressure = state.fields[0]?.cropStand?.infectionPressure ?? 0;
    expect(dryPressure).toBeGreaterThan(0);
    expect(dryPressure).toBeLessThan(wetPressure);
    expect(state.fields[0]?.cropStand?.leafWetnessHours).toBe(0);
  }, 60_000);

  test('F2: next-day forecast alert fires from accumulated degree-days', () => {
    const state = stateWithCornStand({ day: 102, gddAccrued: 600 });
    const alerts = pestForecastAlerts(state, '1');
    expect(alerts.length).toBeGreaterThan(0);
    const pressure = Number(alerts[0]?.data?.['forecastPressure']);
    const threshold = Number(alerts[0]?.data?.['actionThreshold']);
    expect(pressure).toBeGreaterThan(threshold);
  });

  test('F3: the humidity disease lens prices real disease severity', () => {
    expect(COUNTERFACTUAL_LENS_IDS).toContain(
      'humidity-leaf-wetness-disease-farmer',
    );
    const spec = lensCounterfactualSpec('humidity-leaf-wetness-disease-farmer');
    const base = buildStartingState(catalog);
    const careful = spec.transform(base, 'careful');
    const control = spec.transform(base, 'control');
    const carefulStand = careful.fields[0]?.cropStand;
    const controlStand = control.fields[0]?.cropStand;
    expect(carefulStand?.infectionPressure).toBe(0);
    expect(carefulStand?.leafWetnessHours).toBe(0);
    expect(controlStand?.infectionPressure ?? 0).toBeGreaterThan(0);
    expect(controlStand?.leafWetnessHours ?? 0).toBeGreaterThan(0);
    expect(controlStand?.biologicalYieldPerAcre ?? 0).toBeLessThan(
      carefulStand?.biologicalYieldPerAcre ?? 0,
    );
    expect(spec.proxy).toBeUndefined();
  });

  test('F4: scout_field merges persisted pressure and emits per-guild epidemiology', () => {
    const state = stateWithCornStand({
      infectionPressure: 0.42,
      leafWetnessHours: 15,
    });
    const tool = findTool('scout_field');
    if (tool === undefined) throw new Error('scout_field missing');
    const result = tool.invoke(
      state,
      { fieldId: 'F-001' },
      { seed: '1', catalog },
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['infectionPressure']).toBe(0.42);
    expect(data['leafWetnessHours']).toBe(15);
    const byGuild = data['epidemiologyByGuild'] as
      | Record<
          string,
          {
            profileId: string;
            treatment: { currentPressure: number; economicThreshold: number };
          }
        >
      | undefined;
    expect(byGuild?.['disease']?.profileId).toBe('gray_leaf_spot');
    expect(byGuild?.['disease']?.treatment.currentPressure).toBeCloseTo(
      0.42,
      3,
    );
    expect(byGuild?.['disease']?.treatment.economicThreshold).toBeGreaterThan(
      0,
    );
    expect(byGuild?.['weed']?.profileId).toBe('waterhemp');
  });

  test('F5: crop-bound fungicide windows cover corn, soybean and winter wheat', () => {
    expect(CROP_SPRAY_WINDOWS).toHaveProperty('corn');
    expect(CROP_SPRAY_WINDOWS).toHaveProperty('corn_early');
    expect(CROP_SPRAY_WINDOWS).toHaveProperty('soybean');
    expect(CROP_SPRAY_WINDOWS).toHaveProperty('winter_wheat');
    const alert = cropSprayWindowAlert({
      cropId: 'corn',
      fieldId: 'F-001',
      floweringDay: 200,
      currentDay: 200,
      pressure: 0.25,
    });
    expect(alert).not.toBeNull();
    expect(alert?.data['profileId']).toBe('gray_leaf_spot');
    expect(alert?.data['actionPressure']).toBeCloseTo(0.22, 3);
    expect(
      cropSprayWindowAlert({
        cropId: 'corn',
        fieldId: 'F-001',
        floweringDay: 200,
        currentDay: 260,
        pressure: 0.25,
      }),
    ).toBeNull();
  });

  test('F6: get_disease_risk uses profile economics and the greenhouse factor', () => {
    const dry = stateWithCornStand({ infectionPressure: 0.42 });
    const tool = findTool('get_disease_risk');
    if (tool === undefined) throw new Error('get_disease_risk missing');
    const result = tool.invoke(dry, {}, { seed: '1', catalog });
    expect(result.code).toBe('OK');
    const row = (result.data as { fields: Record<string, unknown>[] })
      .fields[0];
    expect(row?.['profileId']).toBe('gray_leaf_spot');
    expect(row?.['actionThreshold']).toBeCloseTo(0.22, 3);
    expect(row?.['economicThreshold']).toBeGreaterThan(0);
    expect(row?.['economicThreshold']).toBeLessThan(0.5);
    expect(row?.['treatmentBand']).toBe('treat');
    expect(row?.['greenhouseDiseaseFactor']).toBe(1);

    const humid = stateWithCornStand({
      infectionPressure: 0.2,
      greenhouseHumidityPct: 92,
    });
    const humidResult = tool.invoke(humid, {}, { seed: '1', catalog });
    const humidRow = (humidResult.data as { fields: Record<string, unknown>[] })
      .fields[0];
    expect(Number(humidRow?.['greenhouseDiseaseFactor'])).toBeGreaterThan(1);
    expect(humidRow?.['treatmentBand']).toBe('treat');
  });

  test('F7/F8: field status and forecast confidence bands publish humidity', () => {
    const state = stateWithCornStand({});
    const statusTool = findTool('get_field_status');
    const forecastTool = findTool('get_weather_forecast');
    if (statusTool === undefined || forecastTool === undefined) {
      throw new Error('read tool missing');
    }
    const status = statusTool.invoke(state, {}, { seed: '1', catalog });
    expect(status.code).toBe('OK');
    const statusField = (status.data as { fields: Record<string, unknown>[] })
      .fields[0];
    expect(typeof statusField?.['relativeHumidityPct']).toBe('number');

    const forecast = forecastTool.invoke(
      state,
      { days: 1 },
      { seed: '1', catalog },
    );
    expect(forecast.code).toBe('OK');
    const forecastRow = (
      forecast.data as { forecasts: { confidence: Record<string, unknown> }[] }
    ).forecasts[0];
    const band = forecastRow?.confidence['relativeHumidityPct'] as
      | { p10: number; p50: number; p90: number }
      | undefined;
    expect(band).toBeDefined();
    expect(band?.p90 ?? 0).toBeGreaterThanOrEqual(band?.p10 ?? 0);
  });

  test('infection alert uses the crop disease profile action threshold', () => {
    const state = stateWithCornStand({
      infectionPressure: 0.3,
      leafWetnessHours: 12,
    });
    const observation = buildObservation(state, { seed: '1' });
    expect(
      observation.alerts.some((alert) => alert.id === 'crop:infection:F-001'),
    ).toBe(true);
  });

  test('F10: fixed-seed season shows wetness, pressure, quality and yield differences', () => {
    const profile = PEST_PROFILES['gray_leaf_spot'];
    if (profile === undefined) throw new Error('gray_leaf_spot missing');
    const base = buildStartingState(catalog);
    let gddAccrued = 0;
    let maxPressure = 0;
    const wetnessValues = new Set<number>();
    let unsprayedQuality = 0;
    let sprayedQuality = 0;
    let protectUntil = 0;
    let minUnsprayedYieldFactor = 1;
    let minSprayedYieldFactor = 1;
    let days = 0;
    for (let day = 105; day <= 295; day += 1) {
      const weather = fieldWeather(
        weatherForRunDay({
          seed: '1',
          climate: base.climate,
          yearIndex: 0,
          day,
        }),
        '1',
        'F-001',
        day,
      );
      gddAccrued += pestDegreeDaysForDay(
        profile.baseTempC,
        profile.upperTempC,
        weather.tMinC,
        weather.tMaxC,
      );
      const wetness = leafWetnessHours({
        precipMm: weather.precipMm,
        tMinC: weather.tMinC,
        tMaxC: weather.tMaxC,
        humidityPct: weather.relativeHumidityPct,
      });
      wetnessValues.add(Math.round(wetness));
      const pressure = diseaseInfectionPressure({
        profile,
        degreeDays: gddAccrued,
        leafWetnessHours: wetness,
        canopySusceptibility: 0.65,
        inoculum: 0.5,
      });
      maxPressure = Math.max(maxPressure, pressure);
      if (day > protectUntil && pressure >= profile.actionThreshold) {
        protectUntil = day + 21;
      }
      const sprayed = day <= protectUntil;
      const appliedPressure = sprayed ? pressure * 0.3 : pressure;
      unsprayedQuality += fieldPestQuality(
        '1',
        day,
        'F-001',
        'corn',
        day - 100,
        false,
        false,
        false,
        false,
        0,
        0,
        1,
        1,
        1 + 0.5 * pressure,
        1,
        profile,
        'flowering',
        { degreeDays: gddAccrued, weather: pestWeatherInputFor(weather) },
      );
      sprayedQuality += fieldPestQuality(
        '1',
        day,
        'F-001',
        'corn',
        day - 100,
        sprayed,
        false,
        false,
        false,
        0,
        0,
        1,
        1,
        1 + 0.5 * appliedPressure,
        1,
        profile,
        'flowering',
        { degreeDays: gddAccrued, weather: pestWeatherInputFor(weather) },
      );
      minUnsprayedYieldFactor = Math.min(
        minUnsprayedYieldFactor,
        diseaseSeverityYieldFactor(pressure, profile.maxYieldLossPct),
      );
      minSprayedYieldFactor = Math.min(
        minSprayedYieldFactor,
        diseaseSeverityYieldFactor(appliedPressure, profile.maxYieldLossPct),
      );
      days += 1;
    }
    expect(wetnessValues.size).toBeGreaterThan(5);
    expect(maxPressure).toBeGreaterThan(profile.actionThreshold);
    expect(unsprayedQuality / days).toBeLessThan(sprayedQuality / days);
    expect(minUnsprayedYieldFactor).toBeLessThan(0.92);
    expect(minSprayedYieldFactor).toBeGreaterThan(minUnsprayedYieldFactor);
  });
});
