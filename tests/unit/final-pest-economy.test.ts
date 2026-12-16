/** Acceptance: profile economics, entity-specific selection and settlement gates. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  cropRelevantBeneficialSuppression,
  isActiveBeneficialRelease,
} from '../../src/farmbench/engine/beneficials.ts';
import { applyCropWorkOrderCompletion } from '../../src/farmbench/engine/crop-completion.ts';
import {
  PEST_PROFILES,
  pestSettlementEconomics,
  profileForCropState,
} from '../../src/farmbench/engine/pests.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  SCOUT_REQUIRED,
  SPRAY_SCOUT_FRESHNESS_DAYS,
  sprayThresholdBlock,
} from '../../src/farmbench/tools/registry/field-work-resistance.ts';

// @lat: [[unit#Unit test suite#final-pest-economy]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

const components = (weed: number, insect: number, disease: number) => ({
  weeds: weed,
  insects: insect,
  disease,
});

describe('final pest: one profile authority for scouting and settlement', () => {
  test('entity-specific profiles resolve from state-derived crop and stage', () => {
    expect(profileForCropState('corn', components(0, 0.9, 0))?.id).toBe(
      'corn_rootworm',
    );
    expect(profileForCropState('soybean', components(0, 0.9, 0))?.id).toBe(
      'soybean_aphid',
    );
    expect(profileForCropState('sunflower', components(0, 0, 0.9))?.id).toBe(
      'dry_bean_sclerotinia',
    );
    expect(profileForCropState('dry_bean', components(0, 0, 0.9))?.id).toBe(
      'dry_bean_sclerotinia',
    );
    expect(profileForCropState('corn', components(0, 0, 0.9))?.id).toBe(
      'gray_leaf_spot',
    );
    expect(profileForCropState('soybean', components(0, 0, 0.9))?.id).toBe(
      'white_mould',
    );
    expect(profileForCropState('potato', components(0, 0, 0.9))?.id).toBe(
      'potato_late_blight',
    );
    expect(profileForCropState('corn', components(0.9, 0, 0))?.id).toBe(
      'waterhemp',
    );
  });

  test('provisional potato diseases stay out of settlement but remain scoutable', () => {
    const provisional = profileForCropState('potato', components(0, 0, 1), {
      includeProvisional: true,
      stage: 'emergence',
    });
    expect(provisional?.id).toBe('potato_pvy');
    const settled = profileForCropState('potato', components(0, 0, 1), {
      stage: 'vegetative',
    });
    expect(settled?.id).toBe('potato_late_blight');
  });

  test('susceptible stages gate the live choice and a persisted id wins', () => {
    const atFlower = profileForCropState('corn', components(0, 1, 0.9), {
      stage: 'flowering',
    });
    expect(atFlower?.id).toBe('gray_leaf_spot');
    const persisted = profileForCropState('potato', components(0, 0, 0), {
      stage: 'grain_fill',
      persistedProfileId: 'potato_pvy',
    });
    expect(persisted?.id).toBe('potato_pvy');
  });

  test('settlement books cost and efficacy straight from the selected profile', () => {
    const profile = PEST_PROFILES['corn_rootworm'];
    if (profile === undefined) throw new Error('missing profile');
    const booked = pestSettlementEconomics({
      profile,
      pressure: 0.8,
      cropValueCentsPerAcre: 100_000,
    });
    expect(booked.profileId).toBe('corn_rootworm');
    expect(booked.treatmentCostCentsPerAcre).toBe(
      profile.treatmentCostCentsPerAcre,
    );
    expect(booked.treatmentEfficacy).toBe(profile.treatmentEfficacy);
    expect(booked.maxYieldLossPct).toBe(profile.maxYieldLossPct);
    expect(booked.preventableLossCentsPerAcre).toBeGreaterThan(0);
  });
});

describe('final pest: settlement books the selected profile', () => {
  test('a harvested lot carries cost and efficacy from the state-derived profile', () => {
    const base: FarmState = buildStartingState(catalog);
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
      id: 'WO-HARV-PEST',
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
    const lot = harvested.inventory.at(-1);
    const economics = lot?.pestEconomics;
    expect(economics?.profileId).toBe('gray_leaf_spot');
    expect(economics?.treatmentCostCentsPerAcre).toBe(
      PEST_PROFILES['gray_leaf_spot']?.treatmentCostCentsPerAcre,
    );
    expect(economics?.treatmentEfficacy).toBe(
      PEST_PROFILES['gray_leaf_spot']?.treatmentEfficacy,
    );
  });
});

describe('final pest: beneficial suppression follows active pests', () => {
  test('a single-guild release only suppresses a matching active pest', () => {
    const base: FarmState = buildStartingState(catalog);
    const clock = base.clock;
    const field = {
      ...base.fields[0]!,
      beneficials: [
        {
          id: 'BEN-TEST',
          beneficialId: 'lady_beetle',
          releasedYearIndex: clock.yearIndex,
          releasedDay: clock.day,
          untilDay: clock.day + 20,
        },
      ],
    };
    expect(isActiveBeneficialRelease(field.beneficials![0]!, clock)).toBe(true);
    const aphid = cropRelevantBeneficialSuppression(field, 'soybean', clock, [
      'soybean_aphid',
    ]);
    expect(aphid).toBeLessThan(1);
    const weeds = cropRelevantBeneficialSuppression(field, 'soybean', clock, [
      'waterhemp',
    ]);
    expect(weeds).toBe(1);
    expect(cropRelevantBeneficialSuppression(field, 'soybean', clock, [])).toBe(
      1,
    );
  });
});

describe('final pest: fresh-scouting economic gate', () => {
  const planted = (state: FarmState): FarmState => ({
    ...state,
    fields: state.fields.map((field) =>
      field.id === FIELD
        ? {
            ...field,
            cropStand: {
              ...field.cropStand,
              cropId: 'corn',
              stage: 'vegetative',
            },
          }
        : field,
    ) as FarmState['fields'],
  });

  test('no read and a stale read both demand a fresh scout', () => {
    const state = planted(buildStartingState(catalog));
    expect(sprayThresholdBlock(state, FIELD)?.code).toBe(
      'ENABLING_TOOL_REQUIRED',
    );
    expect(sprayThresholdBlock(state, FIELD)?.data).toMatchObject({
      code: SCOUT_REQUIRED,
      enablingTool: 'scout_field',
      freshnessDays: SPRAY_SCOUT_FRESHNESS_DAYS,
    });
    const stale: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              scoutingHistory: [
                {
                  id: 'SCOUT-OLD',
                  yearIndex: state.clock.yearIndex,
                  day: state.clock.day - SPRAY_SCOUT_FRESHNESS_DAYS - 1,
                  pressure: 0.9,
                  uncertainty: 0.1,
                  source: 'walk' as const,
                },
              ],
            }
          : field,
      ) as FarmState['fields'],
    };
    expect(sprayThresholdBlock(stale, FIELD)?.code).toBe(
      'ENABLING_TOOL_REQUIRED',
    );
  });

  test('a fresh non-pest scouting focus cannot veto an insecticide', () => {
    const state = planted(buildStartingState(catalog));
    const nonPestScouted: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              scoutingHistory: [
                {
                  id: 'SCOUT-NUTRIENT',
                  yearIndex: state.clock.yearIndex,
                  day: state.clock.day,
                  focus: 'nutrient' as const,
                  pressure: 0.1,
                  uncertainty: 0,
                  source: 'sensor' as const,
                  treatment: {
                    treat: false,
                    economicThreshold: 0.5,
                    currentPressure: 0.1,
                    profileId: 'scouting:nutrient',
                  },
                },
              ],
            }
          : field,
      ) as FarmState['fields'],
    };
    expect(
      sprayThresholdBlock(nonPestScouted, FIELD, 'insecticide-generic'),
    ).toMatchObject({
      code: 'ENABLING_TOOL_REQUIRED',
      data: { code: SCOUT_REQUIRED },
    });
  });
});
