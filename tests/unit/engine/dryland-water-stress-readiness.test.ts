/** Targeted regression tests for dryland-water-stress-farmer environmental readiness. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  createAgronomySystem,
  etWaterQualityFactor,
} from '../../../src/farmbench/engine/agronomy.ts';
import { fieldCropCoefficientForEt } from '../../../src/farmbench/engine/agronomy-field-weather.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { advanceZoneTick } from '../../../src/farmbench/engine/crop-zones.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { environmentalReadinessAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  ensureFieldWater,
  fieldWaterBudgetView,
} from '../../../src/farmbench/engine/water-rights.ts';
import {
  etDeficitYieldFactor,
  WATER_STRESS_KY,
  waterStressStageFor,
} from '../../../src/farmbench/engine/yield.ts';
import { lensCounterfactualSpec } from '../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import { TOOL_REGISTRY } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function toolNamed(name: string) {
  const tool = TOOL_REGISTRY.find((candidate) => candidate.name === name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool;
}

function cornStand(stage = 'flowering') {
  return {
    ...createCropStand({
      cropId: 'corn_early',
      baseTempC: 10,
      gddTarget: 1_000,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 180,
      yieldUnit: 'bu',
    }),
    stage,
  } as NonNullable<FarmState['fields'][number]['cropStand']>;
}

describe('dryland water-stress readiness', () => {
  test('corn emergence and mature map to explicit low-Ky entries', () => {
    expect(WATER_STRESS_KY.corn.emergence).toBe(0.4);
    expect(WATER_STRESS_KY.corn.mature).toBe(0.2);
    expect(waterStressStageFor('corn', 'emergence')).toBe('emergence');
    expect(waterStressStageFor('corn', 'mature')).toBe('mature');
    expect(etDeficitYieldFactor('corn', 50, 100, 'emergence')).toBeCloseTo(
      0.8,
      6,
    );
    expect(etDeficitYieldFactor('corn', 50, 100, 'mature')).toBeCloseTo(0.9, 6);
  });

  test('zone telemetry persists the ET-deficit water channel and stage', () => {
    const zone = { id: 'Z-01', acres: 20, cropStand: cornStand('flowering') };
    const advanced = advanceZoneTick(zone as never, {
      day: 120,
      yearIndex: 0,
      phase: 'afternoon',
      tMinC: 15,
      tMaxC: 28,
      quality: {
        waterQuality: 0.35,
        waterStressKyStage: 'VT_R1',
        etDeficitFactor: 0.35,
      },
    });
    expect(advanced.cropStand?.waterStressKyStage).toBe('VT_R1');
    expect(advanced.cropStand?.etDeficitFactor).toBeCloseTo(0.35, 6);
  });

  test('irrigation no longer discounts ET potential in the counterfactual', () => {
    const base = {
      cropId: 'corn',
      stage: 'vegetative',
      legacyWaterQuality: 1,
      etActualMm: 0.6,
      etPotentialMm: 1,
      irrigated: false,
    };
    expect(etWaterQualityFactor({ ...base, irrigated: true })).toBeCloseTo(
      etWaterQualityFactor(base),
      6,
    );
  });

  test('soil ET demand applies the crop coefficient', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0] as FarmState['fields'][number];
    expect(
      fieldCropCoefficientForEt({
        ...field,
        cropStand: cornStand('flowering'),
      }),
    ).toBeGreaterThan(1);
    expect(
      fieldCropCoefficientForEt({
        ...field,
        cropStand: undefined,
        zones: undefined,
      }),
    ).toBe(1);
  });

  test('field water budget reports the lazily created default right for parity', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0] as FarmState['fields'][number];
    const view = fieldWaterBudgetView(state, field);
    const resolved = ensureFieldWater(
      state.water,
      field,
      state.clock.yearIndex,
      field.parcelFeatures,
      state.clock.day,
    );
    expect(resolved).toBeDefined();
    expect(view.rightSource).toBe('default');
    expect(view.rightsMl).toBe(resolved?.right.annualLimitMl);
    expect(view.wellCapacityLpm).toBeGreaterThan(0);
  });

  test('water stress alert fires per zone with a live settlement path', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0] as FarmState['fields'][number];
    const zonedState: FarmState = {
      ...state,
      fields: [
        {
          ...field,
          zones: [
            {
              id: 'Z-01',
              acres: field.acres / 2,
              cropStand: {
                ...cornStand('flowering'),
                waterStressKyStage: 'VT_R1',
                etDeficitFactor: 0.35,
              },
            },
          ] as never,
        },
      ],
    };
    const alerts = environmentalReadinessAlerts(zonedState, undefined);
    const waterAlerts = alerts.filter((alert) =>
      alert.id.startsWith(`crop:water_stress:${field.id}`),
    );
    expect(waterAlerts.length).toBeGreaterThan(0);
    const alert = waterAlerts[0];
    expect(alert?.enablingTool).toBe('get_field_status');
    expect(
      (alert?.data as { advisoryOnly?: boolean } | undefined)?.advisoryOnly,
    ).toBe(false);
  });

  test('get_climate reports a regime and drought outlook before the first tick', () => {
    const state = buildStartingState(catalog);
    const result = toolNamed('get_climate').invoke(state, {}, {
      seed: '1',
      catalog,
    } as never);
    const data = result.data as {
      regime?: unknown;
      droughtOutlook?: {
        regimeProbability?: number | null;
        severeDroughtBand?: { yieldLossMidpoint?: number | null } | null;
      };
    };
    expect(data.regime).not.toBeNull();
    expect(data.droughtOutlook?.regimeProbability).toBeGreaterThan(0);
    expect(
      data.droughtOutlook?.severeDroughtBand?.yieldLossMidpoint,
    ).toBeCloseTo(0.5, 6);
  });

  test('get_field_microclimate publishes ET demand and humidity', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0] as FarmState['fields'][number];
    const result = toolNamed('get_field_microclimate').invoke(
      state,
      { fieldId: field.id },
      { seed: '1', catalog } as never,
    );
    const rows = (
      result.data as {
        microclimates?: readonly { localWeather?: Record<string, unknown> }[];
      }
    ).microclimates;
    const local = rows?.[0]?.localWeather;
    expect(typeof local?.['et0Mm']).toBe('number');
    expect(typeof local?.['solarMj']).toBe('number');
    expect(typeof local?.['relativeHumidityPct']).toBe('number');
  });

  test('dryland-water-stress-farmer counterfactual varies water, not fertility', () => {
    const spec = lensCounterfactualSpec('dryland-water-stress-farmer');
    const state = buildStartingState(catalog);
    const dry = spec.transform(state, 'control');
    const wet = spec.transform(state, 'careful');
    const fieldDry = dry.fields[0] as FarmState['fields'][number];
    const fieldWet = wet.fields[0] as FarmState['fields'][number];
    expect(fieldWet.soil.waterMm).toBeGreaterThan(fieldDry.soil.waterMm);
    expect(fieldWet.soil.nitrogenKgHa).toBe(fieldDry.soil.nitrogenKgHa);
    expect(
      (fieldWet.cropStand?.biologicalYieldPerAcre ?? 0) >
        (fieldDry.cropStand?.biologicalYieldPerAcre ?? 0),
    ).toBe(true);
  });

  test('a zoned drought stand still runs the agronomy water channel', async () => {
    const run = await createRun({ seed: 'dryland-zoned-water' });
    const field = run.state.fields[0] as FarmState['fields'][number];
    const withStand: FarmState = {
      ...run.state,
      clock: clockAtTick(149 * 4 + 2),
      fields: [
        {
          ...field,
          soil: {
            ...field.soil,
            waterMm: field.soil.wiltingPointMm,
          },
          zones: (field.zones ?? []).map((zone, index) =>
            index === 0 ? { ...zone, cropStand: cornStand('flowering') } : zone,
          ) as never,
        },
      ],
    };
    const ticked = runTick(
      withStand,
      [createAgronomySystem(10)],
      {
        seed: 'dryland-zoned-water',
      },
      undefined,
      { allowPartialSystems: true },
    );
    const tickedField = ticked.fields[0] as FarmState['fields'][number];
    const zoneStand = (tickedField.zones ?? [])[0]?.cropStand;
    expect(zoneStand).toBeDefined();
    expect(zoneStand?.etDeficitFactor ?? 1).toBeLessThan(1);
    expect(zoneStand?.waterStressKyStage).toBe('VT_R1');
  });
});
