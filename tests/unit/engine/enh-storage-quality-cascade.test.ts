/**
 * ROOT-STORAGE-QUALITY: one lot's persisted storage quality must price it at
 * every outlet instead of being dropped or re-derived between hops.
 *
 * The trace these tests pin: harvest stamps moisture/grade/storage record ->
 * bin entry persists the record and continues the wet clock -> storage days
 * decay the persisted lot -> aeration/drying rewrite the persisted lot ->
 * out-turn/move keep the record -> settlement (elevator, spot, direct,
 * processor, feed) reads that same lot.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  effectiveGradeForLot,
  grainStorageRiskReadout,
  mycotoxinRiskContextForLot,
  mycotoxinRiskIndex,
} from '../../../src/farmbench/engine/drying.ts';
import {
  lotQualityPricingInputs,
  settledLotPriceCents,
} from '../../../src/farmbench/engine/market-sale-paths.ts';
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import {
  createMarketState,
  marketCrop,
  marketPrice,
  sellSpotLot,
  spotQuoteForLot,
} from '../../../src/farmbench/engine/markets.ts';
import {
  buildPostharvestLine,
  processHarvestLot,
} from '../../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-storage-quality-cascade]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-storage-quality-cascade';

/**
 * Lot shape with the aeration metadata this test reads. The field is declared
 * by a module augmentation in storage-logistics; spelling it here keeps the
 * assertion typed without depending on augmentation visibility in tests.
 */
type QualityLot = FarmState['inventory'][number] & {
  readonly aerationEquilibriumTargetPct?: number;
};

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invoke(name: string, state: FarmState, args: unknown) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function data(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function withLot(
  state: FarmState,
  lot: FarmState['inventory'][number],
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory.filter(
        (candidate) => candidate.productId !== lot.productId,
      ),
      lot,
    ],
  };
}

function wetCornLot(overrides: Partial<QualityLot> = {}): QualityLot {
  return {
    id: 'L-Q',
    productId: 'corn',
    quantity: 500,
    unit: 'bu',
    valueCents: 300_000,
    grade: 'US No. 1',
    moisturePct: 20,
    storageStructureId: 'grain_bin_hopper',
    grainTemperatureC: 30,
    wetHoldingHours: 10,
    wetHoldingLimitHours: 48,
    storageQuality: {
      cropId: 'corn',
      handlingClass: 'grain',
      storedYearIndex: 0,
      storedDay: 42,
      storageLossPct: 0,
    },
    ...overrides,
  };
}

function nightOnce(state: FarmState): FarmState {
  return createMarketSystem().run(state, {
    completedClock: state.clock,
    seed: SEED,
  }) as FarmState;
}

/**
 * The elevator's settlement quote for one lot: exactly the shared authority
 * `settle_elevator` feeds (effective persisted grade plus lot-carried quality
 * inputs against the market quote), without the tool-only inspection reveal.
 */
function elevatorSettlementQuote(state: FarmState, lotId: string) {
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) throw new Error(`lot ${lotId} missing`);
  const market = state.market ?? createMarketState();
  return settledLotPriceCents({
    quantity: lot.quantity,
    valueCents: lot.valueCents,
    grade: effectiveGradeForLot(lot),
    ...lotQualityPricingInputs(lot, false),
    marketPriceCentsPerUnit: marketPrice(market, marketCrop(lot.productId)),
  });
}

function advanceNight(state: FarmState): FarmState {
  return {
    ...nightOnce(state),
    clock: { ...state.clock, day: state.clock.day + 1, phase: 'night' },
  };
}

