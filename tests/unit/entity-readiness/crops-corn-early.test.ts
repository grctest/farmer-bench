/** Acceptance regressions for the corn_early readiness fixes CE-01..CE-09. */
import { beforeAll, describe, expect, test } from 'bun:test';
import { cropCalendarWindow } from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { varietiesForCropFromCatalog } from '../../../src/farmbench/catalog/varieties.ts';
import { RMA_CROP_PROFILES } from '../../../src/farmbench/engine/calibrated-finance.ts';
import {
  applyCropWorkOrderCompletion,
  resolveVarietyTraits,
} from '../../../src/farmbench/engine/crop-completion.ts';
import {
  grainTestWeightBand,
  specialtyCropEconomicsBand,
} from '../../../src/farmbench/engine/crop-quality.ts';
import {
  createCropStand,
  frostEscapeProjectionFor,
  sensitivitiesForCrop,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  isApprovedSeedSku,
  seedSkuGateMet,
  specialtyIdentityGates,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  finalPlantingCoverage,
  finalPlantingDayForCrop,
} from '../../../src/farmbench/engine/timing-curves.ts';
import {
  rankVarietiesCanonical,
  varietiesForCrop,
} from '../../../src/farmbench/engine/varieties.ts';
import { predictedHarvestMoistureFor } from '../../../src/farmbench/tools/registry/w3-read-tools.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { outsideCatalogWindowWarning } from '../../../src/farmbench/tools/work-order-planning.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#crops-corn-early]]
type Catalog = Awaited<ReturnType<typeof loadCatalogBundle>>;
let catalog: Catalog | undefined;
beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function fixture(): Catalog {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry;
}

function withStand(
  state: FarmState,
  cropId: string,
  gddTarget: number,
  plantingDay = 105,
): { state: FarmState; field: FarmState['fields'][number] } {
  const base = state.fields[0];
  if (base === undefined) throw new Error('no field');
  const field = {
    ...base,
    cropStand: createCropStand({
      cropId,
      baseTempC: 10,
      upperTempC: 30,
      gddTarget,
      plantingDay,
      plantingYear: state.clock.yearIndex,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 195,
      yieldUnit: 'bu',
    }),
  };
  return {
    state: { ...state, fields: [field, ...state.fields.slice(1)] },
    field,
  };
}

function plantOrder(
  field: FarmState['fields'][number],
  cropId: string,
  extra: Record<string, unknown> = {},
): WorkOrderState {
  return {
    id: `WO-CE-${cropId}`,
    operation: 'plant',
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
    effectData: {
      kind: 'plant_crop',
      cropId,
      seedUnits: 33_500 * field.acres,
      seedUnit: 'seeds/ac',
      populationFactor: 1,
      ...extra,
    },
  };
}

describe('CE-01 early-corn variety traits reach settlement', () => {
  test('the early SKU resolves its 55% disease, 96% yield and 1150 GDD traits', () => {
    const traits = resolveVarietyTraits('corn_early_95rm', 'corn_early');
    expect(traits?.diseaseResistance).toBeCloseTo(0.55, 6);
    expect(traits?.yieldPotentialFactor).toBeCloseTo(0.96, 6);
    expect(traits?.coldTolerance).toBeGreaterThan(0.5);
    const engine = varietiesForCrop('corn_early').find(
      (variety) => variety.id === 'corn_early_95rm',
    );
    expect(engine?.diseaseResistance).toBeCloseTo(0.55, 6);
    expect(engine?.gddToMaturity).toBe(1150);
  });

  test('planted sensitivities and GDD target carry the variety, not a neutral stand', () => {
    const bundle = fixture();
    const base = buildStartingState(bundle);
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field');
    const clock = { ...base.clock, day: 105 };
    const planted = applyCropWorkOrderCompletion(
      { ...base, clock },
      plantOrder(field, 'corn_early', {
        varietyId: 'corn_early_95rm',
        varietyYieldFactor: 0.96,
        varietyGddTarget: 1150,
      }),
      bundle.crops,
      clock,
      bundle.grainHandling,
    );
    const stand = planted.fields[0]?.cropStand;
    const neutral = applyCropWorkOrderCompletion(
      { ...base, clock },
      plantOrder(field, 'corn_early'),
      bundle.crops,
      clock,
      bundle.grainHandling,
    ).fields[0]?.cropStand;
    expect(stand?.gddTarget).toBe(1150);
    expect(stand?.sensitivities[3]).toBeLessThan(
      sensitivitiesForCrop('corn_early')[3],
    );
    expect(stand?.sensitivities[3]).toBeLessThan(
      neutral?.sensitivities[3] ?? 0,
    );
    expect(neutral?.gddTarget).toBe(1250);
  });

  test('a wrong-crop SKU, missing variety and the corn alias stay unchanged', () => {
    expect(
      resolveVarietyTraits('soybean_early_group_1', 'corn_early'),
    ).toBeUndefined();
    expect(resolveVarietyTraits(undefined, 'corn_early')).toBeUndefined();
    expect(
      resolveVarietyTraits('corn_early_95rm', 'corn')?.diseaseResistance,
    ).toBeCloseTo(0.55, 6);
  });
});

