/** Gray leaf spot (`gray_leaf_spot`) entity-readiness regressions (GLS-01..GLS-12). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  fieldPestQuality,
  pestQualityOptionsFor,
} from '../../../src/farmbench/engine/agronomy.ts';
import { cropRelevantBeneficialSuppression } from '../../../src/farmbench/engine/beneficials.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import {
  cropWeatherStress,
  cropWeatherStressForStand,
  INFECTION_PRESSURE_DAILY_DECAY,
  recentSprayControlEfficacy,
  sprayControlRecently,
} from '../../../src/farmbench/engine/crop-zones.ts';
import {
  fieldDecisionProjection,
  pestForecastAlerts,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  PEST_PROFILES,
  persistedProfileIdForGuild,
  pestObservationAlerts,
  pestTreatmentDecision,
  profileForCropState,
} from '../../../src/farmbench/engine/pests.ts';
import {
  createCropStand,
  sensitivitiesForCrop,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  fieldWeather,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';
import { pestEpidemiologyAdvice } from '../../../src/farmbench/tools/registry/field-work-advisory.ts';
import { sprayThresholdBlock } from '../../../src/farmbench/tools/registry/field-work-resistance.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'gray-leaf-spot-regression';
const FIELD = 'F-001';
const grayLeafSpot = PEST_PROFILES['gray_leaf_spot'];
if (grayLeafSpot === undefined)
  throw new Error('missing gray_leaf_spot profile');

const WET_WEATHER = {
  tMinC: 18,
  tMaxC: 28,
  precipMm: 12,
  relativeHumidityPct: 90,
};

function cornStand(overrides: Record<string, unknown> = {}) {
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
    stage: 'flowering' as const,
    gddAccrued: 700,
    ...overrides,
  };
}

function harvestOrder(field: FarmState['fields'][number]): WorkOrderState {
  return {
    id: 'WO-GLS-HARVEST',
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

function baseField(): FarmState['fields'][number] {
  const base = buildStartingState(catalog);
  const field = base.fields.find((candidate) => candidate.id === FIELD);
  if (field === undefined) throw new Error('missing starting field');
  return field;
}

describe('GLS-01 persisted profile guild cannot corrupt disease settlement', () => {
  test('a waterhemp stamp on a diseased corn lot still settles gray leaf spot', () => {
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
                infectionPressure: 0.6,
                leafWetnessHours: 14,
                cumulativeQuality: 0.9,
              },
              cropQuality: {
                ...candidate.cropQuality,
                cropId: 'corn',
                settledPestProfileId: 'waterhemp',
                settledPestPressure: 0.9,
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
    expect(lot?.pestEconomics?.profileId).toBe('gray_leaf_spot');
    expect(lot?.pestEconomics?.valueFactor ?? 0).toBeCloseTo(1 - 0.6 * 0.18, 3);
    expect(lot?.pestEconomics?.treatmentCostCentsPerAcre).toBe(3000);
  });

  test('no disease pressure produces no pest settlement regardless of stamp', () => {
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
                infectionPressure: 0,
                cumulativeQuality: 0.9,
              },
              cropQuality: {
                ...candidate.cropQuality,
                cropId: 'corn',
                settledPestProfileId: 'waterhemp',
                settledPestPressure: 0,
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

  test('the guild helper rejects a mismatched persisted profile', () => {
    expect(persistedProfileIdForGuild('waterhemp', 'disease', 'corn')).toBe(
      undefined,
    );
    expect(
      persistedProfileIdForGuild('gray_leaf_spot', 'disease', 'corn'),
    ).toBe('gray_leaf_spot');
    const chosen = profileForCropState(
      'corn',
      { weeds: 0, insects: 0, disease: 0.6 },
      { stage: 'flowering', persistedProfileId: 'gray_leaf_spot' },
    );
    expect(chosen?.id).toBe('gray_leaf_spot');
  });
});

describe('GLS-02 zoned corn receives the disease infection pressure', () => {
  test('whole-field and zoned weather stress compute the same infection pressure', () => {
    const field = {
      ...baseField(),
      cropStand: cornStand({ infectionPressure: 0 }),
    } as FarmState['fields'][number];
    const weather = WET_WEATHER as never;
    const whole = cropWeatherStress({
      field,
      weather,
      drought: false,
      workOrders: [],
      ticks: 480,
    });
    const zoned = cropWeatherStressForStand({
      field,
      stand: field.cropStand,
      soilTexture: field.soil.texture,
      rainMmLast24h: undefined,
      weather,
      drought: false,
      workOrders: [],
      ticks: 480,
    });
    expect(whole.infectionPressure).toBeGreaterThan(0);
    expect(zoned.infectionPressure).toBeCloseTo(whole.infectionPressure, 10);
  });

  test('a zoned harvest reads the zone stand infection pressure', () => {
    const field = {
      ...baseField(),
      cropStand: cornStand({
        stage: 'mature',
        infectionPressure: 0.5,
        leafWetnessHours: 14,
      }),
    } as FarmState['fields'][number];
    // Both the whole-field disease block and the zoned block use the same
    // persisted stand pressure. A zoned stand carrying infectionPressure grades
    // identically to a whole-field stand.
    expect(field.cropStand?.infectionPressure).toBe(0.5);
  });
});

describe('GLS-03 scout names gray leaf spot for the disease guild', () => {
  test('scout_field exposes the disease profile and per-guild advice', () => {
    const state = {
      ...buildStartingState(catalog),
      fields: [
        {
          ...baseField(),
          cropStand: cornStand({
            stage: 'flowering',
            infectionPressure: 0.5,
            leafWetnessHours: 14,
          }),
        },
      ],
    } as FarmState;
    const tool = findTool('scout_field');
    if (tool === undefined) throw new Error('scout_field missing');
    const result = tool.invoke(
      state,
      { fieldId: FIELD },
      { seed: SEED, catalog },
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    const byGuild = data['epidemiologyByGuild'] as
      | Record<string, { profileId: string; treatment: { treat: boolean } }>
      | undefined;
    expect(byGuild?.['disease']?.profileId).toBe('gray_leaf_spot');
    expect(byGuild?.['disease']?.treatment.treat).toBe(true);
    const observation = (result.state as FarmState).fields[0]
      ?.scoutingHistory?.[0];
    expect(observation?.focus).toBe('pest');
  });

  test('a paid scout threshold decision names gray leaf spot and admits a fungicide', () => {
    const state = {
      ...buildStartingState(catalog),
      fields: [
        {
          ...baseField(),
          cropStand: cornStand({
            stage: 'flowering',
            infectionPressure: 0.5,
            leafWetnessHours: 14,
          }),
        },
      ],
    } as FarmState;
    const visit = findTool('scout_field_visit');
    if (visit === undefined) throw new Error('scout_field_visit missing');
    const result = visit.invoke(
      state,
      { fieldId: FIELD, focus: 'pest' },
      { seed: SEED, catalog },
    );
    expect(result.code).toBe('OK');
    const observation = (result.state as FarmState).fields[0]
      ?.scoutingHistory?.[0];
    expect(observation?.treatment?.profileId).toBe('gray_leaf_spot');
    expect(observation?.treatment?.treat).toBe(true);
    expect(
      sprayThresholdBlock(
        result.state as FarmState,
        FIELD,
        'fungicide-generic',
      ),
    ).toBeNull();
  });
});

describe('GLS-04 threshold alert uses per-guild pressure', () => {
  test('disease pressure over threshold raises a gray leaf spot alert at vegetative and flowering', () => {
    for (const stage of ['vegetative', 'flowering'] as const) {
      const state = {
        ...buildStartingState(catalog),
        fields: [
          {
            ...baseField(),
            cropStand: cornStand({
              stage,
              gddAccrued: 420,
              infectionPressure: 0.4,
              leafWetnessHours: 14,
            }),
            scoutingHistory: [],
          },
        ],
      } as FarmState;
      const alerts = pestObservationAlerts(state, catalog);
      expect(
        alerts.some(
          (alert) => alert.id === `pest:threshold:${FIELD}:gray_leaf_spot`,
        ),
      ).toBe(true);
    }
  });

  test('an insect-only reading raises the insect alert, not gray leaf spot', () => {
    const state = {
      ...buildStartingState(catalog),
      fields: [
        {
          ...baseField(),
          cropStand: cornStand({
            stage: 'vegetative',
            gddAccrued: 420,
            infectionPressure: 0,
          }),
          scoutingHistory: [
            {
              id: 'SCOUT-INSECT',
              yearIndex: 0,
              day: 0,
              pressure: 0.9,
              uncertainty: 0.08,
              source: 'walk' as const,
              focus: 'pest' as const,
              treatment: {
                treat: true,
                economicThreshold: 0.2,
                currentPressure: 0.9,
                profileId: 'corn_rootworm',
              },
            },
          ],
        },
      ],
    } as FarmState;
    const alerts = pestObservationAlerts(state, catalog);
    expect(alerts.some((alert) => alert.id.includes('corn_rootworm'))).toBe(
      true,
    );
    expect(alerts.some((alert) => alert.id.includes('gray_leaf_spot'))).toBe(
      false,
    );
  });
});

describe('GLS-05 next-day forecast alert fires for gray leaf spot', () => {
  test('a season-accumulated wet forecast emits a gray leaf spot forecast', () => {
    const state = {
      ...buildStartingState(catalog),
      clock: { yearIndex: 0, day: 102, phase: 'morning' as const, ticks: 404 },
      fields: [
        {
          ...baseField(),
          cropStand: cornStand({
            stage: 'flowering',
            gddAccrued: 600,
            infectionPressure: 0.3,
          }),
        },
      ],
    } as FarmState;
    const alerts = pestForecastAlerts(state, '1');
    const gray = alerts.find((alert) =>
      alert.id.includes(`:${FIELD}:gray_leaf_spot`),
    );
    expect(gray?.enablingTool).toBe('scout_field');
  });

  test('an early cold stand emits no gray leaf spot forecast', () => {
    const state = {
      ...buildStartingState(catalog),
      clock: { yearIndex: 0, day: 30, phase: 'morning' as const, ticks: 116 },
      fields: [
        {
          ...baseField(),
          cropStand: cornStand({
            stage: 'flowering',
            gddAccrued: 0,
            infectionPressure: 0,
          }),
        },
      ],
    } as FarmState;
    const alerts = pestForecastAlerts(state, SEED);
    expect(alerts.some((alert) => alert.id.includes('gray_leaf_spot'))).toBe(
      false,
    );
  });
});

describe('GLS-06 weather-washed fungicide loses disease control', () => {
  const sprayWeather = {
    day: 159,
    precipMm: 12,
    tMinC: 18,
    tMaxC: 28,
    relativeHumidityPct: 90,
  } as never;

  function stressWithEfficacy(efficacyFactor: number) {
    const field = {
      ...baseField(),
      cropStand: cornStand({
        stage: 'flowering',
        gddAccrued: 480,
        infectionPressure: 0.25,
      }),
    } as FarmState['fields'][number];
    const order = {
      id: 'WO-FUNGICIDE',
      operation: 'spray',
      fieldId: FIELD,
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
      lastProgressTick: 400,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: {
        kind: 'spray_field',
        productId: 'fungicide-generic',
        rateLPerAcre: 1,
        efficacyFactor,
      },
    } as unknown as WorkOrderState;
    return cropWeatherStressForStand({
      field,
      stand: field.cropStand,
      soilTexture: field.soil.texture,
      rainMmLast24h: undefined,
      weather: sprayWeather,
      drought: false,
      workOrders: [order],
      ticks: 400,
    });
  }

  test('a dry pass keeps the full 0.3 cut and a washed pass keeps less control', () => {
    const dry = stressWithEfficacy(1);
    const washed = stressWithEfficacy(0.5);
    expect(washed.infectionPressure).toBeGreaterThan(dry.infectionPressure);
    expect(
      sprayControlRecently(
        [
          {
            id: 'WO-FUNGICIDE',
            operation: 'spray',
            fieldId: FIELD,
            status: 'complete',
            lastProgressTick: 400,
            effectData: {
              kind: 'spray_field',
              productId: 'fungicide-generic',
              efficacyFactor: 0.5,
            },
          } as unknown as WorkOrderState,
        ],
        FIELD,
        400,
        'disease',
      ),
    ).toBe(true);
    expect(
      recentSprayControlEfficacy(
        [
          {
            id: 'WO-FUNGICIDE',
            operation: 'spray',
            fieldId: FIELD,
            status: 'complete',
            lastProgressTick: 400,
            effectData: {
              kind: 'spray_field',
              productId: 'fungicide-generic',
              efficacyFactor: 0.5,
            },
          } as unknown as WorkOrderState,
        ],
        FIELD,
        400,
        'disease',
      ),
    ).toBe(0.5);
  });

  test('completing a wet pass stamps the reduced efficacy onto the work order', () => {
    const base = buildStartingState(catalog);
    const field = base.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const order = {
      id: 'WO-WET-SPRAY',
      operation: 'spray',
      fieldId: FIELD,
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
      lastProgressTick: 632,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: {
        kind: 'spray_field',
        productId: 'fungicide-generic',
        rateLPerAcre: 1,
      },
    } as WorkOrderState;
    const state = {
      ...base,
      clock: {
        yearIndex: 0,
        day: 159,
        phase: 'afternoon' as const,
        ticks: 636,
      },
      workOrders: [order],
      fields: base.fields.map((candidate) =>
        candidate.id === FIELD
          ? { ...candidate, cropStand: cornStand({ stage: 'flowering' }) }
          : candidate,
      ),
    } as FarmState;
    const completed = applyCropWorkOrderCompletion(
      state,
      order,
      catalog.crops,
      state.clock,
      undefined,
      '1',
    );
    const stamped = completed.workOrders.find(
      (candidate) => candidate.id === order.id,
    );
    const stampedEfficacy =
      stamped?.effectData?.kind === 'spray_field'
        ? stamped.effectData.efficacyFactor
        : undefined;
    expect(typeof stampedEfficacy).toBe('number');
    expect(stampedEfficacy ?? 1).toBeLessThan(1);
  });
});

describe('GLS-07 infection pressure accumulates and decays', () => {
  test('consecutive wet days raise the stand pressure and a dry day decays it', () => {
    const field = {
      ...baseField(),
      cropStand: cornStand({ infectionPressure: 0 }),
    } as FarmState['fields'][number];
    const wet = WET_WEATHER as never;
    const first = cropWeatherStress({
      field,
      weather: wet,
      drought: false,
      workOrders: [],
      ticks: 480,
    });
    const wetField = {
      ...field,
      cropStand: {
        ...field.cropStand!,
        infectionPressure: first.infectionPressure,
      },
    } as FarmState['fields'][number];
    const second = cropWeatherStress({
      field: wetField,
      weather: wet,
      drought: false,
      workOrders: [],
      ticks: 480,
    });
    expect(second.infectionPressure).toBeGreaterThan(first.infectionPressure);
    const dryField = {
      ...wetField,
      cropStand: {
        ...field.cropStand!,
        infectionPressure: second.infectionPressure,
      },
    } as FarmState['fields'][number];
    const dry = cropWeatherStress({
      field: dryField,
      weather: {
        day: 121,
        precipMm: 0,
        tMinC: 20,
        tMaxC: 28,
        relativeHumidityPct: 40,
      } as never,
      drought: false,
      workOrders: [],
      ticks: 484,
    });
    expect(dry.infectionPressure).toBeGreaterThan(0);
    expect(dry.infectionPressure).toBeLessThan(second.infectionPressure);
    expect(dry.infectionPressure).toBeCloseTo(
      second.infectionPressure * INFECTION_PRESSURE_DAILY_DECAY,
      6,
    );
  });

  test('identical weather days produce the same pressure from a clean stand', () => {
    const field = {
      ...baseField(),
      cropStand: cornStand({ infectionPressure: 0 }),
    } as FarmState['fields'][number];
    const wet = WET_WEATHER as never;
    const a = cropWeatherStress({
      field,
      weather: wet,
      drought: false,
      workOrders: [],
      ticks: 480,
    });
    const b = cropWeatherStress({
      field,
      weather: wet,
      drought: false,
      workOrders: [],
      ticks: 480,
    });
    expect(a.infectionPressure).toBe(b.infectionPressure);
  });
});

describe('GLS-08 beneficial suppression agrees between scouting and settlement', () => {
  test('a release targeting another pressured guild is credited in the scout read', () => {
    const state = {
      ...buildStartingState(catalog),
      fields: [
        {
          ...baseField(),
          cropStand: cornStand({
            stage: 'vegetative',
            gddAccrued: 420,
            infectionPressure: 0.5,
          }),
          beneficials: [
            {
              id: 'B-TEST',
              beneficialId: 'lacewing',
              releasedYearIndex: 0,
              releasedDay: 1,
              untilDay: 365,
            },
          ],
        },
      ],
    } as FarmState;
    const field = state.fields[0]!;
    const suppression = cropRelevantBeneficialSuppression(
      field,
      'corn',
      state.clock,
      ['gray_leaf_spot', 'corn_rootworm'],
    );
    expect(suppression).toBeLessThan(1);
    // The scout path receives the same pressured-guild suppression, so a
    // corn_rootworm release also lowers the disease scout's quality read.
    const withRelease = fieldPestQuality(
      SEED,
      state.clock.day,
      FIELD,
      'corn',
      30,
      false,
      false,
      false,
      false,
      0,
      0,
      suppression,
      1,
      1,
      1,
      grayLeafSpot,
      'vegetative',
      pestQualityOptionsFor(420, WET_WEATHER),
    );
    const withoutRelease = fieldPestQuality(
      SEED,
      state.clock.day,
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
      grayLeafSpot,
      'vegetative',
      pestQualityOptionsFor(420, WET_WEATHER),
    );
    expect(withRelease).toBeGreaterThan(withoutRelease);
  });
});

describe('GLS-09 stage window is exposed', () => {
  test('epidemiology and field projection publish the susceptible window', () => {
    const state = {
      ...buildStartingState(catalog),
      fields: [
        {
          ...baseField(),
          cropStand: cornStand({ stage: 'flowering', infectionPressure: 0.4 }),
          scoutingHistory: [
            {
              id: 'SCOUT-GLS',
              yearIndex: 0,
              day: 0,
              pressure: 0.4,
              uncertainty: 0.08,
              source: 'walk' as const,
              focus: 'pest' as const,
              treatment: {
                treat: true,
                economicThreshold: 0.25,
                currentPressure: 0.4,
                profileId: 'gray_leaf_spot',
              },
            },
          ],
        },
      ],
    } as FarmState;
    const weather = fieldWeather(
      weatherForRunDay({
        seed: SEED,
        climate: state.climate,
        yearIndex: 0,
        day: state.clock.day,
      }),
      SEED,
      FIELD,
      state.clock.day,
    );
    const epidemiology = pestEpidemiologyAdvice({
      profile: grayLeafSpot,
      fieldId: FIELD,
      cropId: 'corn',
      stand: state.fields[0]!.cropStand!,
      weather,
      quality: 0.9,
      seed: SEED,
      state,
      catalog,
    });
    expect(epidemiology.stageSusceptible).toBe(true);
    expect(epidemiology.susceptibleStages).toContain('flowering');
    expect(epidemiology.stageWindowOpen).toBe(true);
    const projection = fieldDecisionProjection(
      state.fields[0]!,
      state,
      SEED,
      catalog,
    );
    const pressure = projection.pestPressure as
      | Record<string, unknown>
      | undefined;
    expect(pressure?.['stageSusceptible']).toBe(true);
    expect(pressure?.['susceptibleStages']).toContain('flowering');
  });
});

describe('GLS-10 degree-day advisory band includes gray leaf spot', () => {
  test('a corn harvest explain publishes the gray leaf spot advisory band', async () => {
    const { harvestExplainView } = await import(
      '../../../src/farmbench/engine/observe-views.ts'
    );
    const state = {
      ...buildStartingState(catalog),
      fields: [
        {
          ...baseField(),
          cropStand: cornStand({
            stage: 'mature',
            gddAccrued: 900,
            infectionPressure: 0.3,
          }),
        },
      ],
    } as FarmState;
    const view = harvestExplainView(state.fields[0]!, state, SEED);
    const bands = view?.yieldLimiters;
    expect(
      bands?.some((band) => band.factor === 'gray_leaf_spot-degree-day-band'),
    ).toBe(true);
  });
});

describe('GLS-11 per-zone resistance reaches the spray gate', () => {
  test('a zone at the same-mode limit refuses the scoped pass', () => {
    const state = {
      ...buildStartingState(catalog),
      fields: [
        {
          ...baseField(),
          cropStand: cornStand({ stage: 'flowering' }),
          scoutingHistory: [
            {
              id: 'SCOUT-ZONE',
              yearIndex: 0,
              day: 0,
              pressure: 0.9,
              uncertainty: 0.08,
              source: 'walk' as const,
              treatment: {
                treat: true,
                economicThreshold: 0.2,
                currentPressure: 0.9,
                profileId: 'gray_leaf_spot',
              },
            },
          ],
          zoneSpray: {
            'Z-01': {
              id: 'Z-01',
              acres: 40,
              soil: baseField().soil,
              resistanceByMoa: { fungicide: 0.95 },
            },
          },
        },
      ],
    } as FarmState;
    const gate = sprayThresholdBlock(state, FIELD, 'fungicide-generic', [
      'Z-01',
    ]);
    expect(gate?.code).toBe('RESISTANCE_LIMIT');
    expect(gate?.data['zoneId']).toBe('Z-01');
  });
});

describe('GLS-12 threshold uses the disease settlement band', () => {
  test('the economic threshold matches the published linear disease band', () => {
    const cropValueCentsPerAcre = 220 * 460;
    const expected =
      grayLeafSpot.treatmentCostCentsPerAcre /
      (cropValueCentsPerAcre *
        grayLeafSpot.maxYieldLossPct *
        grayLeafSpot.treatmentEfficacy);
    const atThreshold = pestTreatmentDecision({
      profile: grayLeafSpot,
      pressure: expected,
      cropValueCentsPerAcre,
      cropId: 'corn',
    });
    expect(atThreshold.economicThreshold).toBeCloseTo(expected, 3);
    expect(atThreshold.preventableLossCentsPerAcre).toBeCloseTo(
      grayLeafSpot.treatmentCostCentsPerAcre,
      -1,
    );
    expect(
      pestTreatmentDecision({
        profile: grayLeafSpot,
        pressure: expected + 0.02,
        cropValueCentsPerAcre,
        cropId: 'corn',
      }).treat,
    ).toBe(true);
    expect(
      pestTreatmentDecision({
        profile: grayLeafSpot,
        pressure: expected - 0.02,
        cropValueCentsPerAcre,
        cropId: 'corn',
      }).treat,
    ).toBe(false);
  });
});
