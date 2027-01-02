/** Soybean aphid (`soybean_aphid`) entity-readiness regressions (F-01..F-09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  createAgronomySystem,
  fieldPestQuality,
  weedCompletionCharges,
} from '../../../src/farmbench/engine/agronomy.ts';
import { sprayEfficacyForField } from '../../../src/farmbench/engine/agronomy-spray-efficacy.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { pestForecastAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { harvestExplainView } from '../../../src/farmbench/engine/observe-views.ts';
import {
  PEST_PROFILES,
  pestObservationAlerts,
  pestTreatmentDecision,
} from '../../../src/farmbench/engine/pests.ts';
import {
  createCropStand,
  sensitivitiesForCrop,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import { pestEpidemiologyAdvice } from '../../../src/farmbench/tools/registry/field-work-advisory.ts';

const catalog = await loadCatalogBundle();
const SEED = 'soybean-aphid-regression';
const FIELD = 'F-001';
const aphid = PEST_PROFILES['soybean_aphid'];
if (aphid === undefined) throw new Error('missing soybean_aphid profile');

function soybeanStand(
  overrides: { readonly gddAccrued?: number; readonly stage?: string } = {},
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
    stage: (overrides.stage ?? 'flowering') as 'flowering',
    gddAccrued: overrides.gddAccrued ?? 420,
  };
}

function harvestOrder(field: FarmState['fields'][number]): WorkOrderState {
  return {
    id: 'WO-HARV-SOY-APHID',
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
    effectData: { kind: 'harvest_crop', cropId: 'soybean' },
  } as WorkOrderState;
}

function withField(
  base: FarmState,
  patch: Partial<FarmState['fields'][number]>,
): FarmState {
  return {
    ...base,
    fields: base.fields.map((field) =>
      field.id === FIELD ? { ...field, ...patch } : field,
    ),
  } as FarmState;
}

function scoutEntry(
  state: FarmState,
  overrides: {
    readonly focus?: 'pest' | 'weed';
    readonly pressure?: number;
    readonly profileId?: string;
  } = {},
) {
  return {
    id: 'SCOUT-SOY-APHID',
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    ...(overrides.focus === undefined ? {} : { focus: overrides.focus }),
    pressure: overrides.pressure ?? 0.8,
    uncertainty: 0.05,
    source: 'walk' as const,
    treatment: {
      treat: true,
      economicThreshold: 0.17,
      currentPressure: overrides.pressure ?? 0.8,
      profileId: overrides.profileId ?? 'soybean_aphid',
    },
  };
}

describe('F-01 harvest prices the settled aphid pressure on its own band', () => {
  test('a dry aphid stand books soybean_aphid economics and a value haircut', () => {
    const base = buildStartingState(catalog);
    const field = base.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const state = withField(base, {
      cropStand: {
        ...soybeanStand({ stage: 'mature' }),
        cumulativeQuality: 0.9,
      } as NonNullable<FarmState['fields'][number]['cropStand']>,
      cropQuality: {
        ...field.cropQuality,
        cropId: 'soybean',
        settledPestProfileId: 'soybean_aphid',
        settledPestPressure: 0.5,
      },
      infectionPressure: 0,
    });
    const harvested = applyCropWorkOrderCompletion(
      state,
      harvestOrder(field),
      catalog.crops,
      state.clock,
    );
    const lot = harvested.inventory.at(-1);
    expect(lot?.pestEconomics?.profileId).toBe('soybean_aphid');
    // 0.5 pressure x 0.2 max loss = 10% value haircut on the profile band.
    expect(lot?.pestEconomics?.valueFactor ?? 1).toBeCloseTo(0.9, 3);
    expect(lot?.valueCentsPerUnit ?? 0).toBeLessThan(1150);
  });

  test('a white-mould stamp never books the aphid band without infection', () => {
    const base = buildStartingState(catalog);
    const field = base.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const state = withField(base, {
      cropStand: {
        ...soybeanStand({ stage: 'mature' }),
        cumulativeQuality: 0.9,
      } as NonNullable<FarmState['fields'][number]['cropStand']>,
      cropQuality: {
        ...field.cropQuality,
        cropId: 'soybean',
        settledPestProfileId: 'white_mould',
        settledPestPressure: 0.5,
      },
      infectionPressure: 0,
    });
    const harvested = applyCropWorkOrderCompletion(
      state,
      harvestOrder(field),
      catalog.crops,
      state.clock,
    );
    expect(harvested.inventory.at(-1)?.pestEconomics).toBeUndefined();
  });
});

describe('F-02 per-guild scouting raises the guild profile, not insertion order', () => {
  test('a weed-only soybean read raises waterhemp, not soybean_aphid', () => {
    const base = buildStartingState(catalog);
    const state = withField(base, {
      cropStand: soybeanStand() as NonNullable<
        FarmState['fields'][number]['cropStand']
      >,
      scoutingHistory: [
        scoutEntry(base, { focus: 'weed', profileId: 'waterhemp' }),
      ],
      infectionPressure: 0,
    });
    const alerts = pestObservationAlerts(state, catalog);
    expect(
      alerts.some((candidate) => candidate.id.includes(':waterhemp')),
    ).toBe(true);
    expect(
      alerts.some((candidate) => candidate.id.includes('soybean_aphid')),
    ).toBe(false);
  });

  test('an insect-only soybean read raises soybean_aphid', () => {
    const base = buildStartingState(catalog);
    const state = withField(base, {
      cropStand: soybeanStand() as NonNullable<
        FarmState['fields'][number]['cropStand']
      >,
      scoutingHistory: [scoutEntry(base, { focus: 'pest' })],
      infectionPressure: 0,
    });
    const alerts = pestObservationAlerts(state, catalog);
    expect(
      alerts.some((candidate) => candidate.id.endsWith(':soybean_aphid')),
    ).toBe(true);
  });
});

describe('F-03 weather-washed spray lowers pest suppression efficacy', () => {
  function sprayState(washoffFactor: number): FarmState {
    const base = buildStartingState(catalog);
    return {
      ...base,
      workOrders: [
        ...base.workOrders,
        {
          id: 'WO-SPRAY-APHID',
          fieldId: FIELD,
          operation: 'spray',
          status: 'complete',
          acres: 10,
          progressPct: 100,
          startedTick: 1,
          lastProgressTick: 1,
          machineId: null,
          configuredAttachmentId: null,
          operatorId: 'W-owner',
          effectData: {
            kind: 'spray_field',
            productId: 'insecticide-generic',
            rateLPerAcre: 0.5,
            washoffFactor,
          },
        } as unknown as FarmState['workOrders'][number],
      ],
    } as FarmState;
  }

  test('the persisted wash-off share scales the field spray efficacy', () => {
    const dry = sprayState(0);
    const washed = sprayState(0.35);
    expect(sprayEfficacyForField(dry, FIELD, dry.clock)).toBeCloseTo(1, 3);
    expect(sprayEfficacyForField(washed, FIELD, washed.clock)).toBeCloseTo(
      0.65,
      3,
    );
  });

  test('a washed-off pass leaves a weaker pest-quality reset', () => {
    const full = fieldPestQuality(
      SEED,
      200,
      FIELD,
      'soybean',
      60,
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
      aphid,
      'flowering',
    );
    const washed = fieldPestQuality(
      SEED,
      200,
      FIELD,
      'soybean',
      60,
      true,
      false,
      false,
      false,
      0,
      0,
      1,
      1,
      1,
      0.6,
      aphid,
      'flowering',
    );
    expect(washed).toBeLessThan(full);
  });
});

describe('F-04 the susceptible-stage window is disclosed', () => {
  test('flowering is susceptible; grain_fill is outside the window', () => {
    const inWindow = pestEpidemiologyAdvice({
      profile: aphid,
      fieldId: FIELD,
      cropId: 'soybean',
      stand: { ...soybeanStand({ stage: 'flowering' }), stage: 'flowering' },
      weather: { tMinC: 18, tMaxC: 28, precipMm: 0 },
      quality: 0.9,
      seed: SEED,
      catalog,
    });
    expect(inWindow.stageSusceptible).toBe(true);
    expect(inWindow.susceptibleStages).toContain('flowering');

    const closed = pestEpidemiologyAdvice({
      profile: aphid,
      fieldId: FIELD,
      cropId: 'soybean',
      stand: { ...soybeanStand({ stage: 'grain_fill' }), stage: 'grain_fill' },
      weather: { tMinC: 18, tMaxC: 28, precipMm: 0 },
      quality: 0.9,
      seed: SEED,
    });
    expect(closed.stageSusceptible).toBe(false);
    expect(closed.susceptibleStages).toContain('vegetative');
  });
});

describe('F-05 the completion charge sums to the published treatment cost once', () => {
  const ACRES = 10;

  function sprayOrder(sprayUnitValueCentsPerL?: number): WorkOrderState {
    const base = buildStartingState(catalog);
    return {
      id: 'WO-APT-CHARGE',
      operation: 'spray',
      fieldId: FIELD,
      acres: ACRES,
      machineId: null,
      operatorId: null,
      priority: 1,
      createdTick: base.clock.ticks,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 1,
      startedTick: base.clock.ticks,
      lastProgressTick: base.clock.ticks,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: {
        kind: 'spray_field',
        productId: 'insecticide-generic',
        rateLPerAcre: 0.5,
        ...(sprayUnitValueCentsPerL === undefined
          ? {}
          : { sprayUnitValueCentsPerL }),
      },
    } as WorkOrderState;
  }

  test('the product already expensed from inventory is not billed twice', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              cropStand: soybeanStand() as NonNullable<typeof field.cropStand>,
              cropQuality: {
                ...field.cropQuality,
                cropId: 'soybean',
                settledPestProfileId: 'soybean_aphid',
              },
            }
          : field,
      ),
      workOrders: [sprayOrder(3400)],
    };
    const charges = weedCompletionCharges(state, state.clock);
    const expectedPerAcre = aphid.treatmentCostCentsPerAcre - 3400 * 0.5;
    expect(charges).toEqual([
      { orderId: 'WO-APT-CHARGE', cents: expectedPerAcre * ACRES },
    ]);
    // Product (1700) + application (500) = the published 2200 per acre.
    expect(3400 * 0.5 + expectedPerAcre).toBe(aphid.treatmentCostCentsPerAcre);
  });

  test('an unstamped booking still bills the full profile cost once', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              cropStand: soybeanStand() as NonNullable<typeof field.cropStand>,
              cropQuality: {
                ...field.cropQuality,
                cropId: 'soybean',
                settledPestProfileId: 'soybean_aphid',
              },
            }
          : field,
      ),
      workOrders: [sprayOrder()],
    };
    expect(weedCompletionCharges(state, state.clock)).toEqual([
      {
        orderId: 'WO-APT-CHARGE',
        cents: aphid.treatmentCostCentsPerAcre * ACRES,
      },
    ]);
  });
});

describe('F-06 the next-day forecast alert fires at the accumulated degree-day scale', () => {
  test('a soybean stand at 400 GDD emits a soybean_aphid forecast alert', () => {
    const base = buildStartingState(catalog);
    const state = withField(base, {
      cropStand: soybeanStand({
        stage: 'vegetative',
        gddAccrued: 400,
      }) as NonNullable<FarmState['fields'][number]['cropStand']>,
    });
    const alerts = pestForecastAlerts(state, SEED);
    expect(
      alerts.some((candidate) => candidate.id.endsWith(':soybean_aphid')),
    ).toBe(true);
  });

  test('an early-season stand with no degree-days emits no aphid forecast', () => {
    const base = buildStartingState(catalog);
    const state = withField(base, {
      cropStand: soybeanStand({
        stage: 'vegetative',
        gddAccrued: 0,
      }) as NonNullable<FarmState['fields'][number]['cropStand']>,
    });
    const alerts = pestForecastAlerts(state, SEED);
    expect(
      alerts.some((candidate) => candidate.id.endsWith(':soybean_aphid')),
    ).toBe(false);
  });
});

describe('F-07 the threshold alert carries its numeric decision', () => {
  test('an above-threshold read publishes the threshold and value basis', () => {
    const base = buildStartingState(catalog);
    const state = withField(base, {
      cropStand: soybeanStand() as NonNullable<
        FarmState['fields'][number]['cropStand']
      >,
      scoutingHistory: [scoutEntry(base)],
      infectionPressure: 0,
    });
    const alerts = pestObservationAlerts(state, catalog);
    const alert = alerts.find((candidate) =>
      candidate.id.endsWith(':soybean_aphid'),
    );
    expect(alert).toBeDefined();
    const decision = pestTreatmentDecision({
      profile: aphid,
      pressure: 0.8,
      cropValueCentsPerAcre: 70 * 1150,
      stageSusceptible: true,
      cropId: 'soybean',
    });
    expect(alert?.data?.profileId).toBe('soybean_aphid');
    expect(alert?.data?.pressure).toBeCloseTo(0.8, 3);
    expect(alert?.data?.economicThreshold).toBeCloseTo(
      decision.economicThreshold,
      5,
    );
    expect(alert?.data?.cropValueCentsPerAcre).toBe(70 * 1150);
    expect(alert?.data?.cropValueBasis).toBe('catalog');
    expect(alert?.data?.stage).toBe('flowering');
  });

  test('a below-threshold read returns no alert', () => {
    const base = buildStartingState(catalog);
    const state = withField(base, {
      cropStand: soybeanStand() as NonNullable<
        FarmState['fields'][number]['cropStand']
      >,
      scoutingHistory: [scoutEntry(base, { pressure: 0.01 })],
      infectionPressure: 0,
    });
    const alerts = pestObservationAlerts(state, catalog);
    expect(
      alerts.some((candidate) => candidate.id.includes('soybean_aphid')),
    ).toBe(false);
  });
});

describe('F-08 the degree-day advisory band lists soybean_aphid', () => {
  test('a mature soybean stand at 420 GDD lists the advisory aphid band', () => {
    const base = buildStartingState(catalog);
    const state = withField(base, {
      cropStand: soybeanStand({
        stage: 'mature',
        gddAccrued: 420,
      }) as NonNullable<FarmState['fields'][number]['cropStand']>,
    });
    const field = state.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const view = harvestExplainView(field, state, SEED);
    const band = view?.yieldLimiters?.find(
      (candidate) => candidate.factor === 'soybean_aphid-degree-day-band',
    );
    expect(band).toBeDefined();
    expect(band?.advisoryOnly).toBe(true);
  });
});

describe('F-09 whole-field and zoned settlement share one pest-value authority', () => {
  test('a Night tick stamps the settled pest profile pressure', () => {
    const base = buildStartingState(catalog);
    const state = withField(
      {
        ...base,
        clock: { ...base.clock, day: 150, phase: 'night' as const },
      },
      {
        cropStand: soybeanStand({
          stage: 'flowering',
          gddAccrued: 420,
        }) as NonNullable<FarmState['fields'][number]['cropStand']>,
      },
    );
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
