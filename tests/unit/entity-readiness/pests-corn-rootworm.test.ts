/** Corn rootworm (`corn_rootworm`) entity-readiness regressions (F-01..F-06). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  createAgronomySystem,
  fieldPestQuality,
  pestPressureComponents,
  pestQualityOptionsFor,
  pestWeatherInputFor,
} from '../../../src/farmbench/engine/agronomy.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import {
  fieldDecisionProjection,
  pestForecastAlerts,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  PEST_PROFILES,
  pestEconomicThresholdPressure,
  pestStressSensitivity,
  pestTreatmentDecision,
} from '../../../src/farmbench/engine/pests.ts';
import {
  createCropStand,
  sensitivitiesForCrop,
} from '../../../src/farmbench/engine/phenology.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  fieldWeather,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';
import { pestEpidemiologyAdvice } from '../../../src/farmbench/tools/registry/field-work-advisory.ts';

const catalog = await loadCatalogBundle();
const SEED = 'corn-rootworm-regression';
const FIELD = 'F-001';
const rootworm = PEST_PROFILES['corn_rootworm'];
if (rootworm === undefined) throw new Error('missing corn_rootworm profile');

const WEATHER = {
  tMinC: 18,
  tMaxC: 30,
  precipMm: 0,
  relativeHumidityPct: 50,
};

function cornStand(overrides: { readonly gddAccrued?: number } = {}) {
  return {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1425,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 220,
      yieldUnit: 'bu',
      sensitivities: sensitivitiesForCrop('corn'),
      valuation: {
        kind: 'annual' as const,
        referencePriceCentsPerUnit: 460,
        harvestCostCentsPerUnit: 40,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'vegetative' as const,
    gddAccrued: overrides.gddAccrued ?? 400,
  };
}

function harvestOrder(field: FarmState['fields'][number]): WorkOrderState {
  return {
    id: 'WO-HARV-CRW',
    operation: 'harvest',
    fieldId: field.id,
    acres: field.acres,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: 0,
    lastProgressTick: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'harvest_crop', cropId: 'corn' },
  } as WorkOrderState;
}

describe('F-01 zoned/whole-field pressure parity', () => {
  test('the shared option builder carries both the degree-day gate and weather', () => {
    const options = pestQualityOptionsFor(400, WEATHER);
    expect(options.degreeDays).toBe(400);
    expect(options.weather).toEqual(pestWeatherInputFor(WEATHER));
  });

  test('dropping either option changes the rootworm read for the same stand', () => {
    const args = [
      SEED,
      150,
      FIELD,
      'corn',
      30,
      rootworm,
      'vegetative',
    ] as const;
    const both = pestPressureComponents(...args, {
      degreeDays: 400,
      weather: pestWeatherInputFor(WEATHER),
    });
    const degreeDayOnly = pestPressureComponents(...args, { degreeDays: 400 });
    const weatherOnly = pestPressureComponents(...args, {
      weather: pestWeatherInputFor(WEATHER),
    });
    expect(both.insects).not.toBe(degreeDayOnly.insects);
    expect(both.insects).not.toBe(weatherOnly.insects);
  });

  test('fieldPestQuality with the shared options matches the explicit both-option call', () => {
    const fromHelper = fieldPestQuality(
      SEED,
      150,
      FIELD,
      'corn',
      30,
      false,
      false,
      false,
      false,
      0,
      0,
      1,
      1,
      1,
      1,
      rootworm,
      'vegetative',
      pestQualityOptionsFor(400, WEATHER),
    );
    const explicit = fieldPestQuality(
      SEED,
      150,
      FIELD,
      'corn',
      30,
      false,
      false,
      false,
      false,
      0,
      0,
      1,
      1,
      1,
      1,
      rootworm,
      'vegetative',
      { degreeDays: 400, weather: pestWeatherInputFor(WEATHER) },
    );
    expect(fromHelper).toBe(explicit);
  });
});

describe('F-05 insect growth is seed/field hashed', () => {
  test('two (seed, field) pairs diverge while an identical pair replays exactly', () => {
    const options = { degreeDays: 400 };
    const base = pestPressureComponents(
      'seed-a',
      150,
      'F-001',
      'corn',
      30,
      rootworm,
      'vegetative',
      options,
    );
    const otherSeed = pestPressureComponents(
      'seed-b',
      150,
      'F-001',
      'corn',
      30,
      rootworm,
      'vegetative',
      options,
    );
    const otherField = pestPressureComponents(
      'seed-a',
      150,
      'F-002',
      'corn',
      30,
      rootworm,
      'vegetative',
      options,
    );
    const replay = pestPressureComponents(
      'seed-a',
      150,
      'F-001',
      'corn',
      30,
      rootworm,
      'vegetative',
      options,
    );
    expect(base.insects).not.toBe(otherSeed.insects);
    expect(base.insects).not.toBe(otherField.insects);
    expect(replay.insects).toBe(base.insects);
  });
});

describe('F-02 harvest prices the settled insect pressure, not the disease channel', () => {
  test('a dry-season rootworm stand books rootworm economics and a value haircut', () => {
    const base = buildStartingState(catalog);
    const field = base.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const state = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              cropStand: {
                ...cornStand(),
                stage: 'mature' as const,
                cumulativeQuality: 0.9,
              },
              cropQuality: {
                ...candidate.cropQuality,
                cropId: 'corn',
                settledPestProfileId: 'corn_rootworm',
                settledPestPressure: 0.5,
              },
            }
          : candidate,
      ),
    } as FarmState;
    const harvested = applyCropWorkOrderCompletion(
      state,
      harvestOrder(field),
      catalog.crops,
      state.clock,
    );
    const lot = harvested.inventory.at(-1);
    expect(lot?.pestEconomics?.profileId).toBe('corn_rootworm');
    expect(lot?.pestEconomics?.valueFactor ?? 1).toBeLessThan(1);
    expect(lot?.valueCentsPerUnit ?? 0).toBeLessThan(
      catalog.crops.crops.find((crop) => crop.id === 'corn')?.base_price
        ?.amount_cents ?? 0,
    );
  });

  test('an unpressured stand books no pest economics', () => {
    const base = buildStartingState(catalog);
    const field = base.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const state = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              cropStand: {
                ...cornStand(),
                stage: 'mature' as const,
                cumulativeQuality: 0.9,
              },
              cropQuality: {
                ...candidate.cropQuality,
                cropId: 'corn',
              },
            }
          : candidate,
      ),
    } as FarmState;
    const harvested = applyCropWorkOrderCompletion(
      state,
      harvestOrder(field),
      catalog.crops,
      state.clock,
    );
    expect(harvested.inventory.at(-1)?.pestEconomics).toBeUndefined();
  });
});

describe('F-02b the Night tick stamps the settled profile pressure', () => {
  test('a Night agronomy tick writes settledPestPressure beside the profile id', () => {
    const base = buildStartingState(catalog);
    const field = base.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const state = {
      ...base,
      clock: { ...base.clock, day: 150, phase: 'night' as const },
      fields: base.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              cropStand: cornStand({ gddAccrued: 500 }) as NonNullable<
                typeof candidate.cropStand
              >,
            }
          : candidate,
      ),
    } as FarmState;
    const after = runTick(
      state,
      [createAgronomySystem(10)],
      { seed: SEED },
      undefined,
      { allowPartialSystems: true, validate: false },
    );
    const settled = after.fields.find(
      (candidate) => candidate.id === FIELD,
    )?.cropQuality;
    expect(settled?.settledPestProfileId).toBeDefined();
    expect(settled?.settledPestPressure ?? 0).toBeGreaterThan(0);
  }, 30_000);
});

describe('F-03 threshold matches the live quality channel', () => {
  const cropValueCentsPerAcre = 220 * 460;
  const sensitivity = pestStressSensitivity('corn');

  test('break-even protects exactly the treatment cost and treats only above it', () => {
    const threshold = pestEconomicThresholdPressure({
      profile: rootworm,
      cropValueCentsPerAcre,
      pestSensitivity: sensitivity,
    });
    expect(threshold).toBeGreaterThan(0);
    expect(threshold).toBeLessThan(1);
    const decision = pestTreatmentDecision({
      profile: rootworm,
      pressure: threshold,
      cropValueCentsPerAcre,
      cropId: 'corn',
    });
    expect(decision.economicThreshold).toBeCloseTo(threshold, 3);

    const treated = fieldPestQuality(
      SEED,
      150,
      FIELD,
      'corn',
      30,
      true,
      false,
      false,
      false,
      0,
      0,
      1,
      1,
      1,
      1,
      rootworm,
      'vegetative',
    );
    const untreated = fieldPestQuality(
      SEED,
      150,
      FIELD,
      'corn',
      30,
      false,
      false,
      false,
      false,
      0,
      0,
      1,
      1,
      1,
      1,
      rootworm,
      'vegetative',
      { pressureOverride: { weeds: 0, insects: threshold, disease: 0 } },
    );
    // The live quality channel applies the crop pest weight to the daily
    // product: the realised yield delta at the threshold equals treatment cost.
    expect(
      (treated ** 0.15 - untreated ** 0.15) * cropValueCentsPerAcre,
    ).toBeCloseTo(rootworm.treatmentCostCentsPerAcre, 0);
    expect(
      pestTreatmentDecision({
        profile: rootworm,
        pressure: threshold - 0.01,
        cropValueCentsPerAcre,
        cropId: 'corn',
      }).treat,
    ).toBe(false);
    expect(
      pestTreatmentDecision({
        profile: rootworm,
        pressure: threshold + 0.01,
        cropValueCentsPerAcre,
        cropId: 'corn',
      }).treat,
    ).toBe(true);
  });

  test('the live reset applies the profile treatmentEfficacy', () => {
    const treated = fieldPestQuality(
      SEED,
      150,
      FIELD,
      'corn',
      30,
      true,
      false,
      false,
      false,
      0,
      0,
      1,
      1,
      1,
      1,
      rootworm,
      'vegetative',
    );
    // floor 0.75 + (1 - 0.75) * 0.75
    expect(treated).toBeCloseTo(0.9375, 6);
  });
});

describe('F-04 next-day rootworm forecast alert', () => {
  function forecastState(gddAccrued: number): FarmState {
    const base = buildStartingState(catalog);
    return {
      ...base,
      clock: { ...base.clock, day: 150, phase: 'morning' as const },
      fields: base.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              cropStand: {
                ...cornStand({ gddAccrued }),
                infectionPressure: 0,
              } as NonNullable<typeof candidate.cropStand>,
            }
          : candidate,
      ),
    } as FarmState;
  }

  test('a late-season warm stand emits the corn_rootworm forecast alert', () => {
    const alerts = pestForecastAlerts(forecastState(600), 'seed-probe');
    const rootwormAlert = alerts.find(
      (alert) =>
        alert.id.includes('pest:forecast:') &&
        alert.id.includes('corn_rootworm'),
    );
    expect(rootwormAlert).toBeDefined();
    expect(rootwormAlert?.enablingTool).toBe('scout_field');
  });

  test('an early-season stand does not emit a corn_rootworm forecast alert', () => {
    const alerts = pestForecastAlerts(forecastState(20), 'seed-probe');
    expect(
      alerts.some(
        (alert) =>
          alert.id.includes('corn_rootworm') && alert.id.includes('forecast'),
      ),
    ).toBe(false);
  });
});

describe('F-06 stage window is published', () => {
  const weather = fieldWeather(
    weatherForRunDay({
      seed: SEED,
      climate: undefined,
      yearIndex: 0,
      day: 100,
    }),
    SEED,
    FIELD,
    100,
  );

  test('the epidemiology payload exposes the stage window state', () => {
    const vegetative = pestEpidemiologyAdvice({
      profile: rootworm,
      fieldId: FIELD,
      cropId: 'corn',
      stand: { stage: 'vegetative', gddAccrued: 275 },
      weather,
    });
    expect(vegetative.susceptibleStages).toEqual(['emergence', 'vegetative']);
    expect(vegetative.stageSusceptible).toBe(true);
    expect(vegetative.stageWindowOpen).toBe(true);
    const flowering = pestEpidemiologyAdvice({
      profile: rootworm,
      fieldId: FIELD,
      cropId: 'corn',
      stand: { stage: 'flowering', gddAccrued: 275 },
      weather,
    });
    expect(flowering.stageSusceptible).toBe(false);
    expect(flowering.stageWindowOpen).toBe(false);
  });

  test('the observation pestPressure block carries the stage window', () => {
    const base = buildStartingState(catalog);
    const field = base.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const state = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              cropStand: cornStand() as NonNullable<typeof candidate.cropStand>,
              scoutingHistory: [
                {
                  id: 'SCOUT-CRW',
                  yearIndex: base.clock.yearIndex,
                  day: base.clock.day,
                  pressure: 0.6,
                  uncertainty: 0.1,
                  source: 'walk' as const,
                },
              ],
            }
          : candidate,
      ),
    } as FarmState;
    const updatedField = state.fields.find(
      (candidate) => candidate.id === FIELD,
    );
    if (updatedField === undefined) throw new Error('missing field');
    const projection = fieldDecisionProjection(
      updatedField,
      state,
      SEED,
      catalog,
    );
    const pestPressure = (
      projection as { pestPressure?: Record<string, unknown> }
    ).pestPressure;
    expect(pestPressure?.['susceptibleStages']).toEqual([
      'emergence',
      'vegetative',
    ]);
    expect(pestPressure?.['stageSusceptible']).toBe(true);
    expect(pestPressure?.['stageWindowOpen']).toBe(true);
  });
});
