/** White mould (`white_mould`) entity-readiness regressions (F-01..F-12). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { duplicateSprayForField } from '../../../src/farmbench/engine/application-constraints.ts';
import {
  BENEFICIAL_PROFILES,
  beneficialSuppression,
} from '../../../src/farmbench/engine/beneficials.ts';
import {
  cropWeatherStressForStand,
  INFECTION_PRESSURE_DAILY_DECAY,
} from '../../../src/farmbench/engine/crop-zones.ts';
import { harvestExplainView } from '../../../src/farmbench/engine/observe-views.ts';
import {
  CROP_SPRAY_WINDOWS,
  cropSprayWindowAlert,
  PEST_PROFILES,
  pestObservationAlerts,
  pestSettlementEconomics,
} from '../../../src/farmbench/engine/pests.ts';
import {
  createCropStand,
  sensitivitiesForCrop,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { diseaseSeverityYieldFactor } from '../../../src/farmbench/engine/yield.ts';
import { pestEpidemiologyAdvice } from '../../../src/farmbench/tools/registry/field-work-advisory.ts';
import { sprayThresholdBlock } from '../../../src/farmbench/tools/registry/field-work-resistance.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'scenario-crops-only';
const FIELD = 'F-001';
const whiteMould = PEST_PROFILES['white_mould'];
if (whiteMould === undefined) throw new Error('missing white_mould profile');

function soybeanStand(
  stage: string,
  gddAccrued = 500,
  extra: Record<string, unknown> = {},
) {
  return {
    ...createCropStand({
      cropId: 'soybean',
      baseTempC: 10,
      gddTarget: 1200,
      plantingDay: 140,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 70,
      yieldUnit: 'bu',
      sensitivities: sensitivitiesForCrop('soybean'),
      valuation: {
        kind: 'annual' as const,
        referencePriceCentsPerUnit: 1150,
        harvestCostCentsPerUnit: 100,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage,
    gddAccrued,
    predictedFloweringDay: 180,
    ...extra,
  };
}

function baseState(): FarmState {
  const base = buildStartingState(catalog) as FarmState;
  return {
    ...base,
    fields: base.fields.map((field) =>
      field.id === FIELD
        ? { ...field, cropStand: undefined, scoutingHistory: [] }
        : field,
    ),
  } as FarmState;
}

function firstField(state: FarmState): FarmState['fields'][number] {
  const field = state.fields.find((candidate) => candidate.id === FIELD);
  if (field === undefined) throw new Error('missing field');
  return field;
}

function withField(
  state: FarmState,
  patch: Partial<FarmState['fields'][number]>,
): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === FIELD ? { ...field, ...patch } : field,
    ),
  } as FarmState;
}

function fungicideOrder(overrides: Partial<WorkOrderState> = {}) {
  return {
    id: 'WO-FUNGICIDE-WM',
    operation: 'spray',
    fieldId: FIELD,
    acres: 10,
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
    lastProgressTick: 700,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'spray_field',
      productId: 'fungicide-generic',
      rateLPerAcre: 1,
      efficacyFactor: 1,
    },
    ...overrides,
  } as unknown as WorkOrderState;
}

const DRY_WEATHER = {
  day: 180,
  tMinC: 10,
  tMaxC: 20,
  precipMm: 0,
  relativeHumidityPct: 40,
} as never;

describe('F-01 paid pest scout names white mould and admits a fungicide', () => {
  test('a flowering soybean field with disease pressure unlocks the fungicide', () => {
    const state = withField(baseState(), {
      cropStand: soybeanStand('flowering', 500, {
        infectionPressure: 0.45,
        leafWetnessHours: 16,
      }) as FarmState['fields'][number]['cropStand'],
    });
    const visit = findTool('scout_field_visit');
    if (visit === undefined) throw new Error('scout_field_visit missing');
    const result = visit.invoke(
      state,
      { fieldId: FIELD, focus: 'pest' },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('OK');
    const observation = (result.state as FarmState).fields.find(
      (field) => field.id === FIELD,
    )?.scoutingHistory?.[0];
    expect(observation?.treatment?.profileId).toBe('white_mould');
    expect(
      sprayThresholdBlock(
        result.state as FarmState,
        FIELD,
        'fungicide-generic',
      ),
    ).toBeNull();
  });

  test('the free walk stores per-guild pressure and stays recon-only', () => {
    const state = withField(baseState(), {
      cropStand: soybeanStand('flowering', 500, {
        infectionPressure: 0.1,
      }) as FarmState['fields'][number]['cropStand'],
    });
    const walk = findTool('scout_field');
    if (walk === undefined) throw new Error('scout_field missing');
    const result = walk.invoke(
      state,
      { fieldId: FIELD },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('OK');
    const observation = (result.state as FarmState).fields.find(
      (field) => field.id === FIELD,
    )?.scoutingHistory?.[0];
    expect(observation?.guildPressure).toBeDefined();
    expect(observation?.guildPressure?.disease ?? 0).toBeGreaterThan(0);
    expect(observation?.treatment).toBeNull();
    const block = sprayThresholdBlock(
      result.state as FarmState,
      FIELD,
      'fungicide-generic',
    );
    expect(block?.code).toBe('ENABLING_TOOL_REQUIRED');
    expect(block?.data['code']).toBe('SCOUT_REQUIRED');
  });

  test('a fungal spray on an unscouted field still requires a scout', () => {
    const state = withField(baseState(), {
      cropStand: soybeanStand(
        'flowering',
      ) as FarmState['fields'][number]['cropStand'],
    });
    expect(sprayThresholdBlock(state, FIELD, 'fungicide-generic')?.code).toBe(
      'ENABLING_TOOL_REQUIRED',
    );
  });
});

describe('F-02 alerts use the recorded guild instead of insertion order', () => {
  test('a white_mould scout emits the white_mould threshold alert', () => {
    const state = withField(baseState(), {
      cropStand: soybeanStand(
        'flowering',
      ) as FarmState['fields'][number]['cropStand'],
      scoutingHistory: [
        {
          id: 'SCOUT-WM',
          yearIndex: 0,
          day: 180,
          focus: 'pest' as const,
          pressure: 0.65,
          uncertainty: 0.1,
          source: 'walk' as const,
          treatment: {
            treat: true,
            economicThreshold: 0.287,
            currentPressure: 0.65,
            profileId: 'white_mould',
          },
        },
      ],
    });
    const ids = pestObservationAlerts(state, catalog).map((alert) => alert.id);
    expect(ids).toContain(`pest:threshold:${FIELD}:white_mould`);
    expect(ids.some((id) => id.includes('soybean_aphid'))).toBe(false);
  });

  test('an aphid-focused read keeps alerting soybean_aphid', () => {
    const state = withField(baseState(), {
      cropStand: soybeanStand(
        'flowering',
      ) as FarmState['fields'][number]['cropStand'],
      scoutingHistory: [
        {
          id: 'SCOUT-APHID',
          yearIndex: 0,
          day: 180,
          focus: 'pest' as const,
          pressure: 0.65,
          uncertainty: 0.1,
          source: 'walk' as const,
          treatment: {
            treat: true,
            economicThreshold: 0.155,
            currentPressure: 0.65,
            profileId: 'soybean_aphid',
          },
        },
      ],
    });
    const ids = pestObservationAlerts(state, catalog).map((alert) => alert.id);
    expect(ids).toContain(`pest:threshold:${FIELD}:soybean_aphid`);
  });

  test('an empty history emits no pest alert', () => {
    const state = withField(baseState(), {
      cropStand: soybeanStand(
        'flowering',
      ) as FarmState['fields'][number]['cropStand'],
      infectionPressure: 0,
    });
    expect(pestObservationAlerts(state, catalog)).toHaveLength(0);
  });
});

describe('F-03 soybean white-mould spray window is published', () => {
  test('the window table includes soybean/white_mould', () => {
    expect(CROP_SPRAY_WINDOWS['soybean']?.profileId).toBe('white_mould');
    expect(CROP_SPRAY_WINDOWS['soybean']?.enablingTool).toBe('spray_field');
  });

  test('a flowering soybean field inside the window emits a deadline', () => {
    const window = cropSprayWindowAlert({
      cropId: 'soybean',
      fieldId: FIELD,
      floweringDay: 180,
      currentDay: 185,
      pressure: 0.25,
    });
    expect(window?.id).toBe(`crop:spray_window:soybean:${FIELD}`);
    expect(window?.enablingTool).toBe('spray_field');
    expect(window?.deadlineDay).toBe(192);
  });

  test('before flowering and after the deadline emit nothing', () => {
    expect(
      cropSprayWindowAlert({
        cropId: 'soybean',
        fieldId: FIELD,
        floweringDay: 180,
        currentDay: 100,
        pressure: 0.5,
      }),
    ).toBeNull();
    expect(
      cropSprayWindowAlert({
        cropId: 'soybean',
        fieldId: FIELD,
        floweringDay: 180,
        currentDay: 220,
        pressure: 0.5,
      }),
    ).toBeNull();
  });
});

describe('F-04 treated loss uses the published 0.55 efficacy', () => {
  function stress(withSpray: boolean) {
    const field = {
      ...firstField(baseState()),
      cropStand: soybeanStand('flowering', 500, {
        infectionPressure: 0.4,
        leafWetnessHours: 16,
      }),
    } as FarmState['fields'][number];
    return cropWeatherStressForStand({
      field,
      stand: field.cropStand,
      soilTexture: field.soil.texture,
      rainMmLast24h: 0,
      weather: DRY_WEATHER,
      drought: false,
      workOrders: withSpray ? [fungicideOrder()] : [],
      ticks: 700,
    });
  }

  test('a treated stand keeps 1 - 0.55 of the untreated pressure', () => {
    const untreated = stress(false);
    const treated = stress(true);
    expect(untreated.recentFungicide).toBe(false);
    expect(treated.recentFungicide).toBe(true);
    expect(treated.infectionPressure / untreated.infectionPressure).toBeCloseTo(
      1 - whiteMould.treatmentEfficacy,
      6,
    );
  });

  test('a resistant field keeps less of the treatment reduction', () => {
    const clean = stress(true);
    const resistantField = {
      ...firstField(baseState()),
      cropStand: soybeanStand('flowering', 500, {
        infectionPressure: 0.4,
        leafWetnessHours: 16,
      }),
    } as FarmState['fields'][number];
    const resistant = cropWeatherStressForStand({
      field: resistantField,
      stand: resistantField.cropStand,
      soilTexture: resistantField.soil.texture,
      rainMmLast24h: 0,
      weather: DRY_WEATHER,
      drought: false,
      workOrders: [
        fungicideOrder(),
        fungicideOrder({
          id: 'WO-FUNGICIDE-2',
          completedTick: 701,
          lastProgressTick: 701,
        }),
        fungicideOrder({
          id: 'WO-FUNGICIDE-3',
          lastProgressTick: 702,
        }),
      ],
      ticks: 702,
    });
    expect(resistant.infectionPressure).toBeGreaterThan(
      clean.infectionPressure,
    );
  });

  test('settlement price matches diseaseSeverityYieldFactor on the treated remainder', () => {
    const treated = 0.6 * (1 - whiteMould.treatmentEfficacy);
    expect(
      pestSettlementEconomics({
        profile: whiteMould,
        pressure: treated,
        cropValueCentsPerAcre: 1,
      }).valueFactor,
    ).toBeCloseTo(
      diseaseSeverityYieldFactor(treated, whiteMould.maxYieldLossPct),
      6,
    );
  });
});

describe('F-05 persisted infection pressure decays on a dry day', () => {
  test('two dry flowering days strictly lower the wet-day value', () => {
    const field = {
      ...firstField(baseState()),
      cropStand: soybeanStand('flowering', 500, {
        infectionPressure: 0.5,
        leafWetnessHours: 16,
      }),
    } as FarmState['fields'][number];
    const stress = cropWeatherStressForStand({
      field,
      stand: field.cropStand,
      soilTexture: field.soil.texture,
      rainMmLast24h: 0,
      weather: DRY_WEATHER,
      drought: false,
      workOrders: [],
      ticks: 700,
    });
    expect(stress.infectionPressure).toBeLessThan(0.5);
    expect(stress.infectionPressure).toBeCloseTo(
      INFECTION_PRESSURE_DAILY_DECAY * 0.5,
      6,
    );
  });
});

describe('F-06 persisted infection pressure drives a threshold alert', () => {
  test('flowering stand over the economic threshold alerts with spray_field', () => {
    const state = withField(baseState(), {
      cropStand: soybeanStand('flowering', 500, {
        infectionPressure: 0.35,
      }) as FarmState['fields'][number]['cropStand'],
      scoutingHistory: [],
    });
    const alerts = pestObservationAlerts(state, catalog);
    const whiteMouldAlert = alerts.find(
      (alert) => alert.id === `pest:threshold:${FIELD}:white_mould`,
    );
    expect(whiteMouldAlert).toBeDefined();
    expect(whiteMouldAlert?.enablingTool).toBe('spray_field');
  });

  test('low pressure and a non-susceptible stage emit no white-mould alert', () => {
    const low = withField(baseState(), {
      cropStand: soybeanStand('flowering', 500, {
        infectionPressure: 0.1,
      }) as FarmState['fields'][number]['cropStand'],
      scoutingHistory: [],
    });
    expect(
      pestObservationAlerts(low, catalog).some((alert) =>
        alert.id.includes('white_mould'),
      ),
    ).toBe(false);
    const vegetative = withField(baseState(), {
      cropStand: soybeanStand('vegetative', 200, {
        infectionPressure: 0.6,
      }) as FarmState['fields'][number]['cropStand'],
      scoutingHistory: [],
    });
    expect(
      pestObservationAlerts(vegetative, catalog).some((alert) =>
        alert.id.includes('white_mould'),
      ),
    ).toBe(false);
  });
});

describe('F-07 disease risk and epidemiology publish the threshold and stage window', () => {
  test('get_disease_risk returns economic threshold, stages and spray tool', () => {
    const state = withField(baseState(), {
      cropStand: soybeanStand('flowering', 500, {
        infectionPressure: 0.35,
        leafWetnessHours: 16,
      }) as FarmState['fields'][number]['cropStand'],
    });
    const tool = findTool('get_disease_risk');
    if (tool === undefined) throw new Error('get_disease_risk missing');
    const result = tool.invoke(
      state,
      { fieldId: FIELD },
      { catalog, seed: SEED },
    );
    const row = (result.data as { fields: Record<string, unknown>[] })
      .fields[0];
    expect(row?.['economicThreshold']).toBeCloseTo(0.287, 3);
    expect(row?.['susceptibleStages']).toEqual(['flowering', 'grain_fill']);
    expect(row?.['stageSusceptible']).toBe(true);
    expect(row?.['enablingTool']).toBe('spray_field');
  });

  test('a vegetative read reports stageSusceptible false with no spray tool', () => {
    const state = withField(baseState(), {
      cropStand: soybeanStand('vegetative', 200, {
        infectionPressure: 0.35,
        leafWetnessHours: 16,
      }) as FarmState['fields'][number]['cropStand'],
    });
    const tool = findTool('get_disease_risk');
    if (tool === undefined) throw new Error('get_disease_risk missing');
    const result = tool.invoke(
      state,
      { fieldId: FIELD },
      { catalog, seed: SEED },
    );
    const row = (result.data as { fields: Record<string, unknown>[] })
      .fields[0];
    expect(row?.['stageSusceptible']).toBe(false);
    expect(row?.['enablingTool']).not.toBe('spray_field');
  });

  test('epidemiology echoes the stage window and threshold', () => {
    const advice = pestEpidemiologyAdvice({
      profile: whiteMould,
      fieldId: FIELD,
      cropId: 'soybean',
      stand: {
        ...soybeanStand('flowering', 500, { infectionPressure: 0.35 }),
        stage: 'flowering',
      },
      weather: { tMinC: 18, tMaxC: 28, precipMm: 0 },
      quality: 0.9,
      seed: SEED,
      catalog,
    });
    expect(advice.susceptibleStages).toEqual(['flowering', 'grain_fill']);
    expect(advice.stageSusceptible).toBe(true);
    expect(advice.economicThreshold).toBeCloseTo(0.287, 3);
    expect(advice.enablingTool).toBe('spray_field');
  });
});

describe('F-08 beneficial release does not target white mould', () => {
  const activeRelease = {
    id: 'REL-1',
    beneficialId: 'lady_beetle',
    targetPestIds: ['soybean_aphid'],
    releasedYearIndex: 0,
    releasedDay: 180,
    untilDay: 210,
  };
  const field = {
    ...firstField(baseState()),
    cropStand: soybeanStand('flowering'),
    beneficials: [activeRelease],
  } as FarmState['fields'][number];

  test('an active insect release suppresses its insect target', () => {
    expect(
      beneficialSuppression(field, 'soybean_aphid', {
        yearIndex: 0,
        day: 185,
        phase: 'M',
        ticks: 0,
      }),
    ).toBeLessThan(1);
    expect(
      BENEFICIAL_PROFILES['lady_beetle'].targetPestIds.includes('white_mould'),
    ).toBe(false);
  });

  test('white_mould has no beneficial profile and keeps factor 1', () => {
    expect(
      beneficialSuppression(field, 'white_mould', {
        yearIndex: 0,
        day: 185,
        phase: 'M',
        ticks: 0,
      }),
    ).toBe(1);
  });

  test('no release and an expired release both keep factor 1', () => {
    const bare = {
      ...firstField(baseState()),
      cropStand: soybeanStand('flowering'),
    } as FarmState['fields'][number];
    expect(
      beneficialSuppression(bare, 'white_mould', {
        yearIndex: 0,
        day: 185,
        phase: 'M',
        ticks: 0,
      }),
    ).toBe(1);
    expect(
      beneficialSuppression(field, 'soybean_aphid', {
        yearIndex: 0,
        day: 215,
        phase: 'M',
        ticks: 0,
      }),
    ).toBe(1);
  });
});

describe('F-09 invariants bound infection pressure and leaf wetness', () => {
  test('an out-of-range infection pressure throws', () => {
    const state = withField(baseState(), {
      cropStand: soybeanStand('flowering', 500, {
        infectionPressure: 1.5,
      }) as FarmState['fields'][number]['cropStand'],
    });
    expect(() => assertStateInvariants(state, catalog)).toThrow();
  });

  test('an out-of-range leaf wetness throws', () => {
    const state = withField(baseState(), {
      cropStand: soybeanStand('flowering', 500, {
        leafWetnessHours: 30,
      }) as FarmState['fields'][number]['cropStand'],
    });
    expect(() => assertStateInvariants(state, catalog)).toThrow();
  });

  test('a valid stand passes the sweep', () => {
    const state = withField(baseState(), {
      cropStand: soybeanStand('flowering', 500, {
        infectionPressure: 0.4,
        leafWetnessHours: 16,
      }) as FarmState['fields'][number]['cropStand'],
    });
    expect(() => assertStateInvariants(state, catalog)).not.toThrow();
  });
});

describe('F-11 duplicate spray sees in-flight bookings', () => {
  const live = {
    fieldId: FIELD,
    status: 'active',
    effectData: { kind: 'spray_field', productId: 'fungicide-generic' },
  };

  test('a second booking of the same live product is refused', () => {
    expect(
      duplicateSprayForField([live], FIELD, 'fungicide-generic', 180),
    ).toBe(true);
  });

  test('a rotated product or an old completed pass is allowed', () => {
    expect(duplicateSprayForField([live], FIELD, 'fungicide-blight', 180)).toBe(
      false,
    );
    const old = {
      ...live,
      status: 'complete',
      lastProgressTick: 400,
    };
    // The 7-day window is keyed on clock ticks (4 per day).
    expect(duplicateSprayForField([old], FIELD, 'fungicide-generic', 180)).toBe(
      false,
    );
  });
});

describe('F-12 white_mould degree-day band is published as advisory', () => {
  test('a flowering soybean stand publishes the white-mould advisory band', () => {
    const state = withField(baseState(), {
      cropStand: soybeanStand(
        'flowering',
        420,
      ) as FarmState['fields'][number]['cropStand'],
    });
    const view = harvestExplainView(firstField(state), state, SEED);
    const advisory = (view?.yieldLimiters ?? []).filter(
      (limiter) => limiter.advisoryOnly === true,
    );
    expect(
      advisory.some(
        (limiter) => limiter.factor === 'white_mould-degree-day-band',
      ),
    ).toBe(true);
  });

  test('a corn stand does not publish a white-mould row', () => {
    const base = buildStartingState(catalog) as FarmState;
    const state = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              cropStand: {
                ...soybeanStand('flowering', 420),
                cropId: 'corn',
              },
            }
          : field,
      ),
    } as unknown as FarmState;
    const view = harvestExplainView(firstField(state), state, SEED);
    const advisory = (view?.yieldLimiters ?? []).filter(
      (limiter) => limiter.advisoryOnly === true,
    );
    expect(
      advisory.some(
        (limiter) => limiter.factor === 'white_mould-degree-day-band',
      ),
    ).toBe(false);
  });
});
