/** Acceptance regressions for the grain-dryer findings (DRYER-002..014). */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyAutomationEffect } from '../../../src/farmbench/engine/automation-effects.ts';
import { grainMoistureBandsForCrop } from '../../../src/farmbench/engine/crop-quality.ts';
import {
  commercialDryingFeeCents,
  commercialScheduleFromFeeBand,
  dryerFuelGallonsPerBuPerPoint,
  dryingHeatDamageApplies,
  MAX_DRYER_BUSHELS_PER_CALL,
  MAX_DRYING_AIR_TEMP_C,
  planDryerBatch,
  SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
  withWetHoldingClockAtHarvest,
} from '../../../src/farmbench/engine/drying.ts';
import { elevatorDryingFeeCents } from '../../../src/farmbench/engine/elevator.ts';
import { fuelDeliveryCostCents } from '../../../src/farmbench/engine/fuel-pricing.ts';
import {
  AUCTION_COMMISSION_RATE,
  AUCTION_TRANSPORT_CENTS,
  dryerAuctionSettlement,
  dryerResaleValueCents,
  withDryerDisposed,
} from '../../../src/farmbench/engine/machinery.ts';
import { ageStoredGrainGradesNight } from '../../../src/farmbench/engine/market-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { storageToolEntries } from '../../../src/farmbench/tools/registry/storage.ts';

const catalog = await loadCatalogBundle();
const SEED = 'equipment-grain-dryer';

/** Opening state with one wet corn lot and optional dryer/structure overrides. */
function lotState(
  overrides: Partial<FarmState> = {},
  lot: Partial<FarmState['inventory'][number]> = {},
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    inventory: [
      ...base.inventory,
      {
        id: 'L-DRYER',
        productId: 'corn',
        quantity: 1_000,
        unit: 'bu',
        valueCents: 1_000 * 500,
        moisturePct: 20,
        grade: 'US No. 2',
        ...lot,
      },
    ],
    ...overrides,
  };
}

/** Invokes `manage_storage` directly against a state. */
function manageStorage(state: FarmState, args: Record<string, unknown>) {
  const entry = storageToolEntries.find(
    (candidate) => candidate.tool.name === 'manage_storage',
  );
  if (entry === undefined) throw new Error('missing manage_storage tool');
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

/** Result data as a record. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** Miller/calibrated rate converted to the litres used by a metered burn. */
function expectedFuelCost(gallons: number): number {
  return fuelDeliveryCostCents(Math.round(gallons * 3.785411784));
}

// @lat: [[crop-operations#Crop operations#Hauling and storage]]
describe('DRYER-002 engine-owned per-call capacity ceiling', () => {
  test('an oversized availableHours is capped at the published bushel ceiling', () => {
    const dryer = { capacityBuPerHour: 500, fuelLitresPerBu: 0.02 };
    const plan = planDryerBatch(20_000, 20, 15, dryer, 1e6);
    expect(MAX_DRYER_BUSHELS_PER_CALL).toBe(5_000);
    expect(plan.acceptedBu).toBe(5_000);
    expect(plan.overflowBu).toBe(15_000);
    expect(plan.availableHours).toBe(10);
    expect(plan.dryingHours).toBe(10);
  });

  test('a short caller window is still honoured and tool data reports the effective hours', () => {
    const state = lotState({}, { quantity: 6_000, valueCents: 6_000 * 500 });
    const result = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-DRYER',
      targetMoisturePct: 15,
      availableHours: 2,
    });
    expect(result.code).toBe('CAPACITY_EXCEEDED');
    expect(dataOf(result)['acceptedBu']).toBe(1_000);
    expect(dataOf(result)['availableHours']).toBe(2);
    const bypass = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-DRYER',
      targetMoisturePct: 15,
      availableHours: 1e6,
    });
    expect(dataOf(bypass)['acceptedBu']).toBe(5_000);
    expect(dataOf(bypass)['availableHours']).toBe(10);
  });
});

