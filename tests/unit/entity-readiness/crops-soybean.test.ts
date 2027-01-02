/** Acceptance regressions for the soybean entity-readiness findings (SB-01..07). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { findCropDefinition } from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  bloomSprayHiveRisk,
  pollinationFactor,
  requiredHivesPerAcre,
} from '../../../src/farmbench/engine/bees.ts';
import { CALIBRATED_DRYDOWN } from '../../../src/farmbench/engine/calibrated-weather.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { legumeNCreditForCrop } from '../../../src/farmbench/engine/crop-zones.ts';
import {
  cropNitrogenFixationFraction,
  cropNutrientRemovalKgHa,
} from '../../../src/farmbench/engine/nutrient-demand.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  createSoil,
  nitrogenStress,
} from '../../../src/farmbench/engine/soil.ts';
import {
  failedLotPriceCents,
  specialtyIdentityGates,
  specialtyProgrammePremiumCentsPerBu,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  CALIBRATED_PLANTING_WINDOWS,
  calibratedPlantingYieldFactor,
  FINAL_PLANTING_VOID_FACTOR,
  finalPlantingCoverage,
  ipBackedContractFactor,
  PLANTING_SLOPES,
} from '../../../src/farmbench/engine/timing-curves.ts';
import {
  findTool,
  toolAcceptsDryRun,
} from '../../../src/farmbench/tools/registry.ts';
import { applySprayLabelChecks } from '../../../src/farmbench/tools/work-order-label-checks.ts';

let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;
beforeAll(async () => {
  catalog = await loadCatalogBundle();
});
function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function matureFieldState(
  cropId: string,
  history: readonly { readonly cropId: string; readonly yearIndex: number }[],
  specialtyIdentity?: { readonly programmeId: string },
  fixedNitrogenKgHa?: number,
): FarmState {
  const fixture = requireCatalog();
  const base = buildStartingState(fixture);
  const field = base.fields[0];
  if (field === undefined) throw new Error('starting farm has no field');
  const stand = createCropStand({
    cropId,
    baseTempC: 10,
    upperTempC: 30,
    gddTarget: 1200,
    plantingDay: 140,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 70,
    yieldUnit: 'bu',
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 1150,
      harvestCostCentsPerUnit: 100,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
  const soil = {
    ...createSoil('loam'),
    nitrogenKgHa: 100,
    nitrateNitrogenKgHa: 100,
    ammoniumNitrogenKgHa: 0,
  };
  return {
    ...base,
    clock: { ...base.clock, day: 290 },
    fields: [
      {
        ...field,
        soil,
        fieldHistory: history,
        ...(specialtyIdentity === undefined ? {} : { specialtyIdentity }),
        cropStand: {
          ...stand,
          stage: 'mature' as const,
          cumulativeQuality: 0.9,
          biologicalYieldPerAcre: 60,
          ...(fixedNitrogenKgHa === undefined ? {} : { fixedNitrogenKgHa }),
        },
      },
    ],
  };
}

function harvestOrder(
  field: FarmState['fields'][number],
  cropId = 'soybean',
): WorkOrderState {
  return {
    id: 'WO-SOY-HARVEST',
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
    effectData: { kind: 'harvest_crop', cropId },
  };
}

function harvest(state: FarmState, cropId = 'soybean'): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return applyCropWorkOrderCompletion(
    state,
    harvestOrder(field, cropId),
    requireCatalog().crops,
    state.clock,
    requireCatalog().grainHandling,
  );
}

const TEST_VALUATION = {
  kind: 'annual' as const,
  referencePriceCentsPerUnit: 1150,
  harvestCostCentsPerUnit: 100,
  expectedCutsPerYear: 1,
  standLifeYears: 1,
  establishmentCostCentsPerAcre: 0,
};

// @lat: [[crops#Crops and soil#Nutrients and fertilizer]]
describe('SB-01 soybean legume N credit reaches the harvested field', () => {
  test('the rotation helper and catalog agree on 40 lb/ac and a harvest banks only the tracked fixed surplus', () => {
    const fixture = requireCatalog();
    const definition = findCropDefinition(fixture.crops, 'soybean');
    expect(definition?.nitrogen_credit_lb_ac).toBe(40);
    expect(legumeNCreditForCrop('soybean')).toBe(40);
    // A stand that never tracked fixation gets no flat minted credit.
    const noFixation = matureFieldState('soybean', []);
    const afterNoFixation = harvest(noFixation);
    expect(
      (afterNoFixation.fields[0]?.soil.nitrogenKgHa ?? 0) -
        (noFixation.fields[0]?.soil.nitrogenKgHa ?? 0),
    ).toBeLessThan(0);
    // A stand that fixed 200 kg/ha N banks the surplus over the harvest export.
    const fixed = matureFieldState('soybean', [], undefined, 200);
    const after = harvest(fixed);
    const soil = after.fields[0]?.soil;
    const lot = after.inventory.at(-1);
    const report = lot?.harvestReport as
      | {
          nitrogenCreditKgHa?: number;
          nitrogenCreditSource?: string;
          nutrientExportKgHa?: { nitrogenKgHa: number };
          harvestedYieldPerAcre?: number;
        }
      | undefined;
    const exportedN = report?.nutrientExportKgHa?.nitrogenKgHa ?? 0;
    expect(exportedN).toBe(0);
    const removal = cropNutrientRemovalKgHa({
      cropId: 'soybean',
      harvestedYieldPerAcre: report?.harvestedYieldPerAcre ?? 0,
      yieldUnit: 'bu',
    });
    const expectedCredit = 200 - (removal?.nitrogenKgHa ?? 0);
    expect(expectedCredit).toBeLessThan(200);
    expect(report?.nitrogenCreditKgHa).toBeCloseTo(expectedCredit, 2);
    expect(report?.nitrogenCreditSource).toBe('soybean');
    expect(
      (soil?.nitrogenKgHa ?? 0) - (fixed.fields[0]?.soil.nitrogenKgHa ?? 0),
    ).toBeCloseTo(expectedCredit, 2);
    expect(
      (soil?.nitrateNitrogenKgHa ?? 0) -
        (fixed.fields[0]?.soil.nitrateNitrogenKgHa ?? 0),
    ).toBeCloseTo(expectedCredit * 0.5, 2);
    expect(nitrogenStress(soil ?? createSoil('loam'), 200)).toBeLessThan(
      nitrogenStress(fixed.fields[0]?.soil ?? createSoil('loam'), 200),
    );
  });

  test('corn harvest, consecutive soybean and a replay never stack a credit', () => {
    const corn = matureFieldState('corn', []);
    const cornAfter = harvest(corn, 'corn');
    expect(
      (cornAfter.fields[0]?.soil.nitrogenKgHa ?? 0) -
        (corn.fields[0]?.soil.nitrogenKgHa ?? 0),
    ).toBeLessThan(40);
    const consecutive = matureFieldState('soybean', [
      { cropId: 'soybean', yearIndex: -1 },
    ]);
    const afterConsecutive = harvest(consecutive);
    expect(
      (afterConsecutive.fields[0]?.soil.nitrogenKgHa ?? 0) -
        (consecutive.fields[0]?.soil.nitrogenKgHa ?? 0),
    ).toBeLessThan(40);
    const once = harvest(matureFieldState('soybean', []));
    expect(() => harvest(once)).toThrow();
    expect(cropNitrogenFixationFraction('soybean')).toBeGreaterThan(0);
  });
});

// @lat: [[crops#Crops and soil#Planting timing and weather losses]]
describe('SB-02 settlement honors the catalog soybean planting window', () => {
  test('a Jun 1 plant inside the optimum keeps full fitness', () => {
    const window = CALIBRATED_PLANTING_WINDOWS.soybean;
    expect(window.optimalStartDay).toBe(140);
    expect(window.optimalEndDay).toBe(156);
    expect(PLANTING_SLOPES.soybean.optimalDay).toBe(148);
    expect(calibratedPlantingYieldFactor('soybean', 152)).toBe(1);
    expect(calibratedPlantingYieldFactor('soybean', 156)).toBe(1);
    expect(calibratedPlantingYieldFactor('soybean', 121)).toBe(1);
  });

  test('a Jul 1 plant still takes the late tier and voids coverage', () => {
    expect(calibratedPlantingYieldFactor('soybean', 157)).toBeCloseTo(0.996);
    expect(calibratedPlantingYieldFactor('soybean', 167)).toBeCloseTo(0.948);
    expect(calibratedPlantingYieldFactor('soybean', 182)).toBeCloseTo(0.768);
    expect(finalPlantingCoverage('soybean', 182)).toBe('void_uninsured');
    expect(FINAL_PLANTING_VOID_FACTOR).toBe(0.7);
  });
});

// @lat: [[catalog-loaders#Catalog loaders#Calendar, crops, varieties]]
describe('SB-03 crop guide publishes soybean-specific reference economics', () => {
  test('the guide exposes window, ceiling, price, pollination and programmes', () => {
    const fixture = requireCatalog();
    const tool = findTool('get_crop_guide');
    if (tool === undefined) throw new Error('get_crop_guide missing');
    const state = buildStartingState(fixture);
    const result = tool.invoke(
      state,
      { crop: 'soybean' },
      { catalog: fixture },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      window: {
        planting: { start: { month: number; day: number } };
        optimal: { start: { month: number; day: number } };
      } | null;
      catalog: {
        yieldCeiling: { quantity: number } | null;
        basePriceCentsPerUnit: number | null;
        pollinationEffect: string | null;
        nitrogenCreditLbAc: number | null;
        flags: readonly string[];
        varieties: readonly { id: string }[];
        specialtyProgrammes: readonly {
          programmeId: string;
          premiumCentsPerBu: number;
        }[];
      } | null;
    };
    expect(data.window?.planting.start).toEqual({ month: 5, day: 10 });
    expect(data.window?.optimal.start).toEqual({ month: 5, day: 20 });
    expect(data.catalog?.yieldCeiling?.quantity).toBe(70);
    expect(data.catalog?.basePriceCentsPerUnit).toBe(1150);
    expect(data.catalog?.pollinationEffect).toBe('light');
    expect(data.catalog?.nitrogenCreditLbAc).toBe(40);
    expect(data.catalog?.flags).toContain('pollination_dependent');
    expect(data.catalog?.varieties.map((variety) => variety.id)).toEqual(
      expect.arrayContaining([
        'soybean-2.0mg',
        'soybean-2.8mg',
        'soybean_early_group_1',
      ]),
    );
    expect(data.catalog?.varieties).toHaveLength(3);
    expect(data.catalog?.specialtyProgrammes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          programmeId: 'high_oleic_soybean',
          premiumCentsPerBu: 75,
        }),
      ]),
    );
  });

  test('an unknown crop has no catalog detail and the default stays corn', () => {
    const fixture = requireCatalog();
    const tool = findTool('get_crop_guide');
    if (tool === undefined) throw new Error('get_crop_guide missing');
    const state = buildStartingState(fixture);
    const unknown = tool.invoke(
      state,
      { crop: 'not_a_crop' },
      { catalog: fixture },
    );
    expect(unknown.code).toBe('OK');
    expect((unknown.data as { catalog: unknown }).catalog).toBeNull();
    const fallback = tool.invoke(state, {}, { catalog: fixture });
    expect(fallback.code).toBe('OK');
    expect((fallback.data as { crop: string }).crop).toBe('corn');
  });
});

// @lat: [[crops#Crops and soil#Crop development]]
describe('SB-04 light pollination dependence is observable and advisory', () => {
  test('zero hives show the shortfall and a placed hive removes it', () => {
    const fixture = requireCatalog();
    expect(requiredHivesPerAcre('soybean')).toBe(0.25);
    const bare = pollinationFactor({
      cropId: 'soybean',
      effectiveHives: 0,
      acres: 1,
      forageWeather: 1,
    });
    const served = pollinationFactor({
      cropId: 'soybean',
      effectiveHives: 0.25,
      acres: 1,
      forageWeather: 1,
    });
    expect(bare).toBeCloseTo(0.9625, 6);
    expect(served).toBeCloseTo(1.0375, 6);
    const base = buildStartingState(fixture);
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field');
    const stand = createCropStand({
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
      valuation: TEST_VALUATION,
    });
    const state: FarmState = {
      ...base,
      fields: [
        {
          ...field,
          cropStand: {
            ...stand,
            stage: 'flowering',
            qualityHistory: [
              ...stand.qualityHistory,
              {
                day: base.clock.day,
                yearIndex: base.clock.yearIndex,
                tickCount: 1,
                waterQuality: 1,
                nutrientQuality: 1,
                thermalQuality: 1,
                pestQuality: 1,
                physicalQuality: 1,
                managementQuality: 1,
                dailyQuality: 1,
                pollinationFactor: bare,
              },
            ],
          },
        },
      ],
    };
    const observed = buildObservation(state).fields[0] as {
      pollination?: {
        factor: number;
        shortfallPct: number;
        requiredHivesPerAcre: number;
        enablingTool: string;
      };
    };
    expect(observed.pollination?.factor).toBeCloseTo(0.9625, 4);
    expect(observed.pollination?.shortfallPct).toBeGreaterThanOrEqual(3.7);
    expect(observed.pollination?.shortfallPct).toBeLessThanOrEqual(3.8);
    expect(observed.pollination?.requiredHivesPerAcre).toBe(0.25);
    expect(observed.pollination?.enablingTool).toBe('manage_bees');
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('get_field_status missing');
    const status = tool.invoke(state, {}, { catalog: fixture });
    const row = (status.data as { fields: readonly Record<string, unknown>[] })
      .fields[0];
    expect(row?.['pollination']).toBeDefined();
  });

  test('non-pollination crops stay quiet and a no-hive bloom spray is not blocked', () => {
    expect(
      bloomSprayHiveRisk({
        cropId: 'soybean',
        effectiveHives: 0,
        sprayedAtBloom: true,
      }),
    ).toBe(false);
    expect(
      bloomSprayHiveRisk({
        cropId: 'corn',
        effectiveHives: 4,
        sprayedAtBloom: true,
      }),
    ).toBe(false);
    expect(
      bloomSprayHiveRisk({
        cropId: 'soybean',
        effectiveHives: 1,
        sprayedAtBloom: true,
      }),
    ).toBe(true);
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field');
    const stand = createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1425,
      plantingDay: 120,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
      valuation: TEST_VALUATION,
    });
    const state: FarmState = {
      ...base,
      fields: [{ ...field, cropStand: { ...stand, stage: 'flowering' } }],
    };
    expect(
      (buildObservation(state).fields[0] as { pollination?: unknown })
        .pollination,
    ).toBeUndefined();
    const checks = applySprayLabelChecks({
      state,
      field: state.fields[0] ?? field,
      productId: 'insecticide_generic',
      rateLPerAcre: 1,
      seed: 'soybean-test',
      operatorId: '',
    });
    expect(
      checks.warnings.some((warning) =>
        warning.startsWith('POLLINATOR_ADJACENCY'),
      ),
    ).toBe(false);
  });
});

// @lat: [[enterprise-economics#Enterprise economics#Chains and sale paths]]
describe('SB-05 IP-backed soybean fallback and identity gates', () => {
  test('an uncontracted high-oleic lot takes 0.8; a signed one does not', () => {
    expect(ipBackedContractFactor('soybean', 'high_oleic_soybean', false)).toBe(
      0.8,
    );
    expect(ipBackedContractFactor('soybean', 'high_oleic_soybean', true)).toBe(
      1,
    );
    expect(specialtyProgrammePremiumCentsPerBu('high_oleic_soybean')).toBe(75);
    expect(failedLotPriceCents(1150)).toBe(1110);
  });

  test('commodity beans and caller labels cannot bypass persisted gates', () => {
    expect(ipBackedContractFactor('soybean', undefined, false)).toBe(1);
    expect(ipBackedContractFactor('corn', 'ip_soybean', false)).toBe(1);
    const conforming = specialtyIdentityGates('high_oleic_soybean', {
      programmeId: 'high_oleic_soybean',
      approvedSkuId: 'seed-soybean',
      isolationDistanceM: 100,
      isolationRequiredM: 50,
      cleanoutHoursLogged: 4,
      cleanoutHoursRequired: 2,
      offTypePct: 0.01,
      refugeAcres: 25,
      refugeTotalAcres: 100,
      stewardshipAuditPassed: true,
    });
    expect(conforming.allMet).toBe(true);
    const failed = specialtyIdentityGates('high_oleic_soybean', {
      programmeId: 'high_oleic_soybean',
      offTypePct: 0.1,
    });
    expect(failed.offType).toBe(false);
    expect(failed.allMet).toBe(false);
  });
});

// @lat: [[crop-operations#Crop operations#Valuation and moisture]]
describe('SB-06 soybean harvest-moisture bands agree', () => {
  test('the calibrated typical band matches the agent-facing grain profile', () => {
    const fixture = requireCatalog();
    const profile = fixture.grainHandling.profiles.find(
      (candidate) => candidate.crop_id === 'soybean',
    );
    if (profile === undefined)
      throw new Error('soybean handling profile missing');
    expect(
      Number(CALIBRATED_DRYDOWN.soybean.typicalHarvestMoisturePct.min),
    ).toBe(Number(profile.typical_harvest_moisture_pct.min));
    expect(
      Number(CALIBRATED_DRYDOWN.soybean.typicalHarvestMoisturePct.max),
    ).toBe(Number(profile.typical_harvest_moisture_pct.max));
    expect(CALIBRATED_DRYDOWN.soybean.shatterThresholdMoisturePct).toBe(11);
  });

  test('the 18% severe gate is unchanged', () => {
    const profile = requireCatalog().grainHandling.profiles.find(
      (candidate) => candidate.crop_id === 'soybean',
    );
    expect(profile?.elevator_severe_moisture_pct).toBe(18);
  });
});

// @lat: [[tool-domains#Tool domains#Dry run]]
describe('SB-07 dry-run domains and the pod-fill alias', () => {
  test('the guide names both stage labels', () => {
    const fixture = requireCatalog();
    const tool = findTool('get_crop_guide');
    if (tool === undefined) throw new Error('get_crop_guide missing');
    const state = buildStartingState(fixture);
    const result = tool.invoke(
      state,
      { crop: 'soybean' },
      { catalog: fixture },
    );
    const bulletin = (
      result.data as {
        bulletin: { stages: readonly string[]; stageAliases?: string };
      }
    ).bulletin;
    expect(bulletin.stages).toContain('grain_fill');
    expect(bulletin.stageAliases).toContain('pod fill');
    expect(bulletin.stageAliases).toContain('grain_fill');
  });

  test('field_work previews but observe reads reject dry_run', () => {
    expect(toolAcceptsDryRun('spray_field')).toBe(true);
    expect(toolAcceptsDryRun('get_field_status')).toBe(false);
  });
});