describe('CE-02 ip_corn SKU normalization', () => {
  test('a naturally sourced early-corn seed lot passes the approved-SKU gate', () => {
    expect(isApprovedSeedSku('ip_corn', 'seed-corn_early')).toBe(true);
    expect(seedSkuGateMet('ip_corn', 'seed-corn_early::corn_early_95rm')).toBe(
      true,
    );
    const gates = specialtyIdentityGates('ip_corn', {
      approvedSkuId: 'seed-corn_early::corn_early_95rm',
      stewardshipAuditPassed: true,
      isolationDistanceM: 60,
      isolationRequiredM: 50,
      cleanoutHoursLogged: 4,
      cleanoutHoursRequired: 2,
      offTypePct: 0.01,
    });
    expect(gates.approvedSku).toBe(true);
    expect(gates.allMet).toBe(true);
  });

  test('off-type, cleanout and soybean lots still fail the identity gates', () => {
    const base = {
      approvedSkuId: 'seed-corn_early::corn_early_95rm',
      stewardshipAuditPassed: true,
      isolationDistanceM: 60,
      isolationRequiredM: 50,
      offTypePct: 0.01,
    };
    expect(
      specialtyIdentityGates('ip_corn', {
        ...base,
        offTypePct: 0.05,
        cleanoutHoursLogged: 2,
        cleanoutHoursRequired: 2,
      }).allMet,
    ).toBe(false);
    expect(
      specialtyIdentityGates('ip_corn', {
        ...base,
        cleanoutHoursLogged: 0,
        cleanoutHoursRequired: 2,
      }).cleanout,
    ).toBe(false);
    expect(isApprovedSeedSku('ip_corn', 'seed-soybean')).toBe(false);
    expect(
      specialtyIdentityGates('ip_corn', {
        ...base,
        approvedSkuId: 'seed-soybean',
        cleanoutHoursLogged: 2,
        cleanoutHoursRequired: 2,
      }).approvedSku,
    ).toBe(false);
    const { approvedSkuId: _unused, ...withoutSku } = base;
    expect(
      specialtyIdentityGates('ip_corn', {
        ...withoutSku,
        cleanoutHoursLogged: 2,
        cleanoutHoursRequired: 2,
      }).approvedSku,
    ).toBe(false);
  });
});