describe('DRYER-003 one calibrated fuel authority and one settlement', () => {
  test('the calibrated band midpoint is the only drying fuel rate', () => {
    expect(dryerFuelGallonsPerBuPerPoint()).toBe(0.02);
    const estimate = planDryerBatch(
      1_000,
      20,
      15,
      {
        capacityBuPerHour: 500,
        fuelLitresPerBu: dryerFuelGallonsPerBuPerPoint(),
      },
      10,
    );
    expect(estimate.fuelLitres).toBeCloseTo(100, 6);
  });

  test('a persisted dryer burns and settles fuel exactly once', () => {
    const state = lotState({
      dryer: {
        id: 'DRYER-A',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
        airTemperatureC: MAX_DRYING_AIR_TEMP_C,
        fuelGallonsAvailable: 500,
      },
    });
    const result = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-DRYER',
      targetMoisturePct: 15,
      fuelLitresPerBu: 0,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['fuelGallons']).toBe(100);
    expect(data['fuelRateSource']).toBe('calibrated_drying_band');
    const fuelCents = expectedFuelCost(100);
    expect(data['fuelCostCents']).toBe(fuelCents);
    const postings = result.state.ledger.postings.filter((posting) =>
      posting.entries.some((entry) => entry.accountId === 'fuel_expense'),
    );
    expect(postings).toHaveLength(1);
    expect(postings[0]?.entries).toEqual(
      expect.arrayContaining([
        {
          accountId: 'fuel_expense',
          direction: 'debit',
          amountCents: fuelCents,
        },
      ]),
    );
    expect(result.state.finance.cashCents).toBe(
      state.finance.cashCents - (data['costCents'] as number) - fuelCents,
    );
  });

  test('an empty fuel tank rejects NO_DRYER_FUEL without posting a fee', () => {
    const state = lotState({
      dryer: {
        id: 'DRYER-B',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
        fuelGallonsAvailable: 0,
      },
    });
    const result = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-DRYER',
      targetMoisturePct: 15,
    });
    expect(result.code).toBe('NO_DRYER_FUEL');
    expect(result.state.ledger.postings).toHaveLength(
      state.ledger.postings.length,
    );
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
  });
});

describe('DRYER-006 heat damage is state-derived and idempotent', () => {
  test('a second batch on the dried lot cannot re-apply the haircut', () => {
    const state = lotState({
      dryer: {
        id: 'DRYER-HOT',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
        airTemperatureC: 70,
      },
    });
    const first = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-DRYER',
      targetMoisturePct: 15,
      dryingTempC: 20,
      exposureHours: 1e6,
    });
    expect(first.code).toBe('OK');
    const firstLot = first.state.inventory.find((lot) => lot.id === 'L-DRYER');
    expect(firstLot?.grade).toBe('heat_damaged');
    expect(firstLot?.heatDamageApplied).toBeDefined();
    expect(dataOf(first)['ignoredArgs']).toContain('dryingTempC');
    expect(dataOf(first)['ignoredArgs']).toContain('exposureHours');
    const second = manageStorage(first.state, {
      action: 'dry_batch',
      lotId: 'L-DRYER',
      targetMoisturePct: 15,
    });
    expect(second.code).toBe('ALREADY_DRY');
    const secondLot = second.state.inventory.find(
      (lot) => lot.id === 'L-DRYER',
    );
    expect(secondLot?.valueCents).toBe(firstLot?.valueCents);
    expect(secondLot?.grade).toBe(firstLot?.grade);
  });

  test('heat eligibility needs real moisture loss and a fresh lot', () => {
    expect(dryingHeatDamageApplies(0, 18)).toBe(false);
    expect(dryingHeatDamageApplies(3, 18)).toBe(true);
    expect(
      dryingHeatDamageApplies(3, 18, {
        tempC: 40,
        share: 0.1,
        moisturePct: 18,
      }),
    ).toBe(false);
    expect(
      dryingHeatDamageApplies(5, 20, {
        tempC: 40,
        share: 0.1,
        moisturePct: 18,
      }),
    ).toBe(true);
  });

  test('an over-capacity hot batch still damages only the accepted bushels', () => {
    const state = lotState(
      {
        dryer: {
          id: 'DRYER-HOT2',
          capacityBuPerHour: 500,
          fuelLitresPerBu: 0.02,
          airTemperatureC: 70,
        },
      },
      { quantity: 8_000, valueCents: 8_000 * 500 },
    );
    const result = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-DRYER',
      targetMoisturePct: 15,
    });
    expect(result.code).toBe('CAPACITY_EXCEEDED');
    expect((dataOf(result)['heatDamageShare'] as number) > 0).toBe(true);
    const lot = result.state.inventory.find((item) => item.id === 'L-DRYER');
    expect(lot?.grade).toBe('heat_damaged');
    expect(lot?.heatDamageApplied).toBeDefined();
  });
});

describe('DRYER-005 a broken dryer cannot claim dried grain', () => {
  test('zero condition or outOfService returns DRYER_BROKEN with a repair tool', () => {
    for (const dryer of [
      {
        id: 'D',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
        conditionPct: 0,
      },
      {
        id: 'D',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
        outOfService: true,
      },
    ] as const) {
      const result = manageStorage(lotState({ dryer }), {
        action: 'dry_batch',
        lotId: 'L-DRYER',
        targetMoisturePct: 15,
      });
      expect(result.code).toBe('DRYER_BROKEN');
      expect(dataOf(result)['enablingTool']).toBe('manage_storage');
      expect(dataOf(result)['enablingAction']).toBe('repair_dryer');
    }
  });
});

