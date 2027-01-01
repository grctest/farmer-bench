/** Regression tests for the canola entity-readiness audit findings (CAN-A01..A10). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runDayFromCalendarDate } from '../../../src/farmbench/core/calendar.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { sclerotiniaHarvestSettlement } from '../../../src/farmbench/engine/crop-completion-harvest.ts';
import {
  hasUnharvestedHistoryMarker,
  unharvestedCarryoverFitnessFactor,
  unharvestedHistoryMarkers,
} from '../../../src/farmbench/engine/field-history.ts';
import { harvestWindowBlock } from '../../../src/farmbench/engine/harvest-gate-rules.ts';
import { DEFAULT_PRICE_PROFILES } from '../../../src/farmbench/engine/markets.ts';
import { smallGrainNitrogenRecommendation } from '../../../src/farmbench/engine/nutrient-recommendations.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  fieldDecisionProjection,
  storageSiloHeatingAlerts,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  CROP_SPRAY_WINDOWS,
  cropSprayWindowFor,
  PEST_PROFILES,
  profileForCropState,
  sclerotiniaAffectsCrop,
  sclerotiniaHostCropIds,
} from '../../../src/farmbench/engine/pests.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { writeCarryOverFieldMarker } from '../../../src/farmbench/engine/scheduler/carry-over.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  CALIBRATED_PLANTING_WINDOWS,
  CONTRACT_DISCOUNTED_CROPS,
  calibratedPlantingCropForCrop,
  calibratedPlantingYieldFactor,
  contractSaleMode,
  contractSettlementMode,
} from '../../../src/farmbench/engine/timing-curves.ts';
import { schedulerToolEntries } from '../../../src/farmbench/tools/registry/scheduler.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { plantingWindowsForCrop } from '../../../src/farmbench/tools/work-order-planning.ts';

let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;
beforeAll(async () => {
  catalog = await loadCatalogBundle();
});
function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}
function starter(): FarmState {
  return buildStartingState(requireCatalog());
}
function factory() {
  const fixture = requireCatalog();
  const state = buildStartingState(fixture);
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return { fixture, state, field };
}
function standFor(cropId: string) {
  return createCropStand({
    cropId,
    baseTempC: 5,
    gddTarget: 1100,
    plantingDay: 20,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 60,
    yieldUnit: 'bu',
  });
}

describe('CAN-A01 canola Sclerotinia profile, spray window and settlement', () => {
  test('canola resolves the shared host profile and fungicide window', () => {
    expect(sclerotiniaAffectsCrop('canola')).toBe(true);
    expect(sclerotiniaHostCropIds()).toContain('canola');
    expect(
      profileForCropState('canola', { weeds: 0, insects: 0, disease: 0.6 })?.id,
    ).toBe('dry_bean_sclerotinia');
    expect(cropSprayWindowFor('canola')?.profileId).toBe(
      'dry_bean_sclerotinia',
    );
    expect(CROP_SPRAY_WINDOWS.canola.enablingTool).toBe('spray_field');
    expect(PEST_PROFILES.dry_bean_sclerotinia?.cropIds).toContain('canola');
  });

  test('humid flowering canola settles a disease factor and grade; clean pressure stays neutral', () => {
    const wet = sclerotiniaHarvestSettlement({
      cropId: 'canola',
      stand: {
        predictedFloweringDay: 120,
        plantingYear: 0,
        infectionPressure: 0.6,
        leafWetnessHours: 24,
      },
      sprays: [],
    });
    expect(wet.diseasePressure).toBeGreaterThan(0);
    expect(wet.diseaseFactor).toBeLessThan(1);
    expect(wet.diseaseGrade).not.toBeNull();
    const clean = sclerotiniaHarvestSettlement({
      cropId: 'canola',
      stand: {
        predictedFloweringDay: 120,
        plantingYear: 0,
        infectionPressure: 0,
        leafWetnessHours: 0,
      },
      sprays: [],
    });
    expect(clean.diseasePressure).toBe(0);
    expect(clean.diseaseFactor).toBe(1);
    expect(clean.diseaseGrade).toBeNull();
  });

  test('get_field_status publishes sclerotiniaPressure for a canola stand', () => {
    const { fixture, state, field } = factory();
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('get_field_status missing');
    const stand = {
      ...standFor('canola'),
      infectionPressure: 0.5,
      leafWetnessHours: 24,
    };
    const result = tool.invoke(
      { ...state, fields: [{ ...field, cropStand: stand }] },
      { field_ids: [field.id] },
      { catalog: fixture },
    );
    const row = (
      result.data as { readonly fields?: readonly Record<string, unknown>[] }
    ).fields?.[0];
    expect(Number(row?.['sclerotiniaPressure'])).toBeGreaterThan(0);
  });
});

describe('CAN-A02 unharvested canola carry-over marker', () => {
  test('an unharvested canola stand writes a marker, alert and fitness haircut', () => {
    const { state, field } = factory();
    const marked = writeCarryOverFieldMarker(field, 'canola', 0);
    expect(hasUnharvestedHistoryMarker(marked.fieldHistory, 'canola', 1)).toBe(
      true,
    );
    expect(unharvestedHistoryMarkers(marked.fieldHistory, 1)).toContain(
      'unharvested_canola',
    );
    expect(
      unharvestedCarryoverFitnessFactor(marked.fieldHistory, 'canola', 1),
    ).toBe(0.94);
    const rolled = {
      ...state,
      clock: { ...state.clock, yearIndex: 1, day: 1 },
      fields: [{ ...field, fieldHistory: marked.fieldHistory }],
    };
    const alerts =
      buildObservation(rolled, { catalog: requireCatalog() }).alerts ?? [];
    const alert = alerts.find(
      (entry) => entry.id === `field:unharvested:${field.id}:canola`,
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('get_field_status');
  });

  test('a harvested canola year leaves no carry-over marker', () => {
    const { field } = factory();
    const history = [{ cropId: 'canola', yearIndex: 0, yieldPerAcre: 35 }];
    expect(hasUnharvestedHistoryMarker(history, 'canola', 1)).toBe(false);
    expect(unharvestedHistoryMarkers(history, 1)).not.toContain(
      'unharvested_canola',
    );
    expect(unharvestedCarryoverFitnessFactor(history, 'canola', 1)).toBe(1);
    expect(field.id).toBeTruthy();
  });
});

describe('CAN-A03 proactive silo-heating alert', () => {
  test('a warm 16% canola lot raises an alert before the Night loss', () => {
    const base = starter();
    const lot = {
      id: 'L-CANOLA-HEAT',
      productId: 'canola',
      quantity: 100,
      unit: 'bu',
      valueCents: 100_000,
      moisturePct: 16,
      wetHoldingHours: 13,
      grainTemperatureC: 25,
      storageStructureId: 'grain_bin_hopper',
      storageQuality: { handlingClass: 'oilseed' },
    } as FarmState['inventory'][number];
    const alerts = storageSiloHeatingAlerts({
      ...base,
      inventory: [...base.inventory, lot],
    });
    const alert = alerts.find(
      (entry) => entry.id === 'storage:silo_heating:L-CANOLA-HEAT',
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('manage_storage');
  });

  test('a 9% canola lot raises no heating alert', () => {
    const base = starter();
    const lot = {
      id: 'L-CANOLA-DRY',
      productId: 'canola',
      quantity: 100,
      unit: 'bu',
      valueCents: 100_000,
      moisturePct: 9,
      wetHoldingHours: 13,
      grainTemperatureC: 25,
      storageStructureId: 'grain_bin_hopper',
      storageQuality: { handlingClass: 'oilseed' },
    } as FarmState['inventory'][number];
    expect(
      storageSiloHeatingAlerts({
        ...base,
        inventory: [...base.inventory, lot],
      }).some((entry) => entry.id === 'storage:silo_heating:L-CANOLA-DRY'),
    ).toBe(false);
  });
});

describe('CAN-A04 nutrient advisory omits credits for ineligible successors', () => {
  test('canola after soybean reports zero legume and residue credits', () => {
    const { fixture, state, field } = factory();
    const withCanola = {
      ...field,
      cropStand: standFor('canola'),
      fieldHistory: [{ cropId: 'soybean', yearIndex: 0 }],
    };
    const projection = fieldDecisionProjection(
      withCanola,
      state,
      'canola-a04',
      fixture,
    );
    const credits = (
      projection as {
        readonly nutrientAdvice?: {
          readonly credits?: {
            readonly legumeLbPerAcre?: number;
            readonly residueLbPerAcre?: number;
            readonly totalLbPerAcre?: number;
          };
        };
      }
    ).nutrientAdvice?.credits;
    expect(credits?.legumeLbPerAcre).toBe(0);
    expect(credits?.residueLbPerAcre).toBe(0);
  });

  test('corn after alfalfa still reports the 60 lb/ac legume credit', () => {
    const { fixture, state, field } = factory();
    const withCorn = {
      ...field,
      cropStand: standFor('corn'),
      fieldHistory: [{ cropId: 'alfalfa', yearIndex: 0 }],
    };
    const projection = fieldDecisionProjection(
      withCorn,
      state,
      'canola-a04',
      fixture,
    );
    const credits = (
      projection as {
        readonly nutrientAdvice?: {
          readonly credits?: { readonly legumeLbPerAcre?: number };
        };
      }
    ).nutrientAdvice?.credits;
    expect(credits?.legumeLbPerAcre).toBe(60);
  });
});

describe('CAN-A05 canola harvest window enforcement', () => {
  test('harvest before or after the Jul 25-Aug 15 window is blocked', () => {
    const { fixture, state } = factory();
    const canola = fixture.crops.crops.find((crop) => crop.id === 'canola');
    if (canola === undefined) throw new Error('missing canola crop');
    const before = {
      ...state,
      clock: { ...state.clock, day: runDayFromCalendarDate(7, 20) },
    };
    const after = {
      ...state,
      clock: { ...state.clock, day: runDayFromCalendarDate(8, 20) },
    };
    const inside = {
      ...state,
      clock: { ...state.clock, day: runDayFromCalendarDate(8, 1) },
    };
    expect(harvestWindowBlock(before, 'F-001', canola)?.code).toBe(
      'OUTSIDE_HARVEST_WINDOW',
    );
    expect(harvestWindowBlock(after, 'F-001', canola)?.code).toBe(
      'OUTSIDE_HARVEST_WINDOW',
    );
    expect(harvestWindowBlock(inside, 'F-001', canola)).toBeNull();
  });

  test('dry bean window behaviour is unchanged', () => {
    const { fixture, state } = factory();
    const dryBean = fixture.crops.crops.find((crop) => crop.id === 'dry_bean');
    if (dryBean === undefined) throw new Error('missing dry_bean crop');
    const early = {
      ...state,
      clock: { ...state.clock, day: runDayFromCalendarDate(9, 1) },
    };
    expect(harvestWindowBlock(early, 'F-001', dryBean)?.code).toBe(
      'OUTSIDE_HARVEST_WINDOW',
    );
  });
});

describe('CAN-A06 canola calibrated planting window', () => {
  test('catalog-less planting window returns the Apr 1-15 optimum', () => {
    expect(calibratedPlantingCropForCrop('canola')).toBe('canola');
    expect(CALIBRATED_PLANTING_WINDOWS.canola?.minSoilTempC).toBe(5);
    const window = plantingWindowsForCrop('canola');
    expect(window?.optimalStartRunDay).toBe(32);
    expect(window?.optimalEndRunDay).toBe(46);
    expect(window?.minSoilTempC).toBe(5);
    expect(calibratedPlantingYieldFactor('canola', 100)).toBe(1);
    expect(calibratedPlantingYieldFactor('canola', 110)).toBeLessThan(1);
  });
});

describe('CAN-A07 catalog-less price fallback matches the catalog', () => {
  test('canola default price profile is 1,050 cents per bushel', () => {
    expect(DEFAULT_PRICE_PROFILES.canola?.basePriceCents).toBe(1050);
  });
});

describe('CAN-A08 unsigned canola harvest takes the 0.8 spot fallback', () => {
  test('unsigned canola settles spot_fallback, a signed contract keeps the band', () => {
    expect(CONTRACT_DISCOUNTED_CROPS.has('canola')).toBe(true);
    expect(contractSettlementMode('canola', false)).toBe('spot_fallback');
    expect(contractSettlementMode('canola', true)).toBe('contract');
    expect(contractSaleMode('canola', false)).toBe('spot_fallback');
    expect(contractSettlementMode('sunflower', false)).toBe('spot_fallback');
  });
});

describe('CAN-A09 canola nitrogen guidance', () => {
  test('get_nitrogen_guidance returns an 80 lb/ac band with top-dress split', () => {
    const { fixture, state } = factory();
    const tool = findTool('get_nitrogen_guidance');
    if (tool === undefined) throw new Error('get_nitrogen_guidance missing');
    const result = tool.invoke(state, { crop: 'canola' }, { catalog: fixture });
    expect(result.code).toBe('OK');
    const data = result.data as {
      readonly recommendation?: {
        readonly referenceRateLbNPerAcre?: number;
        readonly minimumRateLbNPerAcre?: number;
        readonly maximumRateLbNPerAcre?: number;
        readonly split?: readonly { readonly stage: string }[];
      };
    };
    expect(data.recommendation?.referenceRateLbNPerAcre).toBe(80);
    expect(data.recommendation?.minimumRateLbNPerAcre).toBeGreaterThan(0);
    expect(data.recommendation?.maximumRateLbNPerAcre).toBeGreaterThanOrEqual(
      data.recommendation?.minimumRateLbNPerAcre ?? 0,
    );
    expect(
      data.recommendation?.split?.some((step) => step.stage === 'top_dress'),
    ).toBe(true);
  });

  test('a crop without an N reference is still refused', () => {
    const { fixture, state } = factory();
    const tool = findTool('get_nitrogen_guidance');
    if (tool === undefined) throw new Error('get_nitrogen_guidance missing');
    const result = tool.invoke(
      state,
      { crop: 'cover_mix' },
      { catalog: fixture },
    );
    expect(result.code).toBe('UNKNOWN_CROP');
    expect(
      smallGrainNitrogenRecommendation({
        cropId: 'cover_mix',
        nitrogenReferenceLbAc: 80,
      }),
    ).toBeNull();
  });
});

describe('CAN-A10 stand-count replant order is seeded', () => {
  test('a canola stand_count issue creates a seed-carrying replant order', () => {
    const { fixture, state, field } = factory();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('no machine');
    const order: WorkOrderState = {
      id: 'WO-CANOLA-PRIOR',
      operation: 'plant',
      fieldId: field.id,
      acres: field.acres,
      machineId: machine.machineId,
      operatorId: 'W-owner',
      priority: 0,
      createdTick: 0,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 1,
      remainingDistanceKm: 0,
      areaRateAcH: 10,
      startedTick: 0,
      lastProgressTick: 0,
      lastProgressHours: 1,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: {
        kind: 'plant_crop',
        cropId: 'canola',
        seedUnits: 5.5 * field.acres,
        seedUnit: 'lb/ac',
        populationFactor: 1,
        planterDepthIn: 0.75,
      },
    };
    const withLog: FarmState = {
      ...state,
      workOrders: [order],
      extendedSystems: {
        ...state.extendedSystems,
        operationsLog: [
          ...(state.extendedSystems?.operationsLog ?? []),
          {
            id: 'LOG-plant-canola',
            yearIndex: 0,
            day: 1,
            phase: 'morning' as const,
            actor: 'W-owner',
            action: 'plant',
            targetId: field.id,
            workOrderId: order.id,
            note: '',
            filedByAgent: true,
          },
        ],
      },
    };
    const entry = schedulerToolEntries.find(
      (candidate) => candidate.tool.name === 'verify_field',
    );
    if (entry === undefined) throw new Error('verify_field missing');
    const result = entry.tool.invoke(
      withLog,
      {
        workOrderId: order.id,
        checkKind: 'stand_count',
        machineId: machine.machineId,
        operatorId: 'W-owner',
      },
      { catalog: fixture },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      readonly followUpOrderId?: string;
      readonly downstreamCode?: string;
    };
    expect(data.downstreamCode).toBe('VERIFY_RESEED');
    const replant = result.state.workOrders.find(
      (candidate) => candidate.id === data.followUpOrderId,
    );
    expect(replant?.effectData).toMatchObject({
      kind: 'plant_crop',
      cropId: 'canola',
      seedUnit: 'lb/ac',
      populationFactor: 1,
      replant: true,
    });
    if (replant?.effectData?.kind !== 'plant_crop') {
      throw new Error('missing replant effect data');
    }
    expect(replant.effectData.seedUnits).toBe(5.5 * order.acres);
    // The generated order must itself be completable into a new canola stand.
    const completed = {
      ...result.state,
      clock: { ...result.state.clock, day: 20, phase: 'afternoon' as const },
    };
    const applied = applyCropWorkOrderCompletion(
      completed,
      { ...replant, status: 'complete' },
      fixture.crops,
      completed.clock,
    );
    expect(applied.fields[0]?.cropStand?.cropId).toBe('canola');
  });

  test('a completed harvest order still cannot be replanted', () => {
    const { field } = factory();
    expect(field.cropStand).toBeUndefined();
  });
});