describe('CE-03 seven-day harvest-moisture forecast', () => {
  test('corn_early inherits the corn profile and publishes a forecast', () => {
    const bundle = fixture();
    const { state, field } = withStand(
      buildStartingState(bundle),
      'corn_early',
      1250,
    );
    const forecast = predictedHarvestMoistureFor(state, field, {
      catalog: bundle,
      seed: 'ce-moisture',
    });
    expect(forecast).not.toBeNull();
    expect(forecast?.enablingTool).toBe('harvest_field');
    expect(forecast?.pct).toBeGreaterThan(0);
    expect(forecast?.horizonDays).toBe(7);
    const status = tool('get_field_status').invoke(
      state,
      { fieldId: field.id },
      { catalog: bundle, seed: 'ce-moisture' },
    );
    const row = (status.data as { fields: readonly Record<string, unknown>[] })
      .fields[0];
    expect(row?.['predictedHarvestMoisture']).toBeDefined();
  });

  test('uncovered crops stay null and full-season corn is unchanged', () => {
    const bundle = fixture();
    const base = buildStartingState(bundle);
    for (const cropId of ['cover_mix', 'potato']) {
      const { state, field } = withStand(base, cropId, 1000);
      expect(
        predictedHarvestMoistureFor(state, field, {
          catalog: bundle,
          seed: 'ce-moisture',
        }),
      ).toBeNull();
    }
    const corn = withStand(base, 'corn', 1425);
    expect(
      predictedHarvestMoistureFor(corn.state, corn.field, {
        catalog: bundle,
        seed: 'ce-moisture',
      }),
    ).not.toBeNull();
  });
});

describe('CE-04 RMA coverage and prevented-planting authority', () => {
  test('corn_early is insurable with a 155 final-planting day and derived APH', () => {
    const profile = RMA_CROP_PROFILES.corn_early;
    expect(profile.finalPlantingDay).toBe(155);
    expect(profile.aphBuPerAcre).toBeCloseTo(195 * 0.96, 6);
    expect(profile.preventedPlantingFactor).toBeCloseTo(0.55, 6);
    expect(finalPlantingDayForCrop('corn_early')).toBe(155);
    const bundle = fixture();
    const state = buildStartingState(bundle);
    const earlyDay = { ...state.clock, day: 50 };
    const enrolled = tool('enroll_insurance').invoke(
      { ...state, clock: earlyDay },
      { crop: 'corn_early', coverageLevel: 0.8, insuredAcres: 40 },
      { catalog: bundle },
    );
    expect(enrolled.code).toBe('OK');
    const policy = enrolled.data as {
      cropId: string;
      finalPlantingDay: number;
      aph: number;
    };
    expect(policy.cropId).toBe('corn_early');
    expect(policy.finalPlantingDay).toBe(155);
    expect(policy.aph).toBeCloseTo(187.2, 6);
  });

  test('late planting still voids coverage and the sales deadline still binds', () => {
    expect(finalPlantingCoverage('corn_early', 155)).toBe('covered');
    expect(finalPlantingCoverage('corn_early', 156)).toBe('void_uninsured');
    expect(finalPlantingCoverage('corn_early', 156, true)).toBe('covered');
    const bundle = fixture();
    const state = buildStartingState(bundle);
    const late = tool('enroll_insurance').invoke(
      { ...state, clock: { ...state.clock, day: 90 } },
      { crop: 'corn_early', coverageLevel: 0.8, insuredAcres: 40 },
      { catalog: bundle },
    );
    expect(late.code).toBe('DEADLINE_PASSED');
    expect(
      tool('enroll_insurance').invoke(
        state,
        { crop: 'not_a_crop', coverageLevel: 0.8, insuredAcres: 1 },
        { catalog: bundle },
      ).code,
    ).toBe('UNSUPPORTED_CROP');
  });
});

