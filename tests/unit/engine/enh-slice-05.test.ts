/** Storage slice fixes: bin-entry risk/ledger/denial, dryer heat, clamp and prep. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  binDustFireRisk,
  performBinEntry,
  type ResolvedBinEntrySafety,
  recordBinEntry,
} from '../../../src/farmbench/engine/bin-entry.ts';
import { mycotoxinRiskIndex } from '../../../src/farmbench/engine/drying.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  BIN_PREP_COST_CENTS,
  BIN_PREP_MULTIPLIER_BAITED,
  BIN_PREP_MULTIPLIER_UNPREPPED,
  binPrepSpoilageMultiplier,
} from '../../../src/farmbench/engine/storage-logistics.ts';
import { storageToolEntries } from '../../../src/farmbench/tools/registry/storage.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-05]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-slice-05';

type Lot = FarmState['inventory'][number];

function lot(overrides: Partial<Lot> = {}): Lot {
  return {
    id: 'L-SLICE',
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 500_000,
    moisturePct: 20,
    grade: 'US No. 2',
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

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function accountTotal(state: FarmState, accountId: string): number {
  return state.ledger.postings
    .flatMap((posting) => posting.entries)
    .filter((entry) => entry.accountId === accountId)
    .reduce((total, entry) => total + entry.amountCents, 0);
}

function inventoryCredits(state: FarmState): number {
  return accountTotal(state, 'inventory');
}

function storageDebits(state: FarmState): number {
  return accountTotal(state, 'storage');
}

function safeEntry(
  overrides: Partial<ResolvedBinEntrySafety> = {},
): ResolvedBinEntrySafety {
  return {
    oxygenPct: 21,
    crustedGrain: false,
    harnessUsed: true,
    standbyObserver: true,
    ignoredArgs: [],
    sources: { oxygen: 'test', harness: 'test', observer: 'test' },
    ...overrides,
  };
}

describe('bin-entry dust/fire risk uses the catalog profile', () => {
  test('a mould-prone profile scores above the flat coefficient', () => {
    const corn = lot({ id: 'L-CORN', productId: 'corn', wetHoldingHours: 24 });
    const oats = lot({ id: 'L-OATS', productId: 'oats', wetHoldingHours: 24 });
    // Corn's reference profile (15% / 56 lb) keeps the legacy calibration.
    expect(binDustFireRisk(corn, 25)).toBe(
      Math.min(100, Math.round(mycotoxinRiskIndex(20, 25, 24) * 100) / 100),
    );
    expect(binDustFireRisk(oats, 25)).toBeGreaterThan(
      binDustFireRisk(corn, 25),
    );
  });
});

describe('bin dust/fire settles both value and bushel loss', () => {
  test('the ledger carries the value damage plus the destroyed bushels', () => {
    const before = stateWith({
      id: 'L-FIRE',
      quantity: 1_000,
      valueCents: 100_000,
    });
    const after = recordBinEntry(
      before,
      {
        lotId: 'L-FIRE',
        allowed: true,
        reasons: [],
        dustFireRiskIndex: 80,
      },
      before.clock,
    );
    const afterLot = after.inventory.find(
      (candidate) => candidate.id === 'L-FIRE',
    );
    // 2% of 1,000 bu = 20 bu, priced at the lot's 100c/bu book value.
    const expectedLoss = Math.round(100_000 * 0.1) + 20 * 100;
    expect(afterLot?.quantity).toBe(980);
    expect(afterLot?.valueCents).toBe(100_000 - expectedLoss);
    expect(inventoryCredits(after) - inventoryCredits(before)).toBe(
      expectedLoss,
    );
  });

  test('a lot too small to lose a whole bushel posts only value damage', () => {
    const before = stateWith({
      id: 'L-SMALL',
      quantity: 10,
      valueCents: 1_000,
    });
    const after = recordBinEntry(
      before,
      {
        lotId: 'L-SMALL',
        allowed: true,
        reasons: [],
        dustFireRiskIndex: 80,
      },
      before.clock,
    );
    const afterLot = after.inventory.find(
      (candidate) => candidate.id === 'L-SMALL',
    );
    expect(afterLot?.quantity).toBe(10);
    expect(afterLot?.valueCents).toBe(900);
  });
});

describe('denied bin entry is a notice, not an incident charge', () => {
  test('a denial files a notice and leaves cash and incidents unchanged', () => {
    const before = stateWith();
    const result = performBinEntry(
      before,
      { lotId: 'L-SLICE' },
      { airTemperatureC: 20, relativeHumidityPct: 50 },
      before.clock,
      safeEntry({ harnessUsed: false, standbyObserver: false }),
    );
    expect(result.code).toBe('ENTRY_DENIED');
    expect(result.state.safety?.incidents ?? 0).toBe(
      before.safety?.incidents ?? 0,
    );
    expect(result.state.finance.cashCents).toBe(before.finance.cashCents);
    expect(
      result.state.notices.some((notice) => notice.code === 'BIN_ENTRY_DENIED'),
    ).toBe(true);
  });

  test('an allowed high-risk entry still applies the dust-fire loss', () => {
    const before = stateWith({
      id: 'L-RISK',
      moisturePct: 20,
      wetHoldingHours: 48,
      valueCents: 500_000,
    });
    const result = performBinEntry(
      before,
      { lotId: 'L-RISK' },
      { airTemperatureC: 35, relativeHumidityPct: 80 },
      before.clock,
      safeEntry(),
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['dustFireRiskIndex'] as number).toBeGreaterThan(60);
    expect(
      result.state.inventory.find((candidate) => candidate.id === 'L-RISK')
        ?.grade,
    ).toBe('smoke_damaged');
    expect(
      inventoryCredits(result.state) - inventoryCredits(before),
    ).toBeGreaterThan(0);
  });
});

describe('storage cash always follows the posted ledger', () => {
  test('bin prep cash is the ledger balance, not the drifted field', () => {
    const base = buildStartingState(catalog);
    const drifted: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: base.finance.cashCents + 7_777 },
    };
    const result = manageStorage(drifted, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
    });
    expect(result.code).toBe('OK');
    expect(result.state.finance.cashCents).toBe(
      accountBalanceCents(result.state.ledger, 'cash'),
    );
    expect(result.state.finance.cashCents).not.toBe(
      drifted.finance.cashCents - BIN_PREP_COST_CENTS,
    );
  });

  test('full and capacity-limited drying cash is the ledger balance', () => {
    for (const quantity of [1_000, 6_000]) {
      const lotId = `L-CASH-${quantity}`;
      const base = stateWith({
        id: lotId,
        quantity,
        valueCents: quantity * 500,
      });
      const drifted: FarmState = {
        ...base,
        finance: {
          ...base.finance,
          cashCents: base.finance.cashCents + 9_999,
        },
      };
      const result = manageStorage(drifted, {
        action: 'dry_batch',
        lotId,
        targetMoisturePct: 15,
      });
      expect(['OK', 'CAPACITY_EXCEEDED']).toContain(result.code);
      expect(result.state.finance.cashCents).toBe(
        accountBalanceCents(result.state.ledger, 'cash'),
      );
    }
  });
});

describe('dryer batch heat uses the crop ceiling and shrunk bushels', () => {
  test('dry beans plan against the 35 C ceiling while corn keeps 60 C', () => {
    const dryer = {
      id: 'DRYER-SLICE',
      capacityBuPerHour: 500,
      fuelLitresPerBu: 0.02,
      airTemperatureC: 40,
    };
    const bean = manageStorage(
      stateWith({ id: 'L-BEAN', productId: 'dry_bean' }, { dryer }),
      { action: 'dry_batch', lotId: 'L-BEAN', targetMoisturePct: 15 },
    );
    expect(bean.code).toBe('OK');
    expect(dataOf(bean)['maxDryingAirTempC']).toBe(35);
    expect(dataOf(bean)['heatDamageShare'] as number).toBeGreaterThan(0);

    const corn = manageStorage(
      stateWith({ id: 'L-CORN-HOT', productId: 'corn' }, { dryer }),
      { action: 'dry_batch', lotId: 'L-CORN-HOT', targetMoisturePct: 15 },
    );
    expect(dataOf(corn)['maxDryingAirTempC']).toBe(60);
    expect(dataOf(corn)['heatDamageShare']).toBe(0);
  });

  test('a capacity-limited hot dry values the shrunk accepted bushels', () => {
    const before = stateWith(
      { id: 'L-PARTIAL', quantity: 6_000, valueCents: 6_000 * 500 },
      {
        dryer: {
          id: 'DRYER-HOT',
          capacityBuPerHour: 500,
          fuelLitresPerBu: 0.02,
          airTemperatureC: 70,
        },
      },
    );
    const result = manageStorage(before, {
      action: 'dry_batch',
      lotId: 'L-PARTIAL',
      targetMoisturePct: 15,
    });
    expect(result.code).toBe('CAPACITY_EXCEEDED');
    const data = dataOf(result);
    const share = data['heatDamageShare'] as number;
    const merged = data['mergedQuantityBu'] as number;
    const overflow = data['overflowBu'] as number;
    const accepted = data['acceptedBu'] as number;
    expect(share).toBeGreaterThan(0);
    expect(merged).toBeLessThan(accepted + overflow);
    const unitPrice = 500;
    const value = result.state.inventory.find(
      (candidate) => candidate.id === 'L-PARTIAL',
    )?.valueCents;
    expect(value).toBe(
      Math.round(unitPrice * (overflow + (merged - overflow) * (1 - share))),
    );
    expect(value as number).toBeLessThan(
      Math.round(unitPrice * (overflow + accepted * (1 - share))),
    );
  });

  test('a capacity-limited cool dry keeps the merged valuation', () => {
    const before = stateWith(
      { id: 'L-PARTIAL-COOL', quantity: 6_000, valueCents: 6_000 * 500 },
      {
        dryer: {
          id: 'DRYER-COOL',
          capacityBuPerHour: 500,
          fuelLitresPerBu: 0.02,
          airTemperatureC: 60,
        },
      },
    );
    const result = manageStorage(before, {
      action: 'dry_batch',
      lotId: 'L-PARTIAL-COOL',
      targetMoisturePct: 15,
    });
    const data = dataOf(result);
    expect(data['heatDamageShare']).toBe(0);
    expect(
      result.state.inventory.find(
        (candidate) => candidate.id === 'L-PARTIAL-COOL',
      )?.valueCents,
    ).toBe(Math.round(500 * (data['mergedQuantityBu'] as number)));
  });
});

describe('clamp protection and bin-prep capacity', () => {
  test('a repeat protect_clamp points at manage_storage and charges once', () => {
    const base = buildStartingState(catalog);
    const withClamp: FarmState = {
      ...base,
      structures: [
        ...base.structures,
        {
          id: 'CELLAR-CLAMP',
          name: 'Clamp cellar',
          capacity: 1_000,
          capacityUnit: 'cwt',
          condition: 100,
          resaleValueCents: 100_000,
        },
      ],
      inventory: [
        ...base.inventory,
        {
          id: 'L-CLAMP',
          productId: 'potato',
          quantity: 100,
          unit: 'cwt',
          valueCents: 100_000,
          storageStructureId: 'CELLAR-CLAMP',
          storageQuality: {
            cropId: 'potato',
            storability: 0.8,
            clampCondition: 'warm',
          },
        },
      ],
    };
    const first = manageStorage(withClamp, {
      action: 'protect_clamp',
      lotId: 'L-CLAMP',
    });
    expect(first.code).toBe('OK');
    expect(dataOf(first)['costCents']).toBe(1_200);
    const second = manageStorage(first.state, {
      action: 'protect_clamp',
      lotId: 'L-CLAMP',
    });
    expect(second.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(second)['enablingTool']).toBe('manage_storage');
    expect(storageDebits(second.state)).toBe(storageDebits(first.state));
  });

  test('the prep multiplier reads capacity without a cast', () => {
    const structure = {
      lastBinPrepYearIndex: 0,
      lastBinPrepDay: 10,
      binBaited: true,
      capacity: 1_000,
    };
    const clock = { yearIndex: 0, day: 10 };
    expect(binPrepSpoilageMultiplier(structure, clock, 1_000)).toBe(
      BIN_PREP_MULTIPLIER_BAITED,
    );
    expect(binPrepSpoilageMultiplier(structure, clock, 10)).toBe(
      BIN_PREP_MULTIPLIER_UNPREPPED,
    );
    // A legacy caller without capacity keeps the stamp-only pricing.
    expect(
      binPrepSpoilageMultiplier(
        {
          lastBinPrepYearIndex: 0,
          lastBinPrepDay: 10,
          binBaited: true,
        },
        clock,
        1_000,
      ),
    ).toBe(BIN_PREP_MULTIPLIER_BAITED);
  });
});