describe('DRYER-008 dryer destination capacity and moisture safety', () => {
  test('a full bin refuses the batch and leaves the wet lot unchanged', () => {
    const state = lotState(
      {
        structures: [
          ...buildStartingState(catalog).structures,
          {
            id: 'BIN-FULL',
            name: 'Full bin',
            capacity: 100,
            capacityUnit: 'bu',
            condition: 100,
            resaleValueCents: 0,
          },
        ],
      },
      { storageStructureId: 'BIN-FULL' },
    );
    const before = state.inventory.find((lot) => lot.id === 'L-DRYER');
    const result = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-DRYER',
      targetMoisturePct: 15,
      structureId: 'BIN-FULL',
    });
    expect(result.code).toBe('UNSAFE_STORAGE');
    expect(dataOf(result)['redirect']).toEqual(['store_grain']);
    expect(result.state.inventory.find((lot) => lot.id === 'L-DRYER')).toEqual(
      before,
    );
  });

  test('a bin with room accepts the batch', () => {
    const state = lotState({
      structures: [
        ...buildStartingState(catalog).structures,
        {
          id: 'BIN-ROOM',
          name: 'Roomy bin',
          capacity: 5_000,
          capacityUnit: 'bu',
          condition: 100,
          resaleValueCents: 0,
        },
      ],
    });
    const result = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-DRYER',
      targetMoisturePct: 15,
      structureId: 'BIN-ROOM',
    });
    expect(result.code).toBe('OK');
  });
});

describe('DRYER-010 specific validation codes instead of harness faults', () => {
  test('a non-bushel lot is rejected with NON_GRAIN_LOT', () => {
    const state = lotState({}, { unit: 'kg', quantity: 1_000 });
    const result = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-DRYER',
      targetMoisturePct: 15,
    });
    expect(result.code).toBe('NON_GRAIN_LOT');
    expect(result.state.ledger.postings).toHaveLength(
      state.ledger.postings.length,
    );
  });

  test('an already dry lot and a profile-less crop get specific codes', () => {
    const dry = lotState({}, { moisturePct: 14 });
    expect(
      manageStorage(dry, {
        action: 'dry_batch',
        lotId: 'L-DRYER',
        targetMoisturePct: 15,
      }).code,
    ).toBe('ALREADY_DRY');
    const unknown = lotState({}, { productId: 'imaginary_crop' });
    expect(
      manageStorage(unknown, {
        action: 'dry_batch',
        lotId: 'L-DRYER',
        targetMoisturePct: 15,
      }).code,
    ).toBe('GRAIN_HANDLING_PROFILE_UNAVAILABLE');
  });
});

describe('DRYER-009 one commercial drying fee authority', () => {
  test('the shared schedule reproduces the elevator per-point fee exactly', () => {
    const schedule = commercialScheduleFromFeeBand(6, 0);
    expect(commercialDryingFeeCents(1_000, 5, schedule)).toBe(
      elevatorDryingFeeCents(1_000, 20, 15, 6),
    );
    const flat = commercialScheduleFromFeeBand(null, 8);
    expect(flat.baseCentsPerBu).toBe(8);
    expect(() => commercialDryingFeeCents(1, -1, flat)).toThrow(RangeError);
  });

  test('the sale threshold constant is the single sample-grade authority', () => {
    expect(SAMPLE_GRADE_MYCOTOXIN_THRESHOLD).toBe(50);
    expect(commercialScheduleFromFeeBand(4).perPointCentsPerBu).toBe(4);
  });
});

describe('DRYER-004 the night controller consumes drying authority', () => {
  test('a small wet lot reaches the catalog safe ceiling on metered fuel', () => {
    const state = lotState({
      dryer: { id: 'D004', capacityBuPerHour: 500, fuelLitresPerBu: 0.02 },
    });
    const result = applyAutomationEffect(
      state,
      'grain_dryer_controller',
      state.clock,
    );
    const lot = result.state.inventory.find((item) => item.id === 'L-DRYER');
    const target = grainMoistureBandsForCrop('corn').safeMaxPct ?? 15;
    expect(lot?.moisturePct).toBeCloseTo(target, 3);
    const note = result.notes.find(
      (candidate) => candidate.code === 'AUTOMATION_GRAIN_DRIED',
    );
    expect(note?.message).toContain('metered fuel');
    expect(result.state.ledger.postings.length).toBe(
      state.ledger.postings.length + 1,
    );
  });

  test('an oversized lot is bounded by the engine batch cap', () => {
    const state = lotState(
      { dryer: { id: 'D004B', capacityBuPerHour: 500, fuelLitresPerBu: 0.02 } },
      { quantity: 20_000, valueCents: 20_000 * 500 },
    );
    const result = applyAutomationEffect(
      state,
      'grain_dryer_controller',
      state.clock,
    );
    const lot = result.state.inventory.find((item) => item.id === 'L-DRYER');
    expect(lot?.moisturePct).toBeGreaterThan(15);
    const note = result.notes.find(
      (candidate) => candidate.code === 'AUTOMATION_GRAIN_DRIED',
    );
    expect(note?.message).toContain(`cap ${MAX_DRYER_BUSHELS_PER_CALL}`);
  });
});

