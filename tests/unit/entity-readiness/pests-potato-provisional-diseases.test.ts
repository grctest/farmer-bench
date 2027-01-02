/** Potato PVY and blackleg provisional-profile entity-readiness regressions. */
import { describe, expect, test } from 'bun:test';
import { evidenceStatusFor } from '../../../src/farmbench/catalog/evidence-status.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PROVISIONAL_REGISTER } from '../../../src/farmbench/catalog/provisional.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import {
  PEST_PROFILES,
  pestDailyGrowth,
  pestObservationAlerts,
  profileForCropState,
  treatmentProfileForGuild,
} from '../../../src/farmbench/engine/pests.ts';
import {
  type CropStand,
  createCropStand,
  sensitivitiesForCrop,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { pestEpidemiologyAdvice } from '../../../src/farmbench/tools/registry/field-work-advisory.ts';

const catalog = await loadCatalogBundle();
const SEED = 'potato-provisional-regression';
const FIELD = 'F-001';

function potatoStand(overrides: Partial<CropStand> = {}): CropStand {
  return {
    ...createCropStand({
      cropId: 'potato',
      baseTempC: 7.2,
      gddTarget: 1600,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 550,
      yieldUnit: 'cwt',
      sensitivities: sensitivitiesForCrop('potato'),
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 1200,
        harvestCostCentsPerUnit: 0,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'emergence',
    gddAccrued: 400,
    cumulativeQuality: 0.95,
    predictedFloweringDay: 178,
    ...overrides,
  };
}

function potatoState(stand: CropStand): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    fields: base.fields.map((candidate) =>
      candidate.id === FIELD
        ? { ...candidate, cropStand: stand, cropQuality: undefined }
        : candidate,
    ),
  } as FarmState;
}

function withScout(
  state: FarmState,
  profileId: string,
  pressure: number,
): FarmState {
  return {
    ...state,
    fields: state.fields.map((candidate) =>
      candidate.id === FIELD
        ? {
            ...candidate,
            scoutingHistory: [
              {
                id: 'SCOUT-POTATO-PROV',
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
                pressure,
                uncertainty: 0.08,
                focus: 'pest' as const,
                source: 'visit' as const,
                treatment: {
                  treat: true,
                  economicThreshold: 0.035,
                  currentPressure: pressure,
                  profileId,
                },
              },
            ],
          }
        : candidate,
    ),
  } as FarmState;
}

describe('F-02 provisional potato profiles are deterministically ranked by weather', () => {
  test('blackleg wins at 360 DD / 14 h wetness, PVY at 420 DD', () => {
    const blackleg = profileForCropState(
      'potato',
      { weeds: 0, insects: 0, disease: 0.6 },
      {
        stage: 'emergence',
        includeProvisional: true,
        degreeDays: 360,
        leafWetnessHours: 14,
      },
    );
    expect(blackleg?.id).toBe('potato_blackleg');
    const pvy = profileForCropState(
      'potato',
      { weeds: 0, insects: 0, disease: 0.6 },
      {
        stage: 'emergence',
        includeProvisional: true,
        degreeDays: 420,
        leafWetnessHours: 14,
      },
    );
    expect(pvy?.id).toBe('potato_pvy');
  });

  test('without provisional opt-in, early potato disease is undefined', () => {
    expect(
      profileForCropState(
        'potato',
        { weeds: 0, insects: 0, disease: 0.6 },
        { stage: 'emergence' },
      ),
    ).toBeUndefined();
  });
});

describe('F-03 treatment pricing uses the settled provisional profile', () => {
  test('potato_pvy prices a fungicide pass at 3800/acre', () => {
    const profile = treatmentProfileForGuild({
      cropId: 'potato',
      guild: 'disease',
      stage: 'emergence',
      settledProfileId: 'potato_pvy',
    });
    expect(profile?.id).toBe('potato_pvy');
    expect(profile?.treatmentCostCentsPerAcre).toBe(3800);
  });

  test('without a provisional settled id the fallback remains late blight', () => {
    const profile = treatmentProfileForGuild({
      cropId: 'potato',
      guild: 'disease',
      stage: 'flowering',
    });
    expect(profile?.id).toBe('potato_late_blight');
    expect(profile?.treatmentCostCentsPerAcre).toBe(4200);
  });
});

describe('F-04 observation alerts fire for scouted provisional profiles', () => {
  test('above-threshold PVY scout produces a disclosed spray alert', () => {
    const state = withScout(
      potatoState(potatoStand({ stage: 'emergence' })),
      'potato_pvy',
      0.8,
    );
    const alerts = pestObservationAlerts(state, catalog);
    const alert = alerts.find(
      (candidate) => candidate.id === `pest:threshold:${FIELD}:potato_pvy`,
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('spray_field');
    expect(alert?.provisional).toBe(true);
    expect(alert?.label).toBe('provisional-advisory');
  });

  test('below-threshold scout emits no PVY alert', () => {
    const state = withScout(
      potatoState(potatoStand({ stage: 'emergence' })),
      'potato_pvy',
      0.001,
    );
    const alerts = pestObservationAlerts(state, catalog);
    expect(
      alerts.some((candidate) => candidate.id.includes('potato_pvy')),
    ).toBe(false);
  });
});

describe('F-05/F-06 scouting epidemiology discloses provisional stage and tool', () => {
  const profile = PEST_PROFILES['potato_pvy'];
  const cornRootworm = PEST_PROFILES['corn_rootworm'];
  if (profile === undefined || cornRootworm === undefined) {
    throw new Error('missing profile fixtures');
  }
  const weather = {
    day: 120,
    tMinC: 12,
    tMaxC: 24,
    precipMm: 10,
    relativeHumidityPct: 80,
    windMs: 2,
    windDirectionDeg: 180,
    solarMj: 15,
    et0Mm: 3,
  } as never;

  test('PVY at emergence carries provisional disclosure and stage window', () => {
    const advice = pestEpidemiologyAdvice({
      profile,
      fieldId: FIELD,
      cropId: 'potato',
      stand: { stage: 'emergence', gddAccrued: 300, infectionPressure: 0.8 },
      weather,
      quality: 0.2,
      catalog,
    });
    expect(advice.provisional).toBe(true);
    expect(advice.label).toBe('provisional-advisory');
    expect(advice.susceptibleStages).toEqual(['emergence', 'vegetative']);
    expect(advice.stageEligible).toBe(true);
    expect(advice.enablingTool).toBe('spray_field');
  });

  test('PVY at flowering reports stage ineligible', () => {
    const advice = pestEpidemiologyAdvice({
      profile,
      fieldId: FIELD,
      cropId: 'potato',
      stand: { stage: 'flowering', gddAccrued: 800, infectionPressure: 0.8 },
      weather,
      quality: 0.2,
      catalog,
    });
    expect(advice.stageEligible).toBe(false);
    expect(advice.enablingTool).toBe('scout_field');
  });

  test('a non-provisional profile has no provisional key', () => {
    const advice = pestEpidemiologyAdvice({
      profile: cornRootworm,
      fieldId: FIELD,
      cropId: 'corn',
      stand: { stage: 'emergence', gddAccrued: 300 },
      weather,
      quality: 0.9,
      catalog,
    });
    expect('provisional' in advice).toBe(false);
  });
});

describe('F-01 harvest settles a provisional disease loss', () => {
  function harvestWith(
    infectionPressure: number,
    settledProfileId: string | undefined,
  ): number {
    const base = potatoState(
      potatoStand({
        stage: 'mature',
        gddAccrued: 1600,
        predictedFloweringDay: 178,
        infectionPressure,
      }),
    );
    const state: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              cropQuality:
                settledProfileId === undefined
                  ? undefined
                  : {
                      cropId: 'potato' as const,
                      settledPestProfileId: settledProfileId,
                      settledPestPressure: infectionPressure,
                    },
            }
          : candidate,
      ),
    } as FarmState;
    const field = state.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const harvestOrder = {
      id: 'WO-POTATO-PROV-HARVEST',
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
      effectData: { kind: 'harvest_crop', cropId: 'potato' },
    } as never;
    const harvested = applyCropWorkOrderCompletion(
      state,
      harvestOrder,
      catalog.crops,
      state.clock,
    );
    const lot = harvested.inventory.at(-1);
    if (lot === undefined) throw new Error('missing harvest lot');
    return { value: lot.valueCents, profileId: lot.pestEconomics?.profileId };
  }

  test('PVY pressure lowers the lot value versus a clean stand', () => {
    const clean = harvestWith(0, undefined);
    const infected = harvestWith(0.8, 'potato_pvy');
    expect(infected.profileId).toBe('potato_pvy');
    expect(infected.value).toBeLessThan(clean.value);
  });

  test('a zero-pressure provisional stamp does not create phantom loss', () => {
    const clean = harvestWith(0, undefined);
    const zeroPressure = harvestWith(0, 'potato_pvy');
    expect(zeroPressure.profileId).toBeUndefined();
    expect(zeroPressure.value).toBe(clean.value);
  });
});

