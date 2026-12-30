/** Storage slice round-2 fixes: aeration rate, wet-bin hours, storage loss, root occupancy, clamp default, dryer fuel. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advanceStoredCropQuality,
  protectClampLot,
} from '../../../src/farmbench/engine/crop-quality.ts';
import {
  AERATION_EXCHANGE_RATE_PER_HOUR,
  aerateGrainLot,
  dryGrainLot,
  grainNightShrinkLoss,
} from '../../../src/farmbench/engine/drying.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { rootOccupancyCwt } from '../../../src/farmbench/engine/storage-logistics.ts';
import { storageToolEntries } from '../../../src/farmbench/tools/registry/storage.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-05b]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-slice-05b';

type Lot = FarmState['inventory'][number];

function lot(overrides: Partial<Lot> = {}): Lot {
  return {
    id: 'L-SLICE-2',
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 500_000,
    moisturePct: 20,
    ...overrides,
  };
}

function stateWith(
  lotOverrides: Partial<Lot> = {},
  stateOverrides: Partial<FarmState> = {},
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    ...stateOverrides,
    inventory: [...base.inventory, lot(lotOverrides)],
  };
}

function manageStorage(state: FarmState, args: Record<string, unknown>) {
  const entry = storageToolEntries.find(
    (candidate) => candidate.tool.name === 'manage_storage',
  );
  if (entry === undefined) throw new Error('missing manage_storage tool');
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

function storeRootCrop(state: FarmState, args: Record<string, unknown>) {
  const entry = storageToolEntries.find(
    (candidate) => candidate.tool.name === 'store_root_crop',
  );
  if (entry === undefined) throw new Error('missing store_root_crop tool');
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function rootState(curingDays: number): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    structures: [
      ...base.structures,
      {
        id: 'CELLAR-R2',
        name: 'Ventilated root cellar',
        capacity: 10_000,
        capacityUnit: 'cwt',
        condition: 100,
        resaleValueCents: 0,
      },
    ],
    inventory: [
      ...base.inventory,
      {
        id: 'L-ROOT-R2',
        productId: 'potato',
        quantity: 100,
        unit: 'cwt',
        valueCents: 100_000,
        storageQuality: {
          cropId: 'potato',
          storability: 0.8,
          curingDays,
          storedYearIndex: 0,
          storedDay: 1,
        },
      },
    ],
  };
}

describe('root clamp hold default stays inside the enforced band', () => {
  test('the default uses the catalog holding window, not the curing window', () => {
    const result = storeRootCrop(rootState(5), {
      lotId: 'L-ROOT-R2',
      structureId: 'CELLAR-R2',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['clampHoldDays']).toBe(11);
    expect(dataOf(result)['curingDays']).toBe(5);
  });

  test('a forged out-of-band clamp hold fails the state invariant', () => {
    const state = rootState(14);
    const lot = state.inventory.find((entry) => entry.id === 'L-ROOT-R2');
    if (lot?.storageQuality === undefined) throw new Error('missing lot');
    const withHold = (clampHoldDays: number): FarmState => ({
      ...state,
      inventory: state.inventory.map((entry) =>
        entry.id === lot.id
          ? {
              ...entry,
              storageQuality: { ...lot.storageQuality!, clampHoldDays },
            }
          : entry,
      ),
    });
    expect(() => assertStateInvariants(withHold(40))).toThrow();
    expect(() => assertStateInvariants(withHold(20))).not.toThrow();
  });

  test('an explicit out-of-band hold is still refused', () => {
    for (const clampHoldDays of [9, 31]) {
      const result = storeRootCrop(rootState(14), {
        lotId: 'L-ROOT-R2',
        structureId: 'CELLAR-R2',
        clampHoldDays,
      });
      expect(result.code).toBe('INVALID_CLAMP_HOLD_DAYS');
    }
    const inBand = storeRootCrop(rootState(14), {
      lotId: 'L-ROOT-R2',
      structureId: 'CELLAR-R2',
      clampHoldDays: 21,
    });
    expect(inBand.code).toBe('OK');
    expect(dataOf(inBand)['clampHoldDays']).toBe(21);
  });
});

describe('clamp protection is paid, not a caller flag', () => {
  test('frostProtection and a protected condition do not persist protection', () => {
    for (const args of [
      { frostProtection: true },
      { clampCondition: 'protected' },
    ] as const) {
      const result = storeRootCrop(rootState(14), {
        lotId: 'L-ROOT-R2',
        structureId: 'CELLAR-R2',
        ...args,
      });
      expect(result.code).toBe('OK');
      const stored = result.state.inventory.find(
        (candidate) => candidate.id === 'L-ROOT-R2',
      );
      expect(stored?.storageQuality?.clampCondition).not.toBe('protected');
      expect(dataOf(result)['clampProtectionBasis']).toBe(
        'caller-request-ignored',
      );
      expect(dataOf(result)['ignoredArgs']).toEqual(
        'frostProtection' in args ? ['frostProtection'] : ['clampCondition'],
      );
    }
  });

  test('paid protection decays strictly less than an identical warm clamp', () => {
    const base = buildStartingState(catalog);
    const unprotected: Lot = {
      id: 'L-CLAMP-WARM',
      productId: 'potato',
      quantity: 100,
      unit: 'cwt',
      valueCents: 100_000,
      grade: 'US No. 1',
      storageQuality: {
        cropId: 'potato',
        handlingClass: 'root',
        storability: 0.8,
        storageLossPct: 0,
        storedYearIndex: 0,
        storedDay: 1,
        clampCondition: 'warm',
      },
    };
    const protectedLot = protectClampLot({
      ...unprotected,
      id: 'L-CLAMP-PROTECTED',
    });
    const after = advanceStoredCropQuality([unprotected, protectedLot], {
      ...base.clock,
      yearIndex: 0,
      day: 11,
    });
    const warm = after.find((candidate) => candidate.id === 'L-CLAMP-WARM');
    const protectedAfter = after.find(
      (candidate) => candidate.id === 'L-CLAMP-PROTECTED',
    );
    expect(protectedAfter?.quantity).toBeGreaterThan(warm?.quantity ?? 0);
    expect(protectedAfter?.valueCents).toBeGreaterThan(warm?.valueCents ?? 0);
  });

  test('protect_clamp refuses a produce-class lot without charging', () => {
    const before = stateWith({
      id: 'L-PRODUCE-CLAMP',
      productId: 'potato',
      unit: 'cwt',
      storageQuality: {
        cropId: 'potato',
        handlingClass: 'produce',
        storability: 1,
        storedYearIndex: 0,
        storedDay: 1,
      },
    });
    const debitsBefore = before.ledger.postings
      .flatMap((posting) => posting.entries)
      .filter((entry) => entry.accountId === 'storage')
      .reduce((total, entry) => total + entry.amountCents, 0);
    const refused = manageStorage(before, {
      action: 'protect_clamp',
      lotId: 'L-PRODUCE-CLAMP',
    });
    const debitsAfter = refused.state.ledger.postings
      .flatMap((posting) => posting.entries)
      .filter((entry) => entry.accountId === 'storage')
      .reduce((total, entry) => total + entry.amountCents, 0);
    expect(refused.code).toBe('NON_ROOT_CROP');
    expect(refused.state).toBe(before);
    expect(debitsAfter).toBe(debitsBefore);
  });

  test('an observed warm state persists and only the paid action protects', () => {
    const stored = storeRootCrop(rootState(14), {
      lotId: 'L-ROOT-R2',
      structureId: 'CELLAR-R2',
      clampCondition: 'warm',
    });
    expect(stored.code).toBe('OK');
    expect(dataOf(stored)['clampCondition']).toBe('warm');
    expect(dataOf(stored)['clampProtectionBasis']).toBe('unprotected');
    const paid = manageStorage(stored.state, {
      action: 'protect_clamp',
      lotId: 'L-ROOT-R2',
    });
    expect(paid.code).toBe('OK');
    expect(dataOf(paid)['clampProtectionBasis']).toBe('paid');
    const restored = storeRootCrop(paid.state, {
      lotId: 'L-ROOT-R2',
      structureId: 'CELLAR-R2',
    });
    expect(restored.code).toBe('OK');
    expect(dataOf(restored)['clampCondition']).toBe('protected');
    expect(dataOf(restored)['clampProtectionBasis']).toBe('paid');
  });
});

describe('aeration exchange rate is engine-owned', () => {
  const airArgs = {
    action: 'aerate',
    lotId: 'L-AIR',
    airflowHours: 12,
  };

  test('a caller rate cannot beat the published rate', () => {
    const defaulted = manageStorage(stateWith({ id: 'L-AIR' }), airArgs);
    const boosted = manageStorage(stateWith({ id: 'L-AIR' }), {
      ...airArgs,
      exchangeRatePerHour: 1,
    });
    expect(defaulted.code).toBe('OK');
    expect(boosted.code).toBe('OK');
    expect(dataOf(boosted)['moisturePct']).toBe(
      dataOf(defaulted)['moisturePct'],
    );
    expect(dataOf(boosted)['exchangeRatePerHour']).toBe(
      AERATION_EXCHANGE_RATE_PER_HOUR,
    );
    expect(dataOf(boosted)['ignoredArgs']).toContain('exchangeRatePerHour');
  });

  test('the engine seam clamps a direct caller too', () => {
    const state = stateWith({ id: 'L-AIR' });
    const input = {
      lotId: 'L-AIR',
      airTemperatureC: 20,
      airflowHours: 12,
      fanCostCentsPerHour: 120,
      relativeHumidityPct: 50,
    };
    const boosted = aerateGrainLot(
      state,
      { ...input, exchangeRatePerHour: 1 },
      state.clock,
    );
    const published = aerateGrainLot(
      state,
      { ...input, exchangeRatePerHour: AERATION_EXCHANGE_RATE_PER_HOUR },
      state.clock,
    );
    expect(boosted.ok).toBe(true);
    expect(published.ok).toBe(true);
    if (boosted.ok && published.ok) {
      expect(boosted.data['moisturePct']).toBe(published.data['moisturePct']);
      expect(boosted.data['exchangeRatePerHour']).toBe(
        AERATION_EXCHANGE_RATE_PER_HOUR,
      );
    }
  });

  test('aeration records its own air and never overwrites the bin reading', () => {
    const state = stateWith({
      id: 'L-AIR',
      grainTemperatureC: 18,
      grainHumidityPct: 62,
    });
    const aerated = aerateGrainLot(
      state,
      {
        lotId: 'L-AIR',
        airTemperatureC: 8,
        relativeHumidityPct: 55,
        airflowHours: 12,
        exchangeRatePerHour: AERATION_EXCHANGE_RATE_PER_HOUR,
        fanCostCentsPerHour: 100,
      },
      state.clock,
    );
    expect(aerated.ok).toBe(true);
    if (!aerated.ok) throw new TypeError('aeration failed');
    const after = aerated.state.inventory.find(
      (candidate) => candidate.id === 'L-AIR',
    );
    // Ambient air is fan metadata, not a grain sensor: the persisted bin
    // reading keeps its own authority for risk and sale grade.
    expect(after?.grainTemperatureC).toBe(18);
    expect(after?.grainHumidityPct).toBe(62);
    expect(after?.lastAerationAir?.source).toBe('weather');
  });
});

describe('wet-bin spoilage prices the accrued wet hours', () => {
  const wet = (hours: number): Lot =>
    lot({
      id: `L-WET-${hours}`,
      moisturePct: 22,
      wetHoldingHours: hours,
      wetHoldingLimitHours: 100,
    });

  test('a long-held lot loses more than one that just turned wet', () => {
    const short = grainNightShrinkLoss({
      lot: wet(1),
      prepMultiplier: 1,
      moistureSpreadPct: 0,
      stagedOutdoor: false,
    });
    const long = grainNightShrinkLoss({
      lot: wet(100),
      prepMultiplier: 1,
      moistureSpreadPct: 0,
      stagedOutdoor: false,
    });
    expect(long.loss).toBeGreaterThan(short.loss);
  });

  test('one Night settles at most one day of accumulation', () => {
    const day = grainNightShrinkLoss({
      lot: wet(24),
      prepMultiplier: 1,
      moistureSpreadPct: 0,
      stagedOutdoor: false,
    });
    const many = grainNightShrinkLoss({
      lot: wet(500),
      prepMultiplier: 1,
      moistureSpreadPct: 0,
      stagedOutdoor: false,
    });
    expect(many.loss).toBe(day.loss);
  });

  test('a lot without a wet clock keeps its ordinary bin loss', () => {
    const dry = grainNightShrinkLoss({
      lot: lot({ moisturePct: 13 }),
      prepMultiplier: 1,
      moistureSpreadPct: 0,
      stagedOutdoor: false,
    });
    expect(dry.loss).toBe(1);
  });
});

describe('root occupancy counts only root weight units', () => {
  test('a bushel lot sharing the structure id is ignored', () => {
    const inventory = [
      { id: 'R-1', quantity: 100, unit: 'cwt', storageStructureId: 'S-ROOT' },
      { id: 'R-2', quantity: 1, unit: 't', storageStructureId: 'S-ROOT' },
      { id: 'G-1', quantity: 5_000, unit: 'bu', storageStructureId: 'S-ROOT' },
      { id: 'R-3', quantity: 50, unit: 'cwt', storageStructureId: 'OTHER' },
    ];
    expect(rootOccupancyCwt(inventory, 'S-ROOT', 'NONE')).toBeCloseTo(
      100 + 22.046226,
      5,
    );
    expect(rootOccupancyCwt(inventory, 'S-ROOT', 'R-1')).toBeCloseTo(
      22.046226,
      5,
    );
  });
});

describe('drying clears the accumulated storage loss', () => {
  const stored = lot({
    id: 'L-LOSS',
    storageQuality: {
      cropId: 'corn',
      storageLossPct: 0.08,
      storedYearIndex: 0,
      storedDay: 1,
    },
  });

  test('a wet batch removes the recorded loss share', () => {
    const dried = dryGrainLot({ ...stored, moisturePct: 20 }, 15);
    expect(dried.lot.storageQuality?.storageLossPct).toBe(0);
    expect(dried.lot.moisturePct).toBe(15);
  });

  test('a no-op dry keeps the recorded loss share', () => {
    const dried = dryGrainLot({ ...stored, moisturePct: 14 }, 15);
    expect(dried.lot.storageQuality?.storageLossPct).toBe(0.08);
  });
});

describe('dryer fuel is consumed and can be refilled', () => {
  function dryerState(fuelGallonsAvailable?: number): FarmState {
    const base = buildStartingState(catalog);
    return {
      ...base,
      dryer: {
        id: 'DRYER-R2',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
        ...(fuelGallonsAvailable === undefined ? {} : { fuelGallonsAvailable }),
      },
      inventory: [...base.inventory, lot({ id: 'L-FUEL-R2', moisturePct: 20 })],
    };
  }

  test('an empty tank points at a refuel that actually fills the dryer', () => {
    const refused = manageStorage(dryerState(0), {
      action: 'dry_batch',
      lotId: 'L-FUEL-R2',
      targetMoisturePct: 15,
    });
    expect(refused.code).toBe('NO_DRYER_FUEL');
    expect(dataOf(refused)['enablingTool']).toBe('manage_storage');
    expect(dataOf(refused)['enablingAction']).toBe('refuel_dryer');
    const required = dataOf(refused)['requiredGallons'] as number;
    const suggested = dataOf(refused)['suggestedAmountCents'] as number;
    expect(required).toBeGreaterThan(0);
    expect(suggested).toBeGreaterThan(0);
    const refuelled = manageStorage(refused.state, {
      action: 'refuel_dryer',
      amountCents: suggested + 1_000,
    });
    expect(refuelled.code).toBe('OK');
    const tankAfterRefuel = refuelled.state.dryer?.fuelGallonsAvailable ?? 0;
    expect(tankAfterRefuel).toBeGreaterThanOrEqual(required);
    expect(refuelled.state.finance.cashCents).toBe(
      accountBalanceCents(refuelled.state.ledger, 'cash'),
    );
    const dried = manageStorage(refuelled.state, {
      action: 'dry_batch',
      lotId: 'L-FUEL-R2',
      targetMoisturePct: 15,
    });
    expect(dried.code).toBe('OK');
    // The batch burned its fuel from the tank that was just filled.
    const burned = dataOf(dried)['fuelGallons'] as number;
    expect(dried.state.dryer?.fuelGallonsAvailable).toBeCloseTo(
      tankAfterRefuel - burned,
      5,
    );
    expect(dried.state.finance.cashCents).toBe(
      accountBalanceCents(dried.state.ledger, 'cash'),
    );
  });

  test('a dryer without a metered tank is left unchanged', () => {
    const before = dryerState();
    const dried = manageStorage(before, {
      action: 'dry_batch',
      lotId: 'L-FUEL-R2',
      targetMoisturePct: 15,
    });
    expect(dried.code).toBe('OK');
    expect(dried.state.dryer?.fuelGallonsAvailable).toBeUndefined();
    expect(dried.state.dryer?.id).toBe('DRYER-R2');
  });
});