describe('storage quality cascade', () => {
  test('wet grain held in a bin decays, grades down and prices lower at every outlet', () => {
    const base = baseState();
    const state = withLot(
      {
        ...base,
        clock: { ...base.clock, yearIndex: 0, day: 100, phase: 'night' },
        runConfig: { rulesetId: 'realism_v1' },
      },
      wetCornLot(),
    );
    // Every grain outlet resolves the same persisted lot: the elevator and
    // spot share spotQuoteForLot/sellSpotLot, the direct channel (and the
    // processor buyer behind it) goes through sell_direct, and the feed exit
    // for a grain lot is its graded settlement. Capture each before decay.
    const beforeQuote = spotQuoteForLot(state, 'L-Q').priceCentsPerUnit;
    const beforeSpot = sellSpotLot(
      state,
      'L-Q',
      'corn',
      100,
      beforeQuote,
      state.clock,
    ).grossRevenueCents;
    const beforeDirect = data(
      invoke('sell_direct', state, {
        channel: 'direct_csa',
        crop: 'corn',
        quantity: 100,
        lotId: 'L-Q',
      }),
    )['revenueCents'] as number;
    const beforeElevator = elevatorSettlementQuote(
      state,
      'L-Q',
    ).gradeAdjustedMarketPriceCents;
    expect(elevatorSettlementQuote(state, 'L-Q').grade).toBe('US No. 1');

    const held = advanceNight(advanceNight(state));
    const lot = held.inventory.find((candidate) => candidate.id === 'L-Q');
    if (lot === undefined) throw new Error('lot vanished while stored');
    expect(lot.quantity).toBeLessThan(500);
    expect(lot.grade).not.toBe('US No. 1');
    expect(effectiveGradeForLot(lot)).toBe('sample');
    // The storage record survives the Night shrink instead of being dropped.
    expect(lot.storageQuality?.cropId).toBe('corn');
    expect(lot.storageQuality?.storedDay).toBe(42);

    const afterQuote = spotQuoteForLot(held, 'L-Q').priceCentsPerUnit;
    const afterSpot = sellSpotLot(
      held,
      'L-Q',
      'corn',
      100,
      afterQuote,
      held.clock,
    ).grossRevenueCents;
    const afterDirect = data(
      invoke('sell_direct', held, {
        channel: 'direct_csa',
        crop: 'corn',
        quantity: 100,
        lotId: 'L-Q',
      }),
    )['revenueCents'] as number;
    expect(afterQuote).toBeLessThan(beforeQuote);
    expect(afterSpot).toBeLessThan(beforeSpot);
    expect(afterDirect).toBeLessThan(beforeDirect);
    // The elevator outlet reads the same persisted lot: the settlement grade
    // is `sample` and the grade-adjusted quote fell with it.
    const afterElevator = elevatorSettlementQuote(held, 'L-Q');
    expect(afterElevator.grade).toBe('sample');
    expect(afterElevator.gradeAdjustedMarketPriceCents).toBeLessThan(
      beforeElevator,
    );
  });

  test('persisted storage loss prices the processor and feed outlets', () => {
    const base = baseState();
    const built = buildPostharvestLine(base, 'wash_pack', base.clock);
    if (!built.ok) throw new Error('post-harvest line build failed');
    const line = built.state.structures.find((entry) =>
      entry.id.startsWith('POST-'),
    );
    if (line === undefined) throw new Error('post-harvest line missing');
    const potato = (lossPct: number): FarmState['inventory'][number] => ({
      id: 'L-PROC',
      productId: 'potato',
      quantity: 1_000,
      unit: 'kg',
      valueCents: 400_000,
      storageQuality: {
        cropId: 'potato',
        handlingClass: 'produce',
        storageLossPct: lossPct,
      },
    });
    const processedGrade = (lossPct: number): string | null | undefined => {
      const state = withLot(built.state, potato(lossPct));
      const result = processHarvestLot(state, 'L-PROC', line.id, state.clock);
      if (!result.ok) throw new Error(`processing failed: ${result.code}`);
      return result.state.inventory.find((entry) =>
        entry.id.startsWith('L-PROC-GRADED'),
      )?.grade;
    };
    expect(processedGrade(0.3)).not.toBe(processedGrade(0.02));

    const hay = (lossPct: number): FarmState['inventory'][number] => ({
      id: 'L-FEED',
      productId: 'hay',
      quantity: 1_000,
      unit: 'kg',
      valueCents: 100_000,
      grade: 'US No. 1',
      storageQuality: {
        cropId: 'alfalfa',
        handlingClass: 'forage',
        storageLossPct: lossPct,
      },
    });
    const foragePrice = (lossPct: number): number => {
      const result = invoke('sell_forage', withLot(base, hay(lossPct)), {
        product: 'hay',
        quantityKg: 1_000,
        lotId: 'L-FEED',
      });
      expect(result.code).toBe('OK');
      return data(result)['priceCentsPerKg'] as number;
    };
    expect(foragePrice(0.3)).toBeLessThan(foragePrice(0));
  });

  test('aeration/drying changes the persisted lot, not a local copy', () => {
    const base = baseState();
    const original = wetCornLot({
      moisturePct: 22,
      storageQuality: {
        cropId: 'corn',
        handlingClass: 'grain',
        storedYearIndex: 0,
        storedDay: 30,
        storageLossPct: 0.05,
      },
    });
    const state = withLot(
      {
        ...base,
        clock: { ...base.clock, yearIndex: 0, day: 100, phase: 'morning' },
      },
      original,
    );

    const aerated = invoke('manage_storage', state, {
      action: 'aerate',
      lotId: 'L-Q',
      airflowHours: 24,
    });
    expect(aerated.code).toBe('OK');
    const aerationData = data(aerated);
    const aeratedLot = aerated.state.inventory.find(
      (candidate) => candidate.id === 'L-Q',
    ) as QualityLot | undefined;
    if (aeratedLot === undefined) throw new Error('aerated lot missing');
    // The persisted lot is the one the readout reports; the input lot is
    // untouched (the engine returns state, it does not mutate in place).
    expect(aeratedLot.moisturePct).toBe(aerationData['moisturePct'] as number);
    // Aeration records the resolved fan air separately; the bin's own grain
    // temperature reading is never overwritten with it.
    expect(aeratedLot.grainTemperatureC).toBe(original.grainTemperatureC);
    expect(aeratedLot.lastAerationAir?.airTemperatureC).toBe(
      aerationData['airTemperatureC'] as number,
    );
    expect(aeratedLot.aerationEquilibriumTargetPct).toBe(
      aerationData['equilibriumMoisturePct'] as number,
    );
    // The storage record's moisture copy moves with the fan, and aeration is
    // not a wet-clock reset: the lot still carries the hours it accumulated.
    expect(aeratedLot.storageQuality?.moisturePct).toBe(
      aerationData['moisturePct'] as number,
    );
    expect(aeratedLot.wetHoldingHours).toBe(original.wetHoldingHours);
    expect(original.grainTemperatureC).toBe(30);
    expect(original.moisturePct).toBe(22);
    // Settlement reads the persisted equilibrium target: the same lot scored
    // with and without it differs, so the target is not write-only metadata.
    const context = mycotoxinRiskContextForLot(aeratedLot);
    expect(context.equilibriumMoisturePct).toBe(
      aerationData['equilibriumMoisturePct'] as number,
    );
    const { equilibriumMoisturePct: _eq, ...withoutEquilibrium } = context;
    const moisture = aeratedLot.moisturePct as number;
    const hours = aeratedLot.wetHoldingHours ?? 0;
    const temperature = aeratedLot.grainTemperatureC as number;
    expect(
      mycotoxinRiskIndex(moisture, temperature, hours, context),
    ).toBeLessThan(
      mycotoxinRiskIndex(moisture, temperature, hours, withoutEquilibrium),
    );
    expect(
      grainStorageRiskReadout(aeratedLot, temperature).mycotoxinRiskIndex,
    ).toBe(mycotoxinRiskIndex(moisture, temperature, hours, context));

    const dried = invoke('manage_storage', aerated.state, {
      action: 'dry_batch',
      lotId: 'L-Q',
      targetMoisturePct: 15,
    });
    expect(dried.code).toBe('OK');
    const driedLot = dried.state.inventory.find(
      (candidate) => candidate.id === 'L-Q',
    );
    if (driedLot === undefined) throw new Error('dried lot missing');
    expect(driedLot.moisturePct).toBe(15);
    // Drying reconditions the lot: the storage record's moisture copy, loss
    // share and aging clock all move to the post-dry truth.
    expect(driedLot.storageQuality?.moisturePct).toBe(15);
    expect(driedLot.storageQuality?.storageLossPct).toBe(0);
    expect(driedLot.storageQuality?.storedDay).toBe(100);
    expect(data(dried)['storageQualityClockDay']).toBe(100);
    // The dryer ended the aeration approach: the pre-fan equilibrium is no
    // longer the air this lot tracks, and a stale lower value would underprice
    // its later mould risk at the outlets.
    expect(
      (driedLot as QualityLot).aerationEquilibriumTargetPct,
    ).toBeUndefined();
  });

  test('a lot moved bin-to-bin keeps its quality', () => {
    const base = baseState();
    const state = withLot(
      {
        ...base,
        clock: { ...base.clock, yearIndex: 0, day: 100, phase: 'morning' },
        structures: [
          ...base.structures.map((structure) =>
            structure.id === 'grain_bin_hopper'
              ? { ...structure, capacity: 100_000 }
              : structure,
          ),
          {
            id: 'BIN-B',
            name: 'Second bin',
            capacity: 50_000,
            capacityUnit: 'bu',
            condition: 100,
            resaleValueCents: 100_000,
          },
        ],
      },
      wetCornLot({
        grainTemperatureC: 28,
        aerationEquilibriumTargetPct: 13.5,
        coStoredMateRiskIndexes: [40],
      }),
    );
    const before = state.inventory.find((lot) => lot.id === 'L-Q') as
      | QualityLot
      | undefined;
    if (before === undefined) throw new Error('lot missing');
    const moved = invoke('manage_storage', state, {
      action: 'move',
      lotId: 'L-Q',
      structureId: 'BIN-B',
    });
    expect(moved.code).toBe('OK');
    const after = moved.state.inventory.find((lot) => lot.id === 'L-Q') as
      | QualityLot
      | undefined;
    if (after === undefined) throw new Error('moved lot missing');
    expect(after.storageStructureId).toBe('BIN-B');
    expect(after.storageQuality).toEqual(before.storageQuality);
    expect(after.moisturePct).toBe(before.moisturePct);
    expect(after.grade).toBe(before.grade);
    expect(after.grainTemperatureC).toBe(before.grainTemperatureC);
    expect(after.wetHoldingHours).toBe(before.wetHoldingHours);
    expect(after.aerationEquilibriumTargetPct).toBe(
      before.aerationEquilibriumTargetPct,
    );
    // Only the stale co-storage stamp is cleared: the mates changed.
    expect(after.coStoredMateRiskIndexes).toBeUndefined();
  });

  test('bin entry persists the storage record and continues the wet clock', () => {
    const base = baseState();
    const {
      storageStructureId: _unstored,
      storageQuality: _noQuality,
      ...unstoredLot
    } = wetCornLot({ moisturePct: 22, wetHoldingHours: 10 });
    const state = withLot(
      {
        ...base,
        clock: { ...base.clock, yearIndex: 0, day: 100, phase: 'morning' },
        structures: base.structures.map((structure) =>
          structure.id === 'grain_bin_hopper'
            ? { ...structure, capacity: 100_000 }
            : structure,
        ),
      },
      unstoredLot,
    );
    const stored = invoke('store_grain', state, {
      lotId: 'L-Q',
      structureId: 'grain_bin_hopper',
    });
    expect(stored.code).toBe('OK');
    const lot = stored.state.inventory.find(
      (candidate) => candidate.id === 'L-Q',
    );
    if (lot === undefined) throw new Error('stored lot missing');
    // Bin entry is a continuation, not a reset, of the harvest wet clock.
    expect(lot.wetHoldingHours).toBe(10);
    expect(lot.storageQuality?.storedDay).toBe(100);
    expect(lot.storageQuality?.handlingClass).toBe('grain');
    expect(lot.storageQuality?.cropId).toBe('corn');
  });

  test('bin entry refuses mixing handling classes in one bin', () => {
    const base = baseState();
    const resident: FarmState['inventory'][number] = {
      id: 'L-RESIDENT',
      productId: 'corn',
      quantity: 1_000,
      unit: 'bu',
      valueCents: 500_000,
      grade: 'US No. 1',
      moisturePct: 14,
      storageStructureId: 'grain_bin_hopper',
      storageQuality: {
        cropId: 'corn',
        handlingClass: 'grain',
        storedYearIndex: 0,
        storedDay: 1,
        storageLossPct: 0,
      },
    };
    const intruder: FarmState['inventory'][number] = {
      id: 'L-OIL',
      productId: 'sunflower',
      quantity: 1_000,
      unit: 'lb',
      valueCents: 25_000,
      grade: 'US No. 1',
      moisturePct: 8,
      storageQuality: {
        cropId: 'sunflower',
        handlingClass: 'oilseed',
        storedYearIndex: 0,
        storedDay: 1,
        storageLossPct: 0,
      },
    };
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: 100, phase: 'morning' },
      structures: base.structures.map((structure) =>
        structure.id === 'grain_bin_hopper'
          ? { ...structure, capacity: 100_000 }
          : structure,
      ),
      inventory: [resident, intruder],
    };
    const result = invoke('store_grain', state, {
      lotId: 'L-OIL',
      structureId: 'grain_bin_hopper',
    });
    expect(result.code).toBe('BIN_HANDLING_CLASS_MISMATCH');
    expect(result.state).toBe(state);
  });

  test('moving a record-less lot into a bin starts its storage record', () => {
    const base = baseState();
    const {
      storageStructureId: _unstored,
      storageQuality: _noQuality,
      ...unstored
    } = wetCornLot({ grainTemperatureC: 27 });
    const state = withLot(
      {
        ...base,
        clock: { ...base.clock, yearIndex: 0, day: 120, phase: 'morning' },
        structures: base.structures.map((structure) =>
          structure.id === 'grain_bin_hopper'
            ? { ...structure, capacity: 100_000 }
            : structure,
        ),
      },
      unstored,
    );
    const moved = invoke('manage_storage', state, {
      action: 'move',
      lotId: 'L-Q',
      structureId: 'grain_bin_hopper',
    });
    expect(moved.code).toBe('OK');
    const lot = moved.state.inventory.find(
      (candidate) => candidate.id === 'L-Q',
    );
    if (lot === undefined) throw new Error('moved lot missing');
    expect(lot.storageStructureId).toBe('grain_bin_hopper');
    expect(lot.storageQuality?.storedDay).toBe(120);
    expect(lot.storageQuality?.handlingClass).toBe('grain');
    expect(lot.moisturePct).toBe(20);
    expect(lot.grainTemperatureC).toBe(27);
  });

  test('a capacity-capped dry batch keeps the overflow quality in the record', () => {
    const base = baseState();
    const state = withLot(
      {
        ...base,
        clock: { ...base.clock, yearIndex: 0, day: 100, phase: 'morning' },
      },
      wetCornLot({
        quantity: 8_000,
        valueCents: 4_800_000,
        moisturePct: 22,
        storageQuality: {
          cropId: 'corn',
          handlingClass: 'grain',
          storedYearIndex: 0,
          storedDay: 10,
          storageLossPct: 0.04,
        },
      }),
    );
    const dried = invoke('manage_storage', state, {
      action: 'dry_batch',
      lotId: 'L-Q',
      targetMoisturePct: 15,
    });
    expect(dried.code).toBe('CAPACITY_EXCEEDED');
    const lot = dried.state.inventory.find(
      (candidate) => candidate.id === 'L-Q',
    );
    if (lot === undefined) throw new Error('dried lot missing');
    // Only the accepted bushels reached the target; the merged lot is wetter
    // and its record must say so instead of copying the dried slice.
    expect(lot.moisturePct).toBeGreaterThan(15);
    expect(lot.storageQuality?.moisturePct ?? null).toBe(
      lot.moisturePct ?? null,
    );
    expect(lot.storageQuality?.storageLossPct ?? 0).toBeGreaterThan(0);
    expect(lot.storageQuality?.storageLossPct ?? 0).toBeLessThan(0.04);
    expect(lot.storageQuality?.storedDay).toBe(100);
    // The overflow is still wet, so the merged lot keeps its wet clock.
    expect(lot.wetHoldingLimitHours).toBe(48);
  });
});
