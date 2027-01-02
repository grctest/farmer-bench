/** Acceptance regressions for the potato entity-readiness findings (F-01..F-11). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  harvestTestWeightLbPerBu,
  potatoBlightProtectantWindow,
} from '../../../src/farmbench/engine/crop-completion.ts';
import {
  advanceStoredCropQuality,
  potatoBlightTimingAdjustment,
  potatoCureOutcome,
  potatoExcessNitrogenGradeFactor,
  rootCellarConditionMultiplier,
  rotationPathogenPressure,
} from '../../../src/farmbench/engine/crop-quality.ts';
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import { PEST_PROFILES } from '../../../src/farmbench/engine/pests.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  SPECIALTY_PROGRAMME_TERMS,
  specialtyIdentityGates,
  specialtyProgrammePremiumCentsPerBu,
  specialtyProgrammeTerms,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import type { InventoryLotState } from '../../../src/farmbench/engine/state/storage-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  calibratedPlantingCropForCrop,
  calibratedPlantingYieldFactor,
  hasReplantTriggerForCrop,
  PLANTING_SLOPES,
  replantTargetForCrop,
  replantTriggered,
  soilTemperatureGate,
} from '../../../src/farmbench/engine/timing-curves.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;

beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function baseState(): FarmState {
  return buildStartingState(requireCatalog());
}

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} is not registered`);
  return entry;
}

function potatoLot(
  overrides: Partial<InventoryLotState> = {},
): InventoryLotState {
  return {
    id: 'L-POTATO',
    productId: 'potato',
    quantity: 10_000,
    unit: 'cwt',
    valueCents: 12_000_000,
    grade: 'US No. 1',
    ...overrides,
  };
}

function potatoStorageLot(
  overrides: Partial<InventoryLotState> = {},
): InventoryLotState {
  return potatoLot({
    storageQuality: {
      cropId: 'potato',
      handlingClass: 'root',
      storability: 0.93,
      storageLossPct: 0,
      storedYearIndex: 0,
      storedDay: 1,
      curingDays: 14,
    },
    ...overrides,
  });
}

function marketNight(state: FarmState): FarmState {
  return createMarketSystem().run(state, {
    completedClock: { ...state.clock, phase: 'night' },
    seed: 'crops-potato-fixes',
  }) as FarmState;
}

// @lat: [[crop-operations#Crop operations#Hauling and storage]]
describe('F-02 single Night writer for stored potato lots', () => {
  test('the market Night pass leaves a stored root lot untouched', () => {
    const structure = {
      id: 'CELLAR-1',
      name: 'Root cellar',
      capacity: 100_000,
      capacityUnit: 'cwt',
      condition: 1,
      resaleValueCents: 0,
    };
    const lot = potatoStorageLot({ storageStructureId: structure.id });
    const state = {
      ...baseState(),
      structures: [structure],
      inventory: [lot],
    } as unknown as FarmState;
    const next = marketNight(state);
    const stored = next.inventory.find((candidate) => candidate.id === lot.id);
    expect(stored?.quantity).toBe(lot.quantity);
    expect(stored?.valueCents).toBe(lot.valueCents);
    expect(next.ledger).toEqual(state.ledger);
  });

  test('grain still shrinks through the market path and root lots without a storage record are neutral', () => {
    const bin = {
      id: 'BIN-1',
      name: 'Grain bin',
      capacity: 100_000,
      capacityUnit: 'bu',
      condition: 1,
      resaleValueCents: 0,
    };
    const grain = {
      id: 'L-CORN',
      productId: 'corn',
      quantity: 1_000,
      unit: 'bu',
      valueCents: 600_000,
      moisturePct: 20,
      storageStructureId: bin.id,
      grade: 'US No. 2',
    } as InventoryLotState;
    const bareRoot = potatoLot();
    delete bareRoot.storageQuality;
    const state = {
      ...baseState(),
      structures: [bin],
      inventory: [grain, bareRoot],
    } as unknown as FarmState;
    const next = marketNight(state);
    expect(
      next.inventory.find((item) => item.id === grain.id)?.quantity,
    ).toBeLessThan(grain.quantity);
    const unchanged = next.inventory.find((item) => item.id === bareRoot.id);
    expect(unchanged?.quantity).toBe(bareRoot.quantity);
    expect(unchanged?.valueCents).toBe(bareRoot.valueCents);
  });

  test('the agronomy storability pass alone applies the catalog-capped monthly loss once', () => {
    const lot = potatoStorageLot();
    const clock = { yearIndex: 0, day: 31, phase: 'night', tick: 1 } as never;
    const advanced = advanceStoredCropQuality([lot], clock)[0];
    // Day 31 is 30 days from harvest; a 14-day cure leaves 16 post-cure days
    // on top of the 12%/30d storability cap, so the lot loses at least 12% and
    // its recorded loss matches the physical quantity shrink. The market pass
    // must not add a second haircut on top of this.
    const loss = advanced?.storageQuality?.storageLossPct ?? 0;
    expect(loss).toBeGreaterThanOrEqual(0.12);
    expect(advanced?.quantity).toBe(Math.round(10_000 * (1 - loss)));
  });
});

// @lat: [[crop-operations#Crop operations#Quality grading]]
describe('F-03 cellar conditions accelerate potato rot', () => {
  test('ideal conditions are neutral and abusive conditions multiply loss', () => {
    expect(rootCellarConditionMultiplier(6, 92)).toBe(1);
    expect(rootCellarConditionMultiplier(undefined, undefined)).toBe(1);
    const warm = rootCellarConditionMultiplier(20, 80);
    expect(warm).toBeGreaterThan(1);
    const clock = { yearIndex: 0, day: 31, phase: 'night', tick: 2 } as never;
    const cool = advanceStoredCropQuality(
      [
        potatoStorageLot({
          storageQuality: {
            ...potatoStorageLot().storageQuality!,
            holdingTempC: 6,
            holdingRhPct: 92,
          },
        }),
      ],
      clock,
    )[0];
    const hot = advanceStoredCropQuality(
      [
        potatoStorageLot({
          storageQuality: {
            ...potatoStorageLot().storageQuality!,
            holdingTempC: 20,
            holdingRhPct: 80,
          },
        }),
      ],
      clock,
    )[0];
    expect(hot?.quantity).toBeLessThan(cool?.quantity ?? 0);
    expect(hot?.valueCents).toBeLessThan(cool?.valueCents ?? 0);
    expect(hot?.grade).not.toBe(cool?.grade);
    expect(['US No. 2', 'US No. 3', 'sample'] as (
      | string
      | null
      | undefined
    )[]).toContain(hot?.grade);
    expect(cool?.grade).toBe('US No. 2');
  });

  test('store_root_crop validates caller readings and derives the cellar climate', () => {
    const lot = potatoStorageLot();
    const cellar = {
      id: 'CELLAR-F03',
      name: 'Root cellar',
      capacity: 100_000,
      capacityUnit: 'cwt',
      condition: 1,
      resaleValueCents: 0,
    };
    const state = {
      ...baseState(),
      structures: [cellar],
      inventory: [lot],
    };
    const result = tool('store_root_crop').invoke(
      state,
      { lotId: lot.id, temperatureC: 20, relativeHumidityPct: 80 },
      { catalog: requireCatalog() },
    );
    expect(result.code).toBe('OK');
    const stored = result.state.inventory.find(
      (candidate) => candidate.id === lot.id,
    );
    // The cellar climate is derived from structure condition, weather and the
    // ventilation setting; caller temperature/humidity readings are validated
    // but never persisted as the holding condition.
    expect(stored?.storageQuality?.holdingTempC).toBeUndefined();
    expect(stored?.storageQuality?.holdingRhPct).toBeUndefined();
    expect(stored?.storageStructureId).toBeDefined();
    const invalid = tool('store_root_crop').invoke(
      state,
      { lotId: lot.id, temperatureC: 999, relativeHumidityPct: 80 },
      { catalog: requireCatalog() },
    );
    expect(invalid.code).toBe('VALIDATION_ERROR');
  });
});

// @lat: [[precision-agronomy#Precision agronomy#Pest pressure]]
describe('F-04 timed blight window and PVY/blackleg presence', () => {
  test('a protectant inside the high-pressure window pays; one outside does not', () => {
    const window = potatoBlightProtectantWindow({
      sprays: [{ productId: 'fungicide-blight', completedOrdinal: 200 }],
      floweringOrdinal: 200,
      blightPressure: 0.8,
    });
    expect(window.pressureWindowStartDay).toBe(190);
    expect(window.pressureWindowEndDay).toBe(214);
    const protectedResult = potatoBlightTimingAdjustment({
      sprayedProtectant: true,
      blightPressure: 0.8,
      sprayDayOrdinal: window.sprayDayOrdinal,
      pressureWindowStartDay: window.pressureWindowStartDay,
      pressureWindowEndDay: window.pressureWindowEndDay,
    });
    expect(protectedResult.valueFactor).toBeGreaterThan(0.6);
    const late = potatoBlightProtectantWindow({
      sprays: [{ productId: 'fungicide-blight', completedOrdinal: 250 }],
      floweringOrdinal: 200,
      blightPressure: 0.8,
    });
    const missed = potatoBlightTimingAdjustment({
      sprayedProtectant: late.sprayedProtectant,
      blightPressure: 0.8,
      sprayDayOrdinal: late.sprayDayOrdinal,
      pressureWindowStartDay: late.pressureWindowStartDay,
      pressureWindowEndDay: late.pressureWindowEndDay,
    });
    expect(missed).toEqual(
      potatoBlightTimingAdjustment({
        sprayedProtectant: false,
        blightPressure: 0.8,
      }),
    );
  });

  test('PVY and blackleg are published pest profiles without displacing late blight', () => {
    expect(PEST_PROFILES['potato_pvy']?.cropIds).toContain('potato');
    expect(PEST_PROFILES['potato_blackleg']?.cropIds).toContain('potato');
    expect(PEST_PROFILES['potato_late_blight']?.id).toBe('potato_late_blight');
  });
});

// @lat: [[catalog-loaders#Catalog loaders#Calendar, crops, varieties]]
describe('F-05 potato-specific crop guide', () => {
  test('potato guide publishes windows, N reference, price and tuber stage aliases', () => {
    const guide = tool('get_crop_guide').invoke(
      baseState(),
      { crop: 'potato' },
      { catalog: requireCatalog() },
    );
    expect(guide.code).toBe('OK');
    const data = guide.data as {
      window: {
        planting: {
          start: { month: number; day: number };
          end: { month: number; day: number };
        };
        optimal: {
          start: { month: number; day: number };
          end: { month: number; day: number };
        } | null;
      };
      bulletin: { stageAliases: string };
    };
    expect(data.window.planting.start).toEqual({ month: 3, day: 25 });
    expect(data.window.planting.end).toEqual({ month: 5, day: 5 });
    expect(data.window.optimal).toEqual({
      start: { month: 4, day: 5 },
      end: { month: 4, day: 25 },
    });
    expect(data.bulletin.stageAliases).toContain('tuber');
  });

  test('corn guide keeps its generic stage aliases', () => {
    const guide = tool('get_crop_guide').invoke(
      baseState(),
      { crop: 'corn' },
      { catalog: requireCatalog() },
    );
    const aliases = (guide.data as { bulletin: { stageAliases: string } })
      .bulletin.stageAliases;
    expect(aliases).not.toContain('tuber');
  });
});

// @lat: [[crop-operations#Crop operations#Operation handlers]]
describe('F-06 calibrated planting and replant trigger for potato', () => {
  test('potato has a catalog-derived replant trigger and calibrated group', () => {
    expect(hasReplantTriggerForCrop('potato')).toBe(true);
    expect(replantTargetForCrop('potato')).toBe(17_600);
    expect(replantTriggered('potato', 1_000, 100)).toBe(true);
    expect(calibratedPlantingCropForCrop('potato')).toBe('potato');
    expect(calibratedPlantingYieldFactor('potato', 130)).toBeLessThan(1);
    expect(calibratedPlantingYieldFactor('potato', 105)).toBe(1);
  });

  test('adequate or late potato stands do not trigger; corn mapping is unchanged', () => {
    expect(replantTriggered('potato', 15_000, 100)).toBe(false);
    expect(replantTriggered('potato', 1_000, 130)).toBe(false);
    expect(calibratedPlantingCropForCrop('corn')).toBe('corn');
  });
});

describe('F-07 solanaceous rotation pressure and actionable plow alert', () => {
  test('a solanaceous predecessor raises potato pathogen pressure', () => {
    const history = [
      { cropId: 'potato', yearIndex: 0, yieldPerAcre: 400 },
    ] as never;
    expect(rotationPathogenPressure(history, 'potato')).toBeGreaterThan(0);
    expect(
      rotationPathogenPressure(
        [{ cropId: 'corn', yearIndex: 0 }] as never,
        'potato',
      ),
    ).toBe(0);
  });

  test('field status surfaces plowRequiredNext with an enabling work order', () => {
    const field = {
      ...baseState().fields[0],
      plowRequiredNext: true,
    } as FarmState['fields'][number];
    if (field === undefined) throw new Error('no starting field');
    const state = { ...baseState(), fields: [field] };
    const status = tool('get_field_status').invoke(
      state,
      { field_ids: [field.id], include_zones: false },
      { catalog: requireCatalog() },
    );
    const row = (status.data as { fields: Record<string, unknown>[] })
      .fields[0];
    const alert = row?.['plowRequiredAlert'] as Record<string, unknown>;
    expect(alert?.['code']).toBe('plow_required_next');
    expect(alert?.['enablingTool']).toBe('start_work_order');
    expect(alert?.['operation']).toBe('till');

    const clean = {
      ...baseState(),
      fields: [{ ...field, plowRequiredNext: false }],
    };
    const cleanStatus = tool('get_field_status').invoke(
      clean,
      { field_ids: [field.id], include_zones: false },
      { catalog: requireCatalog() },
    );
    const cleanRow = (cleanStatus.data as { fields: Record<string, unknown>[] })
      .fields[0];
    expect(cleanRow?.['plowRequiredAlert']).toBeUndefined();
  });
});

// @lat: [[crop-operations#Crop operations#Quality grading]]
describe('F-08 early lifting penalizes potato storability and grade', () => {
  const base = {
    soilTempC: 12,
    daysDelayed: 0,
    blightPressure: 0.1,
    cumulativeQuality: 0.9,
  };

  test('an in-window harvest earns US No. 1 at full storability', () => {
    const inWindow = potatoCureOutcome({ ...base, daysBeforeMaturity: 0 });
    expect(inWindow.grade).toBe('US No. 1');
    expect(inWindow.storability).toBeCloseTo(0.9, 6);
  });

  test('a first-legal (0.95 GDD) early lift caps at US No. 2; full maturity earns US No. 1', () => {
    const early = potatoCureOutcome({ ...base, daysBeforeMaturity: 6 });
    const inWindow = potatoCureOutcome({ ...base, daysBeforeMaturity: 0 });
    expect(early.storability).toBeLessThan(inWindow.storability);
    expect(early.grade).toBe('US No. 2');
    expect(inWindow.grade).toBe('US No. 1');
    expect(potatoCureOutcome({ ...base, daysBeforeMaturity: 10 }).grade).toBe(
      'sample',
    );
  });
});

describe('F-09 over-nitrogen haircut reaches potato storability', () => {
  test('only N far above the 200 lb/ac reference is penalized', () => {
    expect(potatoExcessNitrogenGradeFactor(200)).toBe(1);
    expect(potatoExcessNitrogenGradeFactor(450)).toBeLessThan(1);
    const base = {
      soilTempC: 12,
      daysDelayed: 0,
      blightPressure: 0.1,
      cumulativeQuality: 0.9,
    };
    const fed = potatoCureOutcome({ ...base, excessNitrogenFactor: 1 });
    const overloaded = potatoCureOutcome({
      ...base,
      excessNitrogenFactor: potatoExcessNitrogenGradeFactor(450),
    });
    expect(overloaded.storability).toBeLessThan(fed.storability);
  });
});

describe('F-10 no spurious grain test weight on root lots', () => {
  test('potato lots publish null; corn keeps its banded test weight', () => {
    expect(harvestTestWeightLbPerBu('potato', 'cwt', 0.9)).toBeNull();
    expect(harvestTestWeightLbPerBu('corn', 'bu', 0.9)).not.toBeNull();
  });
});

describe('F-11 one published potato soil-temperature gate', () => {
  test('7.2 C is the authority for both the slope and calibrated gate', () => {
    expect(PLANTING_SLOPES.potato.minSoilTempC).toBe(7.2);
    expect(soilTemperatureGate('potato', 7.1)).toBe(false);
    expect(soilTemperatureGate('potato', 7.3)).toBe(true);
  });

  test('other crops keep their soil gates', () => {
    expect(soilTemperatureGate('corn', 9.5)).toBe(false);
    expect(soilTemperatureGate('corn', 10.5)).toBe(true);
    expect(PLANTING_SLOPES.corn.minSoilTempC).not.toBe(7.2);
  });
});

// @lat: [[marketing-channels#Marketing channels#Specialty contracts]]
describe('F-01 potato specialty programme reaches the contract surface', () => {
  test('the programme publishes documents, premium and identity gates', () => {
    const terms = specialtyProgrammeTerms('ware_potato');
    expect(
      SPECIALTY_PROGRAMME_TERMS.some(
        (row) => row.programmeId === 'ware_potato',
      ),
    ).toBe(true);
    expect(terms.documents).toContain('cleanout_log');
    expect(terms.documents).toContain('off_type_sample');
    expect(terms.documents).toContain('cure_holding_log');
    expect(specialtyProgrammePremiumCentsPerBu('ware_potato')).toBeGreaterThan(
      0,
    );
    expect(specialtyIdentityGates('ware_potato', {}).allMet).toBe(false);
    expect(
      specialtyIdentityGates('ware_potato', {
        cleanoutHoursLogged: 2,
        cleanoutHoursRequired: 1,
        offTypePct: 0.01,
      }).allMet,
    ).toBe(true);
  });

  test('an unknown programme is rejected and corn documents do not leak in', () => {
    expect(() => specialtyProgrammeTerms('potato_not_a_programme')).toThrow();
    expect(specialtyProgrammeTerms('ware_potato').documents).not.toContain(
      'approved_seed_sku',
    );
  });
});