describe('CE-05 early-corn SKU discovery', () => {
  test('the catalog and engine rankers expose corn_early_95rm', () => {
    const bundle = fixture();
    expect(
      varietiesForCropFromCatalog(bundle.varieties, 'corn_early').some(
        (variety) => variety.id === 'corn_early_95rm',
      ),
    ).toBe(true);
    expect(
      varietiesForCropFromCatalog(bundle.varieties, 'corn_early').some(
        (variety) => variety.id === 'corn_full_110rm',
      ),
    ).toBe(false);
    const ranked = rankVarietiesCanonical({
      cropId: 'corn_early',
      catalog: bundle.varieties,
      seed: 'ce-rank',
      day: 105,
    });
    const early = ranked.find((entry) => entry.id === 'corn_early_95rm');
    expect(early).toBeDefined();
    expect(early?.expectedYieldFactor).toBeGreaterThan(0.8);
    expect(
      rankVarietiesCanonical({
        cropId: 'unknown_crop',
        catalog: bundle.varieties,
      }),
    ).toEqual([]);
  });

  test('a full-season corn variety is still rejected for early corn', () => {
    const bundle = fixture();
    const state = buildStartingState(bundle);
    const field = state.fields[0];
    if (field === undefined) throw new Error('no field');
    const result = tool('plant_field').invoke(
      state,
      {
        fieldId: field.id,
        crop: 'corn_early',
        seed_units: 33_500 * field.acres,
        variety: 'corn-105rm',
      },
      { catalog: bundle, seed: 'ce-rank' },
    );
    expect(result.code).toBe('UNKNOWN_VARIETY');
    const data = result.data as { available: readonly string[] };
    expect(data.available).toContain('corn_early_95rm');
  });
});

describe('CE-06 quantified frost escape', () => {
  test('the short-season hybrid escapes a frost that catches full-season corn', () => {
    const early = frostEscapeProjectionFor({
      plantingDay: 105,
      gddTarget: 1250,
      frostDay: 215,
    });
    const full = frostEscapeProjectionFor({
      plantingDay: 105,
      gddTarget: 1425,
      frostDay: 215,
    });
    expect(early.predictedMaturityDay).toBe(209);
    expect(full.predictedMaturityDay).toBe(224);
    expect(early.frostEscapeMarginDays).toBeGreaterThan(0);
    expect(full.frostEscapeMarginDays).toBeLessThan(0);
    expect(full.frostRisk).toBe(true);
  });

  test('late planting is risky, a local frost pocket shifts the margin, maturity is exempt', () => {
    const late = frostEscapeProjectionFor({
      plantingDay: 155,
      gddTarget: 1250,
      frostDay: 215,
    });
    expect(late.frostRisk).toBe(true);
    const pocket = frostEscapeProjectionFor({
      plantingDay: 105,
      gddTarget: 1250,
      frostDay: 215,
      frostPocketOffsetC: 2,
    });
    expect(pocket.frostEscapeMarginDays).toBeLessThan(
      frostEscapeProjectionFor({
        plantingDay: 105,
        gddTarget: 1250,
        frostDay: 215,
      }).frostEscapeMarginDays,
    );
    const mature = frostEscapeProjectionFor({
      plantingDay: 155,
      gddTarget: 1250,
      frostDay: 215,
      mature: true,
    });
    expect(mature.frostRisk).toBe(false);
  });

  test('get_field_status publishes maturity and margin', () => {
    const bundle = fixture();
    const { state, field } = withStand(
      buildStartingState(bundle),
      'corn_early',
      1250,
    );
    const status = tool('get_field_status').invoke(
      state,
      { fieldId: field.id },
      { catalog: bundle, seed: 'ce-frost' },
    );
    const row = (status.data as { fields: readonly Record<string, unknown>[] })
      .fields[0];
    expect(row?.['predictedMaturityDay']).toBe(209);
    expect(typeof row?.['frostEscapeMarginDays']).toBe('number');
    expect(typeof row?.['frostRisk']).toBe('boolean');
  });
});