describe('F-07 pestDailyGrowth is a live advisory helper', () => {
  const profile = PEST_PROFILES['potato_pvy'];
  if (profile === undefined) throw new Error('missing profile fixture');

  test('returns zero outside the susceptible stage and a bounded growth inside', () => {
    const dormant = pestDailyGrowth({
      profile,
      tMinC: 14,
      tMaxC: 26,
      precipMm: 10,
      susceptibleStage: false,
    });
    expect(dormant).toBe(0);
    const growing = pestDailyGrowth({
      profile,
      tMinC: 14,
      tMaxC: 26,
      precipMm: 10,
      susceptibleStage: true,
      daysPlanted: 30,
    });
    expect(growing).toBeGreaterThan(0);
    expect(growing).toBeLessThanOrEqual(0.4);
  });
});

describe('F-08 provisional pest profiles are registered', () => {
  test('both provisional potato profiles have register rows and status', () => {
    expect(
      PROVISIONAL_REGISTER.some((row) => row.constantId === 'pest:potato_pvy'),
    ).toBe(true);
    expect(
      PROVISIONAL_REGISTER.some(
        (row) => row.constantId === 'pest:potato_blackleg',
      ),
    ).toBe(true);
    expect(evidenceStatusFor('pest:potato_pvy')).toBe('provisional');
    expect(evidenceStatusFor('pest:potato_blackleg')).toBe('provisional');
  });
});
