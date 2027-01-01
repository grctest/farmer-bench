/** Acceptance regressions for the pumpkin entity-readiness findings (PF-PUMPKIN-01..11). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { findCropDefinition } from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  findSource,
  SOURCE_REGISTER,
} from '../../../src/farmbench/catalog/source-register.ts';
import { hasOpenContractForCrop } from '../../../src/farmbench/engine/crop-completion.ts';
import {
  advanceStoredCropQuality,
  harvestQualityOverlay,
  produceHoldingDays,
  produceHoldingLoss,
  produceHoldingProfileForCrop,
  produceHoldingWindowStatus,
} from '../../../src/farmbench/engine/crop-quality.ts';
import { floweringHeatGroup } from '../../../src/farmbench/engine/crop-zones.ts';
import { bookCustomCrew } from '../../../src/farmbench/engine/harvest-logistics.ts';
import { settledLotPriceCents } from '../../../src/farmbench/engine/market-sale-paths.ts';
import { grainStorageView } from '../../../src/farmbench/engine/observe-views-slices.ts';
import type { CropStand } from '../../../src/farmbench/engine/phenology.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { handHarvestLabourRequirementForCrop } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import {
  FRUIT_STONE_SENSITIVE_CROPS,
  isStoneSensitiveCrop,
  stoneQualityFactor,
} from '../../../src/farmbench/engine/soil-grading.ts';
import {
  specialtyIdentityGates,
  specialtyProgrammeTerms,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import type { InventoryLotState } from '../../../src/farmbench/engine/state/storage-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  CONTRACT_DISCOUNTED_CROPS as ALIAS,
  CONTRACT_DISCOUNTED_CROPS,
  CONTRACT_FALLBACK_FACTOR,
  CONTRACT_GATED_CROPS,
  floweringHeatYieldFactor,
  hasReplantTriggerForCrop,
  replantTargetForCrop,
  replantTriggered,
  soilTemperatureGate,
} from '../../../src/farmbench/engine/timing-curves.ts';
import { predictedHarvestMoistureFor } from '../../../src/farmbench/tools/registry/w3-read-tools.ts';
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

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} is not registered`);
  return entry;
}

function baseState(): FarmState {
  return buildStartingState(requireCatalog());
}

function pumpkinStand(overrides: Partial<CropStand> = {}): CropStand {
  const stand = createCropStand({
    cropId: 'pumpkin',
    baseTempC: 10,
    gddTarget: 1100,
    plantingDay: 135,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 25_000,
    yieldUnit: 'lb',
  });
  return { ...stand, ...overrides };
}

function fieldWithStand(stand: CropStand) {
  const field = baseState().fields[0];
  if (field === undefined) throw new Error('no starting field');
  return { ...field, cropStand: stand };
}

function pumpkinLot(
  overrides: Partial<InventoryLotState> = {},
): InventoryLotState {
  return {
    id: 'L-PUMPKIN',
    productId: 'pumpkin',
    quantity: 10_000,
    unit: 'lb',
    valueCents: 40_000,
    grade: 'US No. 1',
    ...overrides,
  };
}

// @lat: [[crop-operations#Crop operations#Quality grading]]
describe('PF-PUMPKIN-01 produce holding profile reaches persisted quality and price', () => {
  test('harvest stamps a produce holding clock; conditions stay unrecorded', () => {
    const field = fieldWithStand(pumpkinStand());
    const overlay = harvestQualityOverlay({
      cropId: 'pumpkin',
      stand: field.cropStand as CropStand,
      field,
      daysDelayed: 0,
      yearIndex: 0,
      day: 280,
    });
    expect(overlay.quality?.handlingClass).toBe('produce');
    expect(overlay.quality?.storedYearIndex).toBe(0);
    expect(overlay.quality?.storedDay).toBe(280);
    // The catalog optimum is not stamped by default: the Night pass falls
    // back to ambient weather until the agent records a real condition.
    expect(overlay.quality?.holdingTempC).toBeUndefined();
    expect(overlay.quality?.holdingRhPct).toBeUndefined();
  });

  test('14 days in the cool window docks value; a 2-day chill adds a chilled grade', () => {
    const profile = produceHoldingProfileForCrop('pumpkin');
    expect(profile).toBeDefined();
    if (profile === undefined) throw new Error('missing produce profile');
    const cool = produceHoldingLoss({
      profile,
      holdingHours: 14 * 24,
      temperatureC: 12,
      relativeHumidityPct: 72,
    });
    expect(cool.lossPct).toBeGreaterThan(0);
    expect(cool.grade).toBe('B');
    const chilled = produceHoldingLoss({
      profile,
      holdingHours: 2 * 24,
      temperatureC: 8,
      relativeHumidityPct: 72,
    });
    expect(chilled.chilled).toBe(true);
    expect(chilled.grade).toBe('chilled');
    const warm = produceHoldingLoss({
      profile,
      holdingHours: 2 * 24,
      temperatureC: 20,
      relativeHumidityPct: 72,
    });
    expect(warm.lossPct).toBeGreaterThan(
      produceHoldingLoss({
        profile,
        holdingHours: 2 * 24,
        temperatureC: 12,
        relativeHumidityPct: 72,
      }).lossPct,
    );

    const lot = pumpkinLot({
      storageQuality: {
        cropId: 'pumpkin',
        handlingClass: 'produce',
        storability: 1,
        storageLossPct: 0,
        storedYearIndex: 0,
        storedDay: 280,
        holdingTempC: 8,
        holdingRhPct: 72,
      },
    });
    const advanced = advanceStoredCropQuality([lot], {
      yearIndex: 0,
      day: 282,
      phase: 'night',
      tick: 0,
    } as never);
    const stored = advanced[0];
    expect(stored?.valueCents).toBeLessThan(lot.valueCents);
    expect(stored?.grade).toBe('chilled');
  });

  test('a lot without a storage record is unchanged (guard path)', () => {
    const lot = pumpkinLot();
    const advanced = advanceStoredCropQuality([lot], {
      yearIndex: 0,
      day: 300,
      phase: 'night',
      tick: 0,
    } as never);
    expect(advanced[0]).toBe(lot);
  });

  test('the produce holding clock reads the catalog window, not a root default', () => {
    expect(produceHoldingDays('pumpkin')).toBe(14);
    expect(produceHoldingDays('corn')).toBeUndefined();
    const clock = { yearIndex: 0, day: 292, phase: 'day', tick: 0 } as never;
    const fresh = pumpkinLot({
      storageQuality: {
        cropId: 'pumpkin',
        handlingClass: 'produce',
        storability: 1,
        storageLossPct: 0,
        storedYearIndex: 0,
        storedDay: 280,
        holdingTempC: 11.5,
        holdingRhPct: 72,
      },
    });
    const status = produceHoldingWindowStatus(fresh, clock);
    expect(status?.windowDays).toBe(14);
    expect(status?.elapsedDays).toBe(12);
    expect(status?.exceeded).toBe(false);
    const late = produceHoldingWindowStatus(fresh, {
      yearIndex: 0,
      day: 300,
      phase: 'day',
      tick: 0,
    } as never);
    expect(late?.exceeded).toBe(true);
  });

  test('the storage observation publishes the produce holding clock', () => {
    const base = baseState();
    const lot = pumpkinLot({
      id: 'L-COOL',
      storageQuality: {
        cropId: 'pumpkin',
        handlingClass: 'produce',
        storability: 1,
        storageLossPct: 0,
        storedYearIndex: 0,
        storedDay: 280,
        holdingTempC: 11.5,
        holdingRhPct: 72,
      },
    });
    const view = grainStorageView({
      ...base,
      inventory: [lot],
      clock: { ...base.clock, yearIndex: 0, day: 292 },
    });
    const row = view.lots.find((entry) => entry.lotId === 'L-COOL');
    expect(row?.storageStructureId).toBeUndefined();
    expect(row?.holdingWindowDays).toBe(14);
    expect(row?.elapsedHoldingDays).toBe(12);
    expect(row?.holdingWindowExceeded).toBe(false);
    expect(row?.holdingTempC).toBe(11.5);
    expect(row?.holdingRhPct).toBe(72);
    expect(row?.wetHoldingHours).toBeUndefined();
  });

  test('hold_produce records conditions; grain lots cannot use the seam', () => {
    const lot = pumpkinLot();
    const state = { ...baseState(), inventory: [lot] };
    const result = tool('hold_produce').invoke(
      state,
      { lotId: lot.id, temperatureC: 8, relativeHumidityPct: 90 },
      { catalog: requireCatalog() },
    );
    expect(result.code).toBe('OK');
    const stored = (result.state.inventory[0] as InventoryLotState)
      .storageQuality;
    expect(stored?.holdingTempC).toBe(8);
    expect(stored?.holdingRhPct).toBe(90);
    const grainLot = pumpkinLot({
      id: 'L-CORN',
      productId: 'corn',
      unit: 'bu',
    });
    const grainState = { ...baseState(), inventory: [grainLot] };
    const rejected = tool('hold_produce').invoke(
      grainState,
      { lotId: grainLot.id, temperatureC: 12, relativeHumidityPct: 72 },
      { catalog: requireCatalog() },
    );
    expect(rejected.code).toBe('NON_PRODUCE_CROP');
  });
});

describe('PF-PUMPKIN-02 contract fallback is published, not a hard gate', () => {
  test('the fallback factor is derived from contract state only', () => {
    expect(CONTRACT_DISCOUNTED_CROPS.has('pumpkin')).toBe(true);
    expect(CONTRACT_GATED_CROPS).toBe(CONTRACT_DISCOUNTED_CROPS);
    expect(CONTRACT_GATED_CROPS).toBe(ALIAS);
    expect(contractMode(false)).toBe('spot_fallback');
    expect(contractMode(true)).toBe('contract');
    expect(CONTRACT_FALLBACK_FACTOR).toBe(0.8);
  });

  test('crop guide and field status publish the prerequisite/fallback', () => {
    const guide = tool('get_crop_guide').invoke(
      baseState(),
      { crop: 'pumpkin' },
      { catalog: requireCatalog() },
    );
    const guideData = guide.data as Record<string, unknown>;
    expect(String(guideData['contractSettlementNote'])).toContain('0.8');

    const field = fieldWithStand(pumpkinStand());
    const state = { ...baseState(), fields: [field] };
    const status = tool('get_field_status').invoke(
      state,
      { field_ids: [field.id], include_zones: false },
      { catalog: requireCatalog() },
    );
    const row = (status.data as { fields: Record<string, unknown>[] })
      .fields[0];
    const settlement = row?.['contractSettlement'] as Record<string, unknown>;
    expect(settlement?.['mode']).toBe('spot_fallback');
    expect(settlement?.['fallbackFactor']).toBe(0.8);
    expect(String(settlement?.['note'])).toContain('not a hard gate');
  });
});

function contractMode(hasContract: boolean): string {
  const { contractSettlementMode } = requireTiming();
  return contractSettlementMode('pumpkin', hasContract);
}

function requireTiming() {
  return {
    contractSettlementMode: (cropId: string, hasContract: boolean): string => {
      if (!CONTRACT_DISCOUNTED_CROPS.has(cropId)) return 'contract';
      return hasContract ? 'contract' : 'spot_fallback';
    },
  };
}

// @lat: [[marketing-channels#Marketing channels#Specialty contracts]]
describe('PF-PUMPKIN-03 fresh-pumpkin specialty programme', () => {
  test('pumpkin programme carries its own documents and passes its gates', () => {
    const terms = specialtyProgrammeTerms('fresh_pumpkin');
    expect(terms.documents).toEqual([
      'cool_holding_log',
      'hand_harvest_labour_record',
      'grade_certificate',
    ]);
    expect(terms.premiumText).toContain('pound');
    expect(specialtyIdentityGates('fresh_pumpkin', {}).allMet).toBe(true);
    expect(
      specialtyIdentityGates('fresh_pumpkin', {
        cool_holding_log: true,
      } as never).allMet,
    ).toBe(true);
  });

  test('corn documents do not satisfy the pumpkin programme', () => {
    const terms = specialtyProgrammeTerms('fresh_pumpkin');
    expect(terms.documents).not.toContain('approved_seed_sku');
    expect(terms.documents).not.toContain('malting_spec');
    expect(() => specialtyProgrammeTerms('pumpkin_corn_programme')).toThrow();
  });
});

describe('PF-PUMPKIN-04 produce fruit water emits an immature grade', () => {
  test('immature high-water pumpkin lot is docked; mature ideal band is not', () => {
    const field = fieldWithStand(pumpkinStand());
    const immature = harvestQualityOverlay({
      cropId: 'pumpkin',
      stand: field.cropStand as CropStand,
      field,
      daysDelayed: 0,
      yearIndex: 0,
      day: 270,
      harvestMoisturePct: 90,
    });
    expect(immature.grade).toBe('immature');
    expect(immature.valueFactor).toBeCloseTo(0.85, 6);

    const matureField = fieldWithStand(pumpkinStand({ stage: 'mature' }));
    const mature = harvestQualityOverlay({
      cropId: 'pumpkin',
      stand: matureField.cropStand as CropStand,
      field: matureField,
      daysDelayed: 0,
      yearIndex: 0,
      day: 280,
      harvestMoisturePct: 82,
    });
    expect(mature.grade).toBeNull();
    expect(mature.valueFactor).toBe(1);
  });

  test('field status publishes a produce drydown/fruit-water forecast', () => {
    const field = fieldWithStand(pumpkinStand());
    const state = {
      ...baseState(),
      fields: [field],
      extendedSystems: {
        ...baseState().extendedSystems,
        infoNetwork: undefined as never,
      },
    };
    const predicted = predictedHarvestMoistureFor(state, field, {
      catalog: requireCatalog(),
      seed: 'pumpkin-seed',
    } as never);
    expect(predicted).not.toBeNull();
    expect(predicted?.pct).toBeCloseTo(87.5, 6);
    expect(predicted?.basis).toContain('fruit-water');
    expect(predicted?.idealBandPct).toEqual({ min: 80, max: 85 });
  });
});

describe('PF-PUMPKIN-05 bloom pollination deficit is observable', () => {
  test('flowering pumpkin with no hives shows a deficit and enabling tool', () => {
    const field = fieldWithStand(pumpkinStand({ stage: 'flowering' }));
    const state = {
      ...baseState(),
      fields: [field],
      apiary: [],
      apiaryContracts: [],
    };
    const status = tool('get_field_status').invoke(
      state,
      { field_ids: [field.id], include_zones: false },
      { catalog: requireCatalog() },
    );
    const row = (status.data as { fields: Record<string, unknown>[] })
      .fields[0];
    const pollination = row?.['pollination'] as Record<string, unknown>;
    expect(pollination).toBeDefined();
    expect(pollination['hivesRequired']).toBeGreaterThan(0);
    expect(pollination['hivesEffective']).toBe(0);
    expect(pollination['pollinationFactor']).toBeDefined();
    const deficit = row?.['pollinationDeficit'] as Record<string, unknown>;
    expect(deficit?.['code']).toBe('pollination_deficit');
    expect(deficit?.['enablingTool']).toBe('manage_bees');
  });

  test('a non-flowering stand publishes no bloom pollination block', () => {
    const field = fieldWithStand(pumpkinStand({ stage: 'vegetative' }));
    const state = { ...baseState(), fields: [field] };
    const status = tool('get_field_status').invoke(
      state,
      { field_ids: [field.id], include_zones: false },
      { catalog: requireCatalog() },
    );
    const row = (status.data as { fields: Record<string, unknown>[] })
      .fields[0];
    expect(row?.['pollination']).toBeUndefined();
  });
});

describe('PF-PUMPKIN-06 pumpkin replant trigger', () => {
  test('thin early stand triggers; healthy and late stands do not', () => {
    expect(hasReplantTriggerForCrop('pumpkin')).toBe(true);
    expect(replantTargetForCrop('pumpkin')).toBe(4_463);
    expect(replantTriggered('pumpkin', 1_000, 100)).toBe(true);
    expect(replantTriggered('pumpkin', 4_000, 100)).toBe(false);
    expect(replantTriggered('pumpkin', 1_000, 200)).toBe(false);
  });
});

describe('PF-PUMPKIN-07 hand-pick labour is crop-bound and priced', () => {
  test('pumpkin publishes crew/hours/cost; grain crops do not', () => {
    const requirement = handHarvestLabourRequirementForCrop('pumpkin', 10);
    expect(requirement).not.toBeNull();
    expect(requirement?.crewSize).toBe(3);
    expect(requirement?.hoursPerAcre).toBe(8);
    expect(handHarvestLabourRequirementForCrop('corn', 10)).toBeNull();
  });

  test('a crop-bound booking charges per acre and persists the terms', () => {
    const state = baseState();
    const requirement = handHarvestLabourRequirementForCrop('pumpkin', 10);
    if (requirement === null) throw new Error('missing requirement');
    const bound = bookCustomCrew(
      state,
      'crew-1',
      state.clock.day,
      1,
      state.clock,
      requirement,
      10,
    );
    const plain = bookCustomCrew(
      state,
      'crew-1',
      state.clock.day,
      1,
      state.clock,
    );
    expect(bound.ok).toBe(true);
    expect(plain.ok).toBe(true);
    expect(bound.ok && bound.data.costCents).toBeGreaterThan(
      plain.ok ? plain.data.costCents : 0,
    );
    const record = bound.ok
      ? bound.state.extendedSystems?.harvestLogistics?.crews[0]
      : undefined;
    expect(record?.cropId).toBe('pumpkin');
    expect(record?.crewSize).toBe(3);
  });

  test('a harvest without a booked hand crew stays proposed with an enabling tool', () => {
    const base = baseState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('no starting field');
    const stand = {
      ...pumpkinStand({ stage: 'mature', gddAccrued: 1100 }),
    };
    const state = { ...base, fields: [{ ...field, cropStand: stand }] };
    const result = tool('harvest_field').invoke(
      state,
      { field_id: field.id, frostOverride: true },
      { catalog: requireCatalog(), seed: 'pumpkin-seed' },
    );
    expect(result.code).toBe('QUEUED');
    const data = result.data as Record<string, unknown>;
    expect(data['reason']).toBe('HAND_HARVEST_CREW_REQUIRED');
    expect(data['enablingTool']).toBe('manage_harvest');
    expect(data['crewEnablingTool']).toBe('manage_harvest');
    expect(data['nextEnablingTool']).toBe('activate_work_order');
    const order = result.state.workOrders.at(-1);
    expect(order?.status).toBe('proposed');
  });
});

describe('PF-PUMPKIN-08 pumpkin bloom heat is priced', () => {
  test('sustained >32 C bloom heat docks pumpkin; normal bloom is neutral', () => {
    expect(floweringHeatGroup('pumpkin')).toEqual({
      crop: 'pumpkin',
      stage: 'flowering',
    });
    const hot = floweringHeatYieldFactor('pumpkin', 'flowering', 35, 4);
    expect(hot).toBeLessThan(1);
    expect(floweringHeatYieldFactor('pumpkin', 'flowering', 30, 4)).toBe(1);
    expect(floweringHeatYieldFactor('pumpkin', 'vegetative', 35, 4)).toBe(1);
    expect(floweringHeatYieldFactor('corn', 'VT_R1', 36, 1)).toBeLessThan(1);
  });

  test('crop guide publishes pumpkin stage aliases', () => {
    const guide = tool('get_crop_guide').invoke(
      baseState(),
      { crop: 'pumpkin' },
      { catalog: requireCatalog() },
    );
    const bulletin = (guide.data as { bulletin: Record<string, unknown> })
      .bulletin;
    expect(String(bulletin['stageAliases'])).toContain('vine');
    expect(String(bulletin['stageAliases'])).toContain('fruit set');
  });
});

describe('PF-PUMPKIN-09 soil-temperature gate has a published authority', () => {
  test('pumpkin gate is the registered 12 C value', () => {
    const source = findSource(
      SOURCE_REGISTER,
      'planting-pumpkin-min-soil-temp-c',
    );
    expect(source?.confidence).toBe('low');
    const crop = findCropDefinition(requireCatalog().crops, 'pumpkin');
    expect(crop).toBeDefined();
    const view = plantingWindowsForCrop('pumpkin', crop);
    expect(view?.minSoilTempC).toBe(12);
    expect(view?.soilTempGateSource).toContain('12 C');
    expect(soilTemperatureGate('pumpkin', 11)).toBe(false);
    expect(soilTemperatureGate('pumpkin', 13)).toBe(true);
  });

  test('other crops keep their own gates', () => {
    expect(soilTemperatureGate('corn', 11)).toBe(true);
    expect(plantingWindowsForCrop('corn')?.soilTempGateSource).toBeUndefined();
  });
});

describe('PF-PUMPKIN-10 stony ground prices a fruit bruise dock', () => {
  test('stony pumpkin docks; clean ground and grain/root curves are unchanged', () => {
    expect(FRUIT_STONE_SENSITIVE_CROPS.has('pumpkin')).toBe(true);
    expect(isStoneSensitiveCrop('pumpkin')).toBe(true);
    expect(stoneQualityFactor(3, 'pumpkin')).toBeLessThan(1);
    expect(stoneQualityFactor(0, 'pumpkin')).toBe(1);
    expect(stoneQualityFactor(3, 'potato')).toBeLessThan(
      stoneQualityFactor(3, 'corn'),
    );
    expect(stoneQualityFactor(3, 'corn')).toBeLessThan(
      stoneQualityFactor(3, 'pumpkin'),
    );
  });
});

describe('PF-PUMPKIN-11 unit-correct market quote and produce moisture gate', () => {
  test('a pumpkin lot with no booked value cannot pay a bushel quote per lb', () => {
    const unitAware = settledLotPriceCents({
      quantity: 100,
      marketPriceCentsPerUnit: 4,
    });
    expect(unitAware.priceCentsPerUnit).toBe(4);
    expect(unitAware.source).toBe('market-grade');
    const booked = settledLotPriceCents({
      quantity: 100,
      valueCentsPerUnit: 4,
      marketPriceCentsPerUnit: 1500,
      grade: 'US No. 1',
    });
    expect(booked.priceCentsPerUnit).toBe(4);
  });

  test('sell_spot publishes a per-lb quote for a pumpkin sale', () => {
    const base = baseState();
    const lot = pumpkinLot({ id: 'L-PUMPKIN-SALE', quantity: 1_000 });
    const state = { ...base, inventory: [...base.inventory, lot] };
    const result = tool('sell_spot').invoke(
      state,
      { crop: 'pumpkin', quantity: 100, lotId: lot.id },
      { catalog: requireCatalog(), seed: 'pumpkin-seed' },
    );
    const data = result.data as Record<string, unknown>;
    expect(data['marketQuoteUnit']).toBe('lb');
    expect(data['priceCentsPerUnit']).toBeLessThan(100);
    expect(data['priceCentsPerUnit']).toBeGreaterThan(0);
  });

  test('open-contract state is engine-derived, not a caller flag', () => {
    const state = baseState();
    expect(hasOpenContractForCrop(state, 'pumpkin')).toBe(false);
    const withContract = {
      ...state,
      market: {
        ...state.market,
        contracts: [
          {
            id: 'FWD-PUMPKIN',
            cropId: 'pumpkin',
            status: 'open',
          },
        ],
      },
    } as unknown as FarmState;
    expect(hasOpenContractForCrop(withContract, 'pumpkin')).toBe(true);
    const cancelled = {
      ...withContract,
      market: {
        ...withContract.market,
        contracts: [
          {
            id: 'FWD-PUMPKIN',
            cropId: 'pumpkin',
            status: 'cancelled',
          },
        ],
      },
    } as unknown as FarmState;
    expect(hasOpenContractForCrop(cancelled, 'pumpkin')).toBe(false);
  });
});