describe('CE-07 catalog windows are published and warnings cite them', () => {
  test('the guide converts catalog windows to run days per crop', () => {
    const bundle = fixture();
    const state = buildStartingState(bundle);
    const definition = bundle.crops.crops.find(
      (crop) => crop.id === 'corn_early',
    );
    if (definition === undefined)
      throw new Error('missing corn_early catalog row');
    const guide = tool('get_crop_guide').invoke(
      state,
      { crop: 'corn_early' },
      { catalog: bundle },
    );
    const runDays = (
      guide.data as {
        windowRunDays: {
          planting: { startDay: number; endDay: number };
          harvest: { startDay: number; endDay: number };
        };
      }
    ).windowRunDays;
    expect(runDays.planting).toEqual(
      cropCalendarWindow(definition.planting.window),
    );
    expect(runDays.harvest).toEqual(
      cropCalendarWindow(
        definition.harvest.kind === 'date_range'
          ? definition.harvest.window
          : definition.planting.window,
      ),
    );
    const soybean = tool('get_crop_guide').invoke(
      state,
      { crop: 'soybean' },
      { catalog: bundle },
    );
    expect(
      (soybean.data as { windowRunDays: unknown }).windowRunDays,
    ).not.toEqual(runDays);
    const unknown = tool('get_crop_guide').invoke(
      state,
      { crop: 'not_a_crop' },
      { catalog: bundle },
    );
    expect(
      (unknown.data as { windowRunDays?: unknown }).windowRunDays ?? null,
    ).toBeNull();
  });

  test('outside-window warnings are non-blocking and cite both windows', () => {
    const bundle = fixture();
    const definition = bundle.crops.crops.find(
      (crop) => crop.id === 'corn_early',
    );
    if (definition === undefined)
      throw new Error('missing corn_early catalog row');
    const planting = cropCalendarWindow(definition.planting.window);
    if (definition.harvest.kind !== 'date_range') {
      throw new Error('corn_early must publish a harvest date range');
    }
    const harvest = cropCalendarWindow(definition.harvest.window);
    const outside = outsideCatalogWindowWarning({
      catalogCrop: definition,
      day: 1,
      kind: 'plant',
    });
    expect(outside).toContain('outside_catalog_window');
    expect(outside).toContain(`plant_${planting.startDay}-${planting.endDay}`);
    expect(outside).toContain(`harvest_${harvest.startDay}-${harvest.endDay}`);
    expect(
      outsideCatalogWindowWarning({
        catalogCrop: definition,
        day: planting.startDay,
        kind: 'plant',
      }),
    ).toBeNull();
    expect(
      outsideCatalogWindowWarning({
        catalogCrop: definition,
        day: harvest.startDay,
        kind: 'harvest',
      }),
    ).toBeNull();
    expect(
      outsideCatalogWindowWarning({
        catalogCrop: undefined,
        day: 1,
        kind: 'plant',
      }),
    ).toBeNull();
  });
});

describe('CE-08/CE-09 profile alias and advisory economics band', () => {
  test('early-corn test weight follows corn and soybean keeps its own profile', () => {
    for (const quality of [0, 0.5, 1]) {
      expect(grainTestWeightBand('corn_early', quality)).toEqual(
        grainTestWeightBand('corn', quality),
      );
    }
    expect(
      grainTestWeightBand('soybean', 0.5).testWeightLbPerBu,
    ).toBeGreaterThan(grainTestWeightBand('corn', 0.5).testWeightLbPerBu);
  });

  test('the guide publishes a p10/p50/p90 band derived from catalog truth', () => {
    const bundle = fixture();
    const band = specialtyCropEconomicsBand({
      cropId: 'corn_early',
      centralYieldPerAcre: 195,
      priceCentsPerUnit: 460,
      costCentsPerAcre: 10_000,
    });
    expect(band.yieldPerAcre.p50).toBe(195);
    expect(band.marginCentsPerAcre.p50).toBeCloseTo(195 * 460 - 10_000, 6);
    expect(band.marginCentsPerAcre.p10).toBeLessThan(
      band.marginCentsPerAcre.p90,
    );
    const guide = tool('get_crop_guide').invoke(
      buildStartingState(bundle),
      { crop: 'corn_early' },
      { catalog: bundle },
    );
    const advisory = (
      guide.data as {
        advisoryEconomics: {
          yieldPerAcre: { p50: number };
          basis: string;
        } | null;
      }
    ).advisoryEconomics;
    expect(advisory?.yieldPerAcre.p50).toBe(195);
    expect(advisory?.basis).toContain('settledLotPriceCents');
  });
});
