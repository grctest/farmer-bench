/** Waterhemp (`waterhemp`) entity-readiness regressions (F-01..F-07). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  isRowCrop,
  weedStageFromSeedbank,
  weedToolDecision,
} from '../../../src/farmbench/engine/application-constraints.ts';
import {
  beneficialSuppression,
  cropRelevantBeneficialSuppression,
} from '../../../src/farmbench/engine/beneficials.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { harvestExplainView } from '../../../src/farmbench/engine/observe-views.ts';
import {
  PEST_PROFILES,
  pestDegreeDayShare,
  pestObservationAlerts,
  pestSettlementEconomics,
} from '../../../src/farmbench/engine/pests.ts';
import {
  createCropStand,
  sensitivitiesForCrop,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { pestEpidemiologyAdvice } from '../../../src/farmbench/tools/registry/field-work-advisory.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();
const SEED = 'waterhemp-regression';
const FIELD = 'F-001';
const waterhemp = PEST_PROFILES['waterhemp'];
if (waterhemp === undefined) throw new Error('missing waterhemp profile');

function cornStand(
  overrides: { readonly gddAccrued?: number; readonly stage?: string } = {},
) {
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
    stage: (overrides.stage ?? 'vegetative') as 'vegetative',
    gddAccrued: overrides.gddAccrued ?? 300,
  };
}

function harvestOrder(field: FarmState['fields'][number]): WorkOrderState {
  return {
    id: 'WO-HARV-WATERHEMP',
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
    id: 'SCOUT-WATERHEMP',
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    ...(overrides.focus === undefined ? {} : { focus: overrides.focus }),
    pressure: overrides.pressure ?? 0.8,
    uncertainty: 0.05,
    source: 'walk' as const,
    treatment: {
      treat: true,
      economicThreshold: 0.07,
      currentPressure: overrides.pressure ?? 0.8,
      profileId: overrides.profileId ?? 'waterhemp',
    },
  };
}

describe('F-01 threshold alert names waterhemp and discloses its threshold/window', () => {
  test('a weed scouting read raises the waterhemp alert, not the insect profile', () => {
    const base = buildStartingState(catalog);
    const state = withField(base, {
      cropStand: cornStand() as NonNullable<
        FarmState['fields'][number]['cropStand']
      >,
      scoutingHistory: [scoutEntry(base)],
    });
    const alerts = pestObservationAlerts(state, catalog);
    const alert = alerts.find((candidate) =>
      candidate.id.includes(':waterhemp'),
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('spray_field');
    expect(alert?.data?.profileId).toBe('waterhemp');
    expect(alert?.data?.actionThreshold).toBe(waterhemp.actionThreshold);
    expect(alert?.data?.susceptibleStages).toContain('vegetative');
    expect(alert?.data?.economicThreshold ?? 0).toBeGreaterThan(0);
    expect(alert?.data?.economicThreshold ?? 1).toBeLessThan(1);
    expect(alert?.message).toContain('economic threshold');
    expect(alert?.message).toContain('stages:');
    expect(
      alerts.some((candidate) => candidate.id.includes('corn_rootworm')),
    ).toBe(false);
  });

  test('no weed pressure means no waterhemp alert', () => {
    const base = buildStartingState(catalog);
    const state = withField(base, {
      cropStand: cornStand() as NonNullable<
        FarmState['fields'][number]['cropStand']
      >,
      scoutingHistory: [],
    });
    const alerts = pestObservationAlerts(state, catalog);
    expect(alerts.some((candidate) => candidate.id.includes('waterhemp'))).toBe(
      false,
    );
  });
});

describe('F-02 beneficials have no weed target and leave waterhemp at 1', () => {
  test('cropRelevantBeneficialSuppression and beneficialSuppression are 1 for waterhemp', () => {
    const base = buildStartingState(catalog);
    const field = base.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    expect(beneficialSuppression(field, 'waterhemp', base.clock)).toBe(1);
    expect(
      cropRelevantBeneficialSuppression(field, ['waterhemp'], base.clock),
    ).toBe(1);
  });
});

describe('F-03 invalid mechanical tooling is refused at booking, not completion', () => {
  function stateWithHoe(): { state: FarmState; hoeId: string } {
    const base = buildStartingState(catalog);
    const tool = findTool('buy_machine');
    if (tool === undefined) throw new Error('missing buy_machine');
    const bought = tool.invoke(base, { equipmentId: 'row_hoe' }, { catalog });
    if (bought.code !== 'OK') throw new Error(`buy failed: ${bought.code}`);
    const hoeId = String((bought.data as Record<string, unknown>)['machineId']);
    return { state: bought.state, hoeId };
  }

  test('a hoe on a broadcast crop returns HOE_NON_ROW_CROP with no state change', () => {
    const { state, hoeId } = stateWithHoe();
    const broadcast = withField(state, {
      weedSeedbank: 0.3,
      cropStand: {
        ...cornStand(),
        cropId: 'winter_wheat',
      } as NonNullable<FarmState['fields'][number]['cropStand']>,
    });
    expect(isRowCrop('winter_wheat')).toBe(false);
    const result = createOperationWorkOrder(broadcast, 'weed', {
      fieldId: FIELD,
      machineId: hoeId,
      attachmentId: hoeId,
    });
    expect(result.code).toBe('HOE_NON_ROW_CROP');
    expect(result.state).toBe(broadcast);
  });

  test('steel over a large seedbank orders WEED_TOO_LARGE_FOR_MECHANICAL', () => {
    const { state, hoeId } = stateWithHoe();
    const large = withField(state, {
      weedSeedbank: 0.7,
      cropStand: cornStand() as NonNullable<
        FarmState['fields'][number]['cropStand']
      >,
    });
    expect(weedStageFromSeedbank(0.7)).toBe('large');
    const result = createOperationWorkOrder(large, 'weed', {
      fieldId: FIELD,
      machineId: hoeId,
      attachmentId: hoeId,
    });
    expect(result.code).toBe('WEED_TOO_LARGE_FOR_MECHANICAL');
    expect(result.state).toBe(large);
  });

  test('a valid hoe on medium corn weeds still books, and completion handles late growth', () => {
    const { state, hoeId } = stateWithHoe();
    const corn = withField(state, {
      weedSeedbank: 0.3,
      cropStand: cornStand() as NonNullable<
        FarmState['fields'][number]['cropStand']
      >,
    });
    const booked = createOperationWorkOrder(corn, 'weed', {
      fieldId: FIELD,
      machineId: hoeId,
      attachmentId: hoeId,
    });
    expect(booked.code).toBe('OK');
    expect(
      weedToolDecision({ tool: 'hoe', stage: 'large', cropId: 'corn' }).allowed,
    ).toBe(false);
  });
});

describe('F-04 harvest prices a settled weed pressure without disease', () => {
  test('a dry waterhemp stand books weed economics and a value haircut', () => {
    const base = buildStartingState(catalog);
    const field = base.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const state = withField(base, {
      cropStand: {
        ...cornStand({ stage: 'mature' }),
        cumulativeQuality: 0.9,
      } as NonNullable<FarmState['fields'][number]['cropStand']>,
      cropQuality: {
        ...field.cropQuality,
        cropId: 'corn',
        settledPestProfileId: 'waterhemp',
        settledPestPressure: 0.8,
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
    expect(lot?.pestEconomics?.profileId).toBe('waterhemp');
    expect(lot?.pestEconomics?.valueFactor ?? 1).toBeLessThan(1);
  });

  test('a clean stand books no pest economics', () => {
    const base = buildStartingState(catalog);
    const field = base.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const state = withField(base, {
      cropStand: {
        ...cornStand({ stage: 'mature' }),
        cumulativeQuality: 0.9,
      } as NonNullable<FarmState['fields'][number]['cropStand']>,
      cropQuality: { ...field.cropQuality, cropId: 'corn' },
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

describe('F-05 pestDailyGrowth is reachable from the advisory path', () => {
  test('pestEpidemiologyAdvice publishes advisoryDailyGrowth', () => {
    const base = buildStartingState(catalog);
    const stand = cornStand({ gddAccrued: 300 });
    const state = withField(base, {
      cropStand: stand as NonNullable<FarmState['fields'][number]['cropStand']>,
    });
    const advice = pestEpidemiologyAdvice({
      profile: waterhemp,
      fieldId: FIELD,
      cropId: 'corn',
      stand,
      weather: { tMinC: 18, tMaxC: 28, precipMm: 0 },
      quality: 0.9,
      seed: SEED,
      state,
      catalog,
    });
    expect(advice.advisoryDailyGrowth).toBeGreaterThan(0);
    expect(advice.advisoryOnly).toBe(true);
  });
});

describe('F-06 waterhemp degree-day band appears in the yield limiters', () => {
  test('a corn stand at 250 GDD lists the advisory waterhemp band', () => {
    const base = buildStartingState(catalog);
    const state = withField(base, {
      cropStand: cornStand({ stage: 'mature', gddAccrued: 250 }) as NonNullable<
        FarmState['fields'][number]['cropStand']
      >,
    });
    const field = state.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const view = harvestExplainView(field, state, SEED);
    const band = view?.yieldLimiters?.find(
      (candidate) => candidate.factor === 'waterhemp-degree-day-band',
    );
    expect(band).toBeDefined();
    expect(band?.advisoryOnly).toBe(true);
  });

  test('a crop without the waterhemp profile lists no waterhemp band', () => {
    const base = buildStartingState(catalog);
    const state = withField(base, {
      cropStand: {
        ...cornStand({ stage: 'mature', gddAccrued: 250 }),
        cropId: 'winter_wheat',
      } as NonNullable<FarmState['fields'][number]['cropStand']>,
    });
    const field = state.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const view = harvestExplainView(field, state, SEED);
    expect(
      view?.yieldLimiters?.some(
        (candidate) => candidate.factor === 'waterhemp-degree-day-band',
      ) ?? false,
    ).toBe(false);
  });
});

describe('F-07 waterhemp degree-day band is advisory and bounded', () => {
  test('degreeDayShare reaches 1 at the 250 DD threshold and 0 at zero GDD', () => {
    expect(pestDegreeDayShare(waterhemp, 0)).toBe(0);
    expect(pestDegreeDayShare(waterhemp, 250)).toBe(1);
  });

  test('pestSettlementEconomics prices the same profile', () => {
    const economics = pestSettlementEconomics({
      profile: waterhemp,
      pressure: 0.8,
      cropValueCentsPerAcre: 220 * 460,
    });
    expect(economics.profileId).toBe('waterhemp');
    expect(economics.valueFactor).toBeLessThan(1);
  });
});
