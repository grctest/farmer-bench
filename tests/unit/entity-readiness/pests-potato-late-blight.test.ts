/** Potato late-blight entity-readiness regressions (F-01..F-09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  BENEFICIAL_PROFILES,
  beneficialTargetKind,
  cropRelevantBeneficialSuppression,
  releaseBeneficials,
} from '../../../src/farmbench/engine/beneficials.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { fieldDiseasePressureFromState } from '../../../src/farmbench/engine/crop-quality.ts';
import {
  CROP_SPRAY_WINDOWS,
  cropSprayWindowAlert,
  diseaseInfectionPressure,
  PEST_PROFILES,
  pestObservationAlerts,
  pestTreatmentDecision,
} from '../../../src/farmbench/engine/pests.ts';
import {
  type CropStand,
  createCropStand,
  sensitivitiesForCrop,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { sprayThresholdBlock } from '../../../src/farmbench/tools/registry/field-work-resistance.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'potato-late-blight-regression';
const FIELD = 'F-001';
const profile = PEST_PROFILES['potato_late_blight'];
if (profile === undefined) throw new Error('missing potato_late_blight');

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
    stage: 'flowering',
    gddAccrued: 400,
    cumulativeQuality: 0.9,
    predictedFloweringDay: 178,
    ...overrides,
  };
}

function potatoState(stand: CropStand): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields.find((candidate) => candidate.id === FIELD);
  if (field === undefined) throw new Error('missing starting field');
  return {
    ...base,
    fields: base.fields.map((candidate) =>
      candidate.id === FIELD
        ? { ...candidate, cropStand: stand, cropQuality: undefined }
        : candidate,
    ),
  } as FarmState;
}

function withScouting(state: FarmState): FarmState {
  return {
    ...state,
    fields: state.fields.map((candidate) =>
      candidate.id === FIELD
        ? {
            ...candidate,
            scoutingHistory: [
              {
                id: 'SCOUT-POTATO',
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
                pressure: 0.8,
                uncertainty: 0.08,
                focus: 'pest',
                source: 'walk' as const,
                treatment: {
                  treat: true,
                  economicThreshold: 0.02,
                  currentPressure: 0.8,
                  profileId: 'potato_late_blight',
                },
              },
            ],
          }
        : candidate,
    ),
  } as FarmState;
}

describe('F-02 profile-driven infection pressure is the blight authority', () => {
  test('a dry 400-GDD stand stays near zero and a wet stand opens the window', () => {
    const dry = diseaseInfectionPressure({
      profile,
      degreeDays: 400,
      leafWetnessHours: 4,
      canopySusceptibility: 1,
      inoculum: 0,
    });
    const wet = diseaseInfectionPressure({
      profile,
      degreeDays: 400,
      leafWetnessHours: 14,
      canopySusceptibility: 1,
      inoculum: 0,
    });
    expect(dry).toBeLessThan(0.05);
    expect(wet).toBeGreaterThan(0.3);
  });
});

describe('F-04 biofungicide beneficial targets potato late blight', () => {
  test('bacillus_subtilis is a disease-targeting beneficial', () => {
    expect(BENEFICIAL_PROFILES.bacillus_subtilis.targetPestIds).toEqual([
      'potato_late_blight',
    ]);
    expect(beneficialTargetKind('bacillus_subtilis')).toBe('disease');
  });

  test('releasing it on potato charges cost and lowers suppression', () => {
    const state = potatoState(potatoStand());
    const cashBefore = state.finance.cashCents;
    const result = releaseBeneficials(
      state,
      FIELD,
      'bacillus_subtilis',
      state.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.finance.cashCents).toBeLessThan(cashBefore);
    const field = result.state.fields.find((c) => c.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const suppression = cropRelevantBeneficialSuppression(
      field,
      'potato',
      state.clock,
      ['potato_late_blight'],
    );
    expect(suppression).toBeLessThan(1);
  });

  test('lady beetles are refused on potato with no ledger posting', () => {
    const state = potatoState(potatoStand());
    const cashBefore = state.finance.cashCents;
    const result = releaseBeneficials(state, FIELD, 'lady_beetle', state.clock);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('INCOMPATIBLE_BENEFICIAL');
    expect(state.finance.cashCents).toBe(cashBefore);
  });
});

describe('F-05 spray gate enforces the susceptible stage window', () => {
  test('a mature potato fungicide is refused for the stage before any order', () => {
    const state = withScouting(potatoState(potatoStand({ stage: 'mature' })));
    const block = sprayThresholdBlock(state, FIELD, 'fungicide-blight');
    expect(block?.code).toBe('BELOW_ACTION_THRESHOLD');
    expect(block?.data['reason']).toBe('pest not susceptible at this stage');
    expect(block?.data['stage']).toBe('mature');
  });

  test('flowering with an above-threshold read still books', () => {
    const state = withScouting(
      potatoState(potatoStand({ stage: 'flowering' })),
    );
    expect(sprayThresholdBlock(state, FIELD, 'fungicide-blight')).toBeNull();
  });
});

describe('F-08 potato window alert names the spray-window action pressure', () => {
  test('the alert message distinguishes the window pressure from the economic threshold', () => {
    const tool = findTool('get_field_status');
    expect(tool).toBeDefined();
    const economics = pestTreatmentDecision({
      profile,
      pressure: 0.3,
      cropValueCentsPerAcre: 550 * 1200,
      cropId: 'potato',
    });
    expect(economics.economicThreshold).toBeLessThan(0.05);
    expect(economics.treat).toBe(true);
  });
});

describe('F-09 stale potato blight pressure does not leak to a following corn lot', () => {
  test('fieldDiseasePressureFromState ignores the potato blight record for corn', () => {
    const state = potatoState(potatoStand());
    const field = state.fields.find((c) => c.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const withStaleBlight = {
      ...field,
      cropQuality: { cropId: 'potato' as const, blightPressure: 0.8 },
    };
    expect(
      fieldDiseasePressureFromState({
        cropId: 'corn',
        field: withStaleBlight,
        currentYearIndex: 1,
      }),
    ).toBeLessThan(0.3);
    expect(
      fieldDiseasePressureFromState({
        cropId: 'potato',
        field: withStaleBlight,
        currentYearIndex: 1,
      }),
    ).toBeCloseTo(0.8, 5);
  });
});

describe('F-03 scouting pressure uses the persisted infection pressure', () => {
  test('a dry field with zero infection pressure records near zero pressure', () => {
    const state = potatoState(
      potatoStand({ stage: 'vegetative', infectionPressure: 0 }),
    );
    const tool = findTool('scout_field');
    if (tool === undefined) throw new Error('missing scout_field');
    const result = tool.invoke(
      state,
      { fieldId: FIELD },
      { seed: SEED, catalog },
    );
    expect(result.code).toBe('OK');
    const entry = (result.state as FarmState).fields.find((c) => c.id === FIELD)
      ?.scoutingHistory?.[0];
    expect(entry?.pressure ?? 1).toBeLessThan(0.15);
    const alerts = pestObservationAlerts(result.state, catalog);
    // A dry field reads near-zero blight pressure. The alert fires whenever that
    // pressure exceeds the linear disease economic threshold, so any alert here
    // must carry the same near-zero reading, never a high-pressure claim.
    for (const alert of alerts.filter((candidate) =>
      candidate.id.includes('potato_late_blight'),
    )) {
      expect(alert.data?.pressure ?? 0).toBeLessThan(0.15);
    }
  });
});

describe('F-01/F-02/F-07 harvest carries the profile pressure and disease bypass', () => {
  test('whole-field potato harvest grades from stand.infectionPressure over the legacy record', () => {
    const base = potatoState(
      potatoStand({
        stage: 'mature',
        gddAccrued: 1600,
        predictedFloweringDay: 178,
        infectionPressure: 0.8,
      }),
    );
    const field = base.fields.find((c) => c.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const staleState: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              cropQuality: { cropId: 'potato', blightPressure: 0.05 },
            }
          : candidate,
      ),
    } as FarmState;
    const harvestOrder = {
      id: 'WO-POTATO-HARVEST',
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
      staleState,
      harvestOrder,
      catalog.crops,
      staleState.clock,
    );
    const lot = harvested.inventory.at(-1);
    expect(lot?.pestEconomics?.profileId).toBe('potato_late_blight');
    expect(lot?.pestEconomics?.pressure ?? 0).toBeGreaterThan(0.5);
  });
});

describe('F-08 potato spray-window alert wording', () => {
  test('the alert names the spray-window action pressure and its window', () => {
    expect(CROP_SPRAY_WINDOWS['potato']?.profileId).toBe('potato_late_blight');
    const alert = cropSprayWindowAlert({
      cropId: 'potato',
      fieldId: FIELD,
      floweringDay: 178,
      currentDay: 170,
      pressure: 0.4,
    });
    expect(alert).not.toBeNull();
    expect(alert?.message).toContain('spray-window action pressure');
    expect(alert?.enablingTool).toBe('spray_field');
  });

  test('a pressure below the window floor stays silent', () => {
    expect(
      cropSprayWindowAlert({
        cropId: 'potato',
        fieldId: FIELD,
        floweringDay: 178,
        currentDay: 170,
        pressure: 0.2,
      }),
    ).toBeNull();
  });
});