describe('DRYER-007 a single nightly grade-ageing writer for bushel lots', () => {
  test('a stored grain lot ages its grade from the persisted storage date', () => {
    const state = lotState(
      {},
      {
        id: 'L-AGE',
        grade: 'US No. 1',
        storageQuality: {
          storedYearIndex: 0,
          storedDay: 1,
          handlingClass: 'grain',
          storageLossPct: 0,
        },
      },
    );
    const lot = state.inventory.find((item) => item.id === 'L-AGE');
    expect(lot).toBeDefined();
    const aged = ageStoredGrainGradesNight([lot as NonNullable<typeof lot>], {
      ...state.clock,
      yearIndex: 0,
      day: 65,
    });
    expect(aged[0]?.grade).toBe('US No. 2');
  });

  test('a lot owned by the storability sweep is not regraded a second time', () => {
    const lot = lotState(
      {},
      {
        id: 'L-OWNED',
        grade: 'US No. 1',
        storageQuality: {
          storedYearIndex: 0,
          storedDay: 1,
          handlingClass: 'grain',
          storability: 0.8,
          storageLossPct: 0,
        },
      },
    ).inventory.find((item) => item.id === 'L-OWNED') as NonNullable<
      FarmState['inventory'][number]
    >;
    const aged = ageStoredGrainGradesNight([lot], {
      ...lotState().clock,
      yearIndex: 0,
      day: 200,
    });
    expect(aged[0]?.grade).toBe('US No. 1');
  });
});

describe('DRYER-011 every wet grain lot leaves harvest with a holding clock', () => {
  test('a wet corn lot is stamped even though it is neither oilseed nor dry bean', () => {
    const lot = lotState().inventory.find((item) => item.id === 'L-DRYER');
    expect(lot).toBeDefined();
    const clocked = withWetHoldingClockAtHarvest(
      lot as NonNullable<typeof lot>,
      {
        moisturePct: 20,
        safeStorageMoisturePct: 15,
        shortTermHoldingHoursMin: 24,
      },
    );
    expect(clocked.wetHoldingHours).toBe(0);
    expect(clocked.wetHoldingLimitHours).toBe(24);
  });

  test('the harvest completion path passes moisture for every crop', () => {
    const source = readFileSync(
      new URL(
        '../../../src/farmbench/engine/crop-completion-harvest.ts',
        import.meta.url,
      ),
      'utf8',
    );
    expect(source).toContain('moisturePct: settledHarvestMoisturePct');
  });
});

describe('DRYER-012 dryer disposal uses the canonical resale seam', () => {
  const dryer: NonNullable<FarmState['dryer']> = {
    id: 'D012',
    capacityBuPerHour: 500,
    fuelLitresPerBu: 0.02,
    fullResaleValueCents: 1_000_000,
    conditionPct: 80,
  };

  test('gross and net follow the shared auction basis', () => {
    expect(dryerResaleValueCents(dryer)).toBe(800_000);
    const settlement = dryerAuctionSettlement(dryer);
    expect(settlement.grossCents).toBe(800_000);
    expect(settlement.commissionCents).toBe(
      Math.round(800_000 * AUCTION_COMMISSION_RATE),
    );
    expect(settlement.netCents).toBe(
      800_000 - settlement.commissionCents - AUCTION_TRANSPORT_CENTS,
    );
  });

  test('disposal drops the asset once', () => {
    const state = lotState({ dryer });
    const disposed = withDryerDisposed(state);
    expect(disposed.dryer).toBeUndefined();
    expect(withDryerDisposed(disposed)).toBe(disposed);
  });
});

describe('DRYER-013 sale grading uses the published threshold', () => {
  test('the sell-spot handler imports the shared constant, not a literal', () => {
    const source = readFileSync(
      new URL(
        '../../../src/farmbench/tools/registry/markets-tool-sell-spot.ts',
        import.meta.url,
      ),
      'utf8',
    );
    expect(source).toContain('SAMPLE_GRADE_MYCOTOXIN_THRESHOLD');
    expect(source).not.toContain('mycotoxinRisk >= 50');
  });
});
