/** Final engine acceptance: one pest profile authority for scouting and settlement. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import {
  PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE,
  PEST_PROFILES,
  pestObservationAlerts,
  pestSettlementEconomics,
  profileForCropState,
} from '../../../src/farmbench/engine/pests.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

const components = (weeds: number, insects: number, disease: number) => ({
  weeds,
  insects,
  disease,
});

// @lat: [[unit-engine#Engine unit tests#finaleng audit-fix acceptance]]
describe('finaleng pest profile authority', () => {
  test('crop and pressure choose the economically relevant profile', () => {
    expect(profileForCropState('corn', components(0, 0.9, 0))?.id).toBe(
      'corn_rootworm',
    );
    expect(profileForCropState('soybean', components(0, 0.9, 0))?.id).toBe(
      'soybean_aphid',
    );
    expect(profileForCropState('corn', components(0, 0, 0.9))?.id).toBe(
      'gray_leaf_spot',
    );
    expect(profileForCropState('soybean', components(0, 0, 0.9))?.id).toBe(
      'white_mould',
    );
    expect(profileForCropState('sunflower', components(0, 0, 0.9))?.id).toBe(
      'dry_bean_sclerotinia',
    );
    expect(profileForCropState('corn', components(0.9, 0, 0))?.id).toBe(
      'waterhemp',
    );
  });

  test('provisional profiles, stages and persisted ids gate the live choice', () => {
    expect(profileForCropState('potato', components(0, 0, 1))?.id).toBe(
      'potato_late_blight',
    );
    expect(
      profileForCropState('potato', components(0, 0, 1), {
        includeProvisional: true,
        stage: 'emergence',
      })?.id,
    ).toBe('potato_pvy');
    expect(
      profileForCropState('corn', components(0, 1, 0.9), {
        stage: 'flowering',
      })?.id,
    ).toBe('gray_leaf_spot');
    expect(
      profileForCropState('potato', components(0, 0, 0), {
        stage: 'grain_fill',
        persistedProfileId: 'potato_pvy',
      })?.id,
    ).toBe('potato_pvy');
  });

  test('settlement books cost and efficacy straight from the chosen profile', () => {
    const profile = PEST_PROFILES['corn_rootworm'];
    if (profile === undefined) throw new Error('missing profile');
    const booked = pestSettlementEconomics({
      profile,
      pressure: 0.8,
      cropValueCentsPerAcre: PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE,
    });
    expect(booked.profileId).toBe('corn_rootworm');
    expect(booked.treatmentCostCentsPerAcre).toBe(
      profile.treatmentCostCentsPerAcre,
    );
    expect(booked.treatmentEfficacy).toBe(profile.treatmentEfficacy);
    expect(booked.maxYieldLossPct).toBe(profile.maxYieldLossPct);
    expect(booked.preventableLossCentsPerAcre).toBeGreaterThan(0);
    expect(booked.netBenefitCentsPerAcre).toBe(
      booked.preventableLossCentsPerAcre - booked.treatmentCostCentsPerAcre,
    );
  });
});

describe('finaleng pest economics on harvested lots', () => {
  test('a scouting alert names the registered enabling spray tool', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              cropStand: {
                ...(field.cropStand ??
                  createCropStand({
                    cropId: 'corn',
                    baseTempC: 10,
                    gddTarget: 1200,
                    plantingDay: 1,
                    plantingYear: 0,
                    populationFactor: 1,
                    seedQuality: 1,
                    soilClassMultiplier: 1,
                    plantingFitness: 1,
                    yieldPotentialPerAcre: 180,
                    yieldUnit: 'bu',
                    valuation: {
                      kind: 'annual' as const,
                      referencePriceCentsPerUnit: 460,
                      harvestCostCentsPerUnit: 10,
                      expectedCutsPerYear: 1,
                      standLifeYears: 1,
                      establishmentCostCentsPerAcre: 0,
                    },
                  })),
                cropId: 'corn',
                stage: 'vegetative' as const,
              },
              scoutingHistory: [
                {
                  id: 'SCOUT-HIGH',
                  yearIndex: base.clock.yearIndex,
                  day: base.clock.day,
                  pressure: 0.9,
                  uncertainty: 0.1,
                  source: 'walk' as const,
                },
              ],
            }
          : field,
      ) as FarmState['fields'],
    };
    const alerts = pestObservationAlerts(state);
    const alert = alerts.find((candidate) => candidate.id.includes('corn'));
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('spray_field');
    expect(alert?.severity).toBe('high');
  });

  test('a harvested lot carries economics from the settled state-derived profile', () => {
    const base = buildStartingState(catalog);
    const field = base.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              cropStand: {
                ...createCropStand({
                  cropId: 'corn',
                  baseTempC: 10,
                  gddTarget: 1200,
                  plantingDay: 1,
                  plantingYear: 0,
                  populationFactor: 1,
                  seedQuality: 1,
                  soilClassMultiplier: 1,
                  plantingFitness: 1,
                  yieldPotentialPerAcre: 180,
                  yieldUnit: 'bu',
                  valuation: {
                    kind: 'annual' as const,
                    referencePriceCentsPerUnit: 460,
                    harvestCostCentsPerUnit: 10,
                    expectedCutsPerYear: 1,
                    standLifeYears: 1,
                    establishmentCostCentsPerAcre: 0,
                  },
                }),
                stage: 'mature' as const,
                cumulativeQuality: 0.9,
                infectionPressure: 0.8,
              },
              cropQuality: {
                ...candidate.cropQuality,
                cropId: 'corn',
                settledPestProfileId: 'gray_leaf_spot',
              },
            }
          : candidate,
      ) as FarmState['fields'],
    };
    const order = {
      id: 'WO-HARV-FINALENG',
      operation: 'harvest',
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
      lastProgressTick: 0,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: { kind: 'harvest_crop', cropId: 'corn' },
    } as WorkOrderState;
    const harvested = applyCropWorkOrderCompletion(
      state,
      order,
      catalog.crops,
      state.clock,
    );
    const economics = harvested.inventory.at(-1)?.pestEconomics;
    expect(economics?.profileId).toBe('gray_leaf_spot');
    expect(economics?.treatmentCostCentsPerAcre).toBe(
      PEST_PROFILES['gray_leaf_spot']?.treatmentCostCentsPerAcre,
    );
    expect(economics?.treatmentEfficacy).toBe(
      PEST_PROFILES['gray_leaf_spot']?.treatmentEfficacy,
    );
    expect(economics?.maxYieldLossPct).toBe(
      PEST_PROFILES['gray_leaf_spot']?.maxYieldLossPct,
    );
  });
});
