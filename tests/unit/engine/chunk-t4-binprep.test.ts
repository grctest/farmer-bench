/** T4 — bin prep: sweeping, rodents, ground piles.
 *
 * Fail-before rationale (old tree): prep could not be chosen distinctly from
 * neglect — no StructureState prep fields, no prep_bin action, and the
 * spoilage fns took no multiplier, so a prepped-vs-unprepped Night gap was
 * always zero. Every gap assertion below fails on that tree and passes now.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { ToolInputError } from '../../../src/farmbench/core/errors.ts';
import {
  BIN_PREP_MULTIPLIER_BAITED,
  BIN_PREP_MULTIPLIER_PREPPED,
  OPEN_AIR_UNCOVERED_MULTIPLIER,
  OPEN_AIR_VERMIN_MULTIPLIER,
  openAirExposureLossBu,
  wetBinSpoilageBu,
} from '../../../src/farmbench/engine/drying.ts';
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import { applyStorageShrink } from '../../../src/farmbench/engine/markets.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  BIN_PREP_COST_CENTS,
  BIN_PREP_MULTIPLIER_UNPREPPED,
  BIN_PREP_OWNER_HOURS,
  binPrepSpoilageMultiplier,
  binSpoilageLossBu,
  grainQualityDecayBu,
  BIN_PREP_MULTIPLIER_BAITED as LOGISTICS_BAITED,
  BIN_PREP_MULTIPLIER_PREPPED as LOGISTICS_PREPPED,
  SILO_HEATING_LOSS_RATE_PER_DAY,
  siloHeatingLossBu,
} from '../../../src/farmbench/engine/storage-logistics.ts';
import { storageToolEntries } from '../../../src/farmbench/tools/registry/storage.ts';

const catalog = await loadCatalogBundle();
const SEED = 'chunk-t4-binprep';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function manageStorage(state: FarmState, args: unknown) {
  const entry = storageToolEntries.find(
    (candidate) => candidate.tool.name === 'manage_storage',
  );
  if (entry === undefined) throw new Error('missing manage_storage tool');
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

function storeGrain(state: FarmState, args: unknown) {
  const entry = storageToolEntries.find(
    (candidate) => candidate.tool.name === 'store_grain',
  );
  if (entry === undefined) throw new Error('missing store_grain tool');
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

/** Big-bin Night state: two 10_000 bu lots, one prepped bin + one neglected. */
function nightPairState(rulesetId: 'standard' | 'realism_v1'): FarmState {
  const base = baseState();
  const clock = {
    ...base.clock,
    yearIndex: 0,
    day: 200,
    phase: 'night' as const,
  };
  return {
    ...base,
    clock,
    runConfig: { rulesetId },
    structures: [
      ...base.structures,
      {
        id: 'BIN-P',
        name: 'Prepped bin',
        capacity: 20_000,
        capacityUnit: 'bu',
        condition: 80,
        resaleValueCents: 800_000,
        lastBinPrepYearIndex: 0,
        lastBinPrepDay: 190,
        binBaited: true,
      },
      {
        id: 'BIN-U',
        name: 'Neglected bin',
        capacity: 20_000,
        capacityUnit: 'bu',
        condition: 70,
        resaleValueCents: 800_000,
      },
    ],
    inventory: [
      ...base.inventory,
      {
        id: 'L-P',
        productId: 'corn',
        quantity: 10_000,
        unit: 'bu',
        valueCents: 5_000_000,
        moisturePct: 15,
        storageStructureId: 'BIN-P',
      },
      {
        id: 'L-U',
        productId: 'corn',
        quantity: 10_000,
        unit: 'bu',
        valueCents: 5_000_000,
        moisturePct: 15,
        storageStructureId: 'BIN-U',
      },
    ],
  };
}

function nightTick(state: FarmState): FarmState {
  const system = createMarketSystem();
  return system.run(state, {
    completedClock: state.clock,
    seed: SEED,
  }) as FarmState;
}

// @lat: [[unit-engine#Engine unit tests#T4 pure math: defaults preserve behavior, prep moves the number]]
describe('T4 pure math: defaults preserve behavior, prep moves the number', () => {
  test('wet-bin default multiplier is the legacy number', () => {
    expect(wetBinSpoilageBu(1_000, 48, 0.001)).toBe(
      wetBinSpoilageBu(1_000, 48, 0.001, 1),
    );
    expect(wetBinSpoilageBu(1_000, 48, 0.001)).toBeGreaterThan(0);
  });

  test('prepped bin spoils less; baited less still', () => {
    const neglected = wetBinSpoilageBu(1_000, 48, 0.001);
    const prepped = wetBinSpoilageBu(
      1_000,
      48,
      0.001,
      BIN_PREP_MULTIPLIER_PREPPED,
    );
    const baited = wetBinSpoilageBu(
      1_000,
      48,
      0.001,
      BIN_PREP_MULTIPLIER_BAITED,
    );
    expect(prepped).toBeLessThan(neglected);
    expect(baited).toBeLessThan(prepped);
    expect(BIN_PREP_MULTIPLIER_PREPPED).toBe(LOGISTICS_PREPPED);
    expect(BIN_PREP_MULTIPLIER_BAITED).toBe(LOGISTICS_BAITED);
  });

  test('wet-bin rejects bad multipliers like it rejects bad rates', () => {
    expect(() => wetBinSpoilageBu(100, 2, 1.1)).toThrow(RangeError);
    expect(() => wetBinSpoilageBu(100, 2, 0.01, -0.5)).toThrow(RangeError);
    expect(() => wetBinSpoilageBu(100, 2, 0.01, 3.5)).toThrow(RangeError);
    expect(() => wetBinSpoilageBu(100, 2, 0.01, Number.NaN)).toThrow(
      RangeError,
    );
  });

  test('ground pile: covered tracks baseline, uncovered + vermin rot faster', () => {
    const baseline = openAirExposureLossBu(1_000, 10, 0.01);
    expect(openAirExposureLossBu(1_000, 10, 0.01, 1, 1, 1)).toBe(baseline);
    const uncovered = openAirExposureLossBu(
      1_000,
      10,
      0.01,
      1,
      OPEN_AIR_UNCOVERED_MULTIPLIER,
      1,
    );
    const vermin = openAirExposureLossBu(
      1_000,
      10,
      0.01,
      1,
      1,
      OPEN_AIR_VERMIN_MULTIPLIER,
    );
    const both = openAirExposureLossBu(
      1_000,
      10,
      0.01,
      1,
      OPEN_AIR_UNCOVERED_MULTIPLIER,
      OPEN_AIR_VERMIN_MULTIPLIER,
    );
    expect(uncovered).toBeGreaterThan(baseline);
    expect(vermin).toBeGreaterThan(baseline);
    expect(both).toBeGreaterThan(uncovered);
    expect(both).toBeGreaterThan(vermin);
  });

  test('storage decay + silo heating thread the prep multiplier', () => {
    expect(grainQualityDecayBu(1_000, 10, 0.01)).toBe(
      grainQualityDecayBu(1_000, 10, 0.01, 1),
    );
    expect(
      grainQualityDecayBu(1_000, 10, 0.01, LOGISTICS_PREPPED),
    ).toBeLessThan(grainQualityDecayBu(1_000, 10, 0.01));
    expect(siloHeatingLossBu(1_000, 10, 0.01, LOGISTICS_BAITED)).toBe(
      grainQualityDecayBu(1_000, 10, 0.01, LOGISTICS_BAITED),
    );
    expect(() => grainQualityDecayBu(100, 2, 0.01, -1)).toThrow(RangeError);
  });

  test('resolver: absent/partial/stale/future price as unprepped', () => {
    const clock = { yearIndex: 0, day: 200 };
    expect(binPrepSpoilageMultiplier(undefined, clock)).toBe(
      BIN_PREP_MULTIPLIER_UNPREPPED,
    );
    expect(
      binPrepSpoilageMultiplier(
        { lastBinPrepYearIndex: 0, lastBinPrepDay: 190, binBaited: true },
        clock,
      ),
    ).toBe(LOGISTICS_BAITED);
    expect(
      binPrepSpoilageMultiplier(
        { lastBinPrepYearIndex: 0, lastBinPrepDay: 190, binBaited: false },
        clock,
      ),
    ).toBe(LOGISTICS_PREPPED);
    // Stale (>180 d), future-dated, and partial records all read unprepped.
    expect(
      binPrepSpoilageMultiplier(
        { lastBinPrepYearIndex: 0, lastBinPrepDay: 1, binBaited: true },
        clock,
      ),
    ).toBe(BIN_PREP_MULTIPLIER_UNPREPPED);
    expect(
      binPrepSpoilageMultiplier(
        { lastBinPrepYearIndex: 0, lastBinPrepDay: 201, binBaited: true },
        clock,
      ),
    ).toBe(BIN_PREP_MULTIPLIER_UNPREPPED);
    expect(
      binPrepSpoilageMultiplier({ lastBinPrepDay: 190 } as never, clock),
    ).toBe(BIN_PREP_MULTIPLIER_UNPREPPED);
  });
});

// @lat: [[unit-engine#Engine unit tests#T4 prep_bin tool: one happy path, empty-ish gate, priced ritual]]
describe('T4 prep_bin tool: one happy path, empty-ish gate, priced ritual', () => {
  test('empty bin stamps the prep record and charges cash + hours', () => {
    const before = baseState();
    const cashBefore = before.finance.cashCents;
    const result = manageStorage(before, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data).toMatchObject({
      structureId: 'grain_bin_hopper',
      baited: true,
      costCents: BIN_PREP_COST_CENTS,
      ownerHours: BIN_PREP_OWNER_HOURS,
    });
    const stamped = result.state.structures.find(
      (structure) => structure.id === 'grain_bin_hopper',
    );
    expect(stamped).toMatchObject({
      lastBinPrepYearIndex: before.clock.yearIndex,
      lastBinPrepDay: before.clock.day,
      binBaited: true,
    });
    expect(result.state.finance.cashCents).toBe(
      cashBefore - BIN_PREP_COST_CENTS,
    );
    expect(() => assertStateInvariants(result.state)).not.toThrow();
  });

  test('baited:false persists; non-empty bin is VALIDATION_ERROR, not judgment', () => {
    const unbaited = manageStorage(baseState(), {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
      baited: false,
    });
    expect(unbaited.code).toBe('OK');
    expect(
      unbaited.state.structures.find(
        (structure) => structure.id === 'grain_bin_hopper',
      ),
    ).toMatchObject({ binBaited: false });

    const full: FarmState = {
      ...baseState(),
      inventory: [
        ...baseState().inventory,
        {
          id: 'L-FULL',
          productId: 'corn',
          quantity: 500,
          unit: 'bu',
          valueCents: 250_000,
          storageStructureId: 'grain_bin_hopper',
        },
      ],
    };
    const blocked = manageStorage(full, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
    });
    expect(blocked.code).toBe('VALIDATION_ERROR');
    expect(
      blocked.state.structures.find(
        (structure) => structure.id === 'grain_bin_hopper',
      )?.lastBinPrepYearIndex,
    ).toBeUndefined();
  });

  test('unknown structure, non-bin structure, and broke farms refuse cleanly', () => {
    expect(
      manageStorage(baseState(), {
        action: 'prep_bin',
        structureId: 'nope',
      }).code,
    ).toBe('VALIDATION_ERROR');
    expect(
      manageStorage(baseState(), { action: 'prep_bin', structureId: 'barn' })
        .code,
    ).toBe('VALIDATION_ERROR');
    const broke: FarmState = {
      ...baseState(),
      finance: { ...baseState().finance, cashCents: 0 },
    };
    expect(
      manageStorage(broke, {
        action: 'prep_bin',
        structureId: 'grain_bin_hopper',
      }).code,
    ).toBe('INSUFFICIENT_FUNDS');
  });
});

// @lat: [[unit-engine#Engine unit tests#T4 invariants: prep fields optional, bounded, presence-agnostic]]
describe('T4 invariants: prep fields optional, bounded, presence-agnostic', () => {
  test('absent prep fields pass; partial/broken records throw', () => {
    expect(() => assertStateInvariants(baseState())).not.toThrow();
    const partial: FarmState = {
      ...baseState(),
      structures: baseState().structures.map((structure) =>
        structure.id === 'grain_bin_hopper'
          ? { ...structure, lastBinPrepYearIndex: 0 }
          : structure,
      ),
    };
    expect(() => assertStateInvariants(partial)).toThrow(TypeError);
    const badDay: FarmState = {
      ...baseState(),
      structures: baseState().structures.map((structure) =>
        structure.id === 'grain_bin_hopper'
          ? { ...structure, lastBinPrepYearIndex: 0, lastBinPrepDay: 400 }
          : structure,
      ),
    };
    expect(() => assertStateInvariants(badDay)).toThrow(TypeError);
    const badBait: FarmState = {
      ...baseState(),
      structures: baseState().structures.map((structure) =>
        structure.id === 'grain_bin_hopper'
          ? { ...structure, binBaited: 'yes' as unknown as boolean }
          : structure,
      ),
    };
    expect(() => assertStateInvariants(badBait)).toThrow(TypeError);
  });
});

// @lat: [[unit-engine#Engine unit tests#T4 live path: Night tick moves the prepped-vs-unprepped gap]]
describe('T4 live path: Night tick moves the prepped-vs-unprepped gap', () => {
  test('realism_v1 Night: prepped lot keeps more grain than unprepped', () => {
    const after = nightTick(nightPairState('realism_v1'));
    const kept = (id: string) =>
      after.inventory.find((lot) => lot.id === id)?.quantity ?? Number.NaN;
    expect(kept('L-P')).toBeLessThan(10_000);
    expect(kept('L-U')).toBeLessThan(10_000);
    expect(kept('L-P')).toBeGreaterThan(kept('L-U'));
    // Prepped bins use the shared bin-spoilage loss helper with the baited
    // prep multiplier; unprepped bins take the differentiated decay path.
    expect(kept('L-P')).toBe(
      10_000 - binSpoilageLossBu(10_000, 1, 0.001, LOGISTICS_BAITED),
    );
    expect(kept('L-U')).toBe(10_000 - grainQualityDecayBu(10_000, 1, 0.001, 1));
    expect(() => assertStateInvariants(after)).not.toThrow();
  });

  test('realism_v1 Night: decay vs flat paths split at boundary quantities', () => {
    // 2_500 bu separates the formulas: flat keeps 2_498, the prep-issue
    // decay path keeps 2_497. This pins which branch each bin takes.
    const base = nightPairState('realism_v1');
    const state: FarmState = {
      ...base,
      inventory: [
        ...base.inventory.filter((lot) => lot.id !== 'L-P' && lot.id !== 'L-U'),
        {
          id: 'L-P2',
          productId: 'corn',
          quantity: 2_500,
          unit: 'bu',
          valueCents: 1_250_000,
          moisturePct: 15,
          storageStructureId: 'BIN-P',
        },
        {
          id: 'L-U2',
          productId: 'corn',
          quantity: 2_500,
          unit: 'bu',
          valueCents: 1_250_000,
          moisturePct: 15,
          storageStructureId: 'BIN-U',
        },
      ],
    };
    const after = nightTick(state);
    const kept = (id: string) =>
      after.inventory.find((lot) => lot.id === id)?.quantity ?? Number.NaN;
    expect(kept('L-P2')).toBe(
      2_500 - binSpoilageLossBu(2_500, 1, 0.001, LOGISTICS_BAITED),
    );
    expect(kept('L-U2')).toBe(2_500 - grainQualityDecayBu(2_500, 1, 0.001, 1));
    expect(kept('L-P2')).toBeGreaterThan(kept('L-U2'));
    expect(() => assertStateInvariants(after)).not.toThrow();
  });

  test('standard Night: bin prep still differentiates equivalent bins', () => {
    const after = nightTick(nightPairState('standard'));
    const kept = (id: string) =>
      after.inventory.find((lot) => lot.id === id)?.quantity ?? Number.NaN;
    expect(kept('L-P')).toBeGreaterThan(kept('L-U'));
    expect(kept('L-P')).toBe(
      10_000 - binSpoilageLossBu(10_000, 1, 0.001, LOGISTICS_BAITED),
    );
    expect(
      after.notices.filter((notice) => notice.code === 'SILO_HEATING'),
    ).toHaveLength(0);
  });

  test('prep cost beats avoided loss at sane grain values', () => {
    // 5_000 bu at $5/bu; one Night at the legacy 0.001 shrink rate.
    const priceCentsPerBu = 500;
    const qty = 5_000;
    const unpreppedLossBu = qty - Math.round(qty * (1 - 0.001));
    const preppedLossBu =
      qty - Math.round(qty * (1 - 0.001 * LOGISTICS_BAITED));
    const savedPerNightBu = unpreppedLossBu - preppedLossBu;
    expect(savedPerNightBu).toBeGreaterThan(0);
    const savedPerNightCents = savedPerNightBu * priceCentsPerBu;
    // Ritual pays back within two Nights; a 30-night month saves ~18x its cost.
    expect(savedPerNightCents * 2).toBeGreaterThan(BIN_PREP_COST_CENTS);
    expect(savedPerNightCents * 30).toBeGreaterThan(BIN_PREP_COST_CENTS * 10);
  });
});

// @lat: [[unit-engine#Engine unit tests#T4 Night decay paths: wet-bin silo loss and staged open-air loss]]
describe('T4 Night decay paths: wet-bin silo loss and staged open-air loss', () => {
  test('wet-bin lots take the silo path and raise SILO_HEATING only when hot and long-held', () => {
    const base = baseState();
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: 200, phase: 'night' as const },
      runConfig: { rulesetId: 'standard' },
      structures: [
        ...base.structures,
        {
          id: 'BIN-W',
          name: 'Wet bin',
          capacity: 20_000,
          capacityUnit: 'bu',
          condition: 70,
          resaleValueCents: 800_000,
        },
      ],
      inventory: [
        ...base.inventory,
        {
          id: 'L-W',
          productId: 'corn',
          quantity: 10_000,
          unit: 'bu',
          valueCents: 5_000_000,
          moisturePct: 22,
          storageStructureId: 'BIN-W',
          wetHoldingHours: 30,
          wetHoldingLimitHours: 24,
        },
      ],
    };
    const after = nightTick(state);
    expect(after.inventory.find((lot) => lot.id === 'L-W')?.quantity).toBe(
      10_000 -
        siloHeatingLossBu(10_000, 1, 0.001, 1) -
        siloHeatingLossBu(10_000, 1, SILO_HEATING_LOSS_RATE_PER_DAY, 1),
    );
    const heating = after.notices.filter(
      (notice) => notice.code === 'SILO_HEATING',
    );
    expect(heating).toHaveLength(1);
    expect(heating[0]).toMatchObject({ code: 'SILO_HEATING' });
    expect(() => assertStateInvariants(after)).not.toThrow();
  });

  test('cool or brief wet holding takes the silo path without a heating notice', () => {
    const base = baseState();
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: 200, phase: 'night' as const },
      runConfig: { rulesetId: 'standard' },
      structures: [
        ...base.structures,
        {
          id: 'BIN-W',
          name: 'Wet bin',
          capacity: 20_000,
          capacityUnit: 'bu',
          condition: 70,
          resaleValueCents: 800_000,
        },
      ],
      inventory: [
        ...base.inventory,
        {
          id: 'L-W-COOL',
          productId: 'corn',
          quantity: 10_000,
          unit: 'bu',
          valueCents: 5_000_000,
          moisturePct: 20,
          storageStructureId: 'BIN-W',
          wetHoldingHours: 100,
          wetHoldingLimitHours: 24,
        },
      ],
    };
    const after = nightTick(state);
    expect(after.inventory.find((lot) => lot.id === 'L-W-COOL')?.quantity).toBe(
      10_000 - siloHeatingLossBu(10_000, 1, 0.001, 1),
    );
    expect(
      after.notices.filter((notice) => notice.code === 'SILO_HEATING'),
    ).toHaveLength(0);
  });

  test('staged lots outside a bushel bin take the open-air path', () => {
    const base = baseState();
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: 200, phase: 'night' as const },
      runConfig: { rulesetId: 'standard' },
      inventory: [
        ...base.inventory,
        {
          id: 'L-S',
          productId: 'corn',
          quantity: 10_000,
          unit: 'bu',
          valueCents: 5_000_000,
          moisturePct: 15,
        },
      ],
    };
    const after = nightTick(state);
    // Unstored grain with a recorded moisture sits out a staging delay and
    // degrades via open-air exposure for the Night it waits.
    expect(after.inventory.find((lot) => lot.id === 'L-S')?.quantity).toBe(
      10_000 - openAirExposureLossBu(10_000, 1, 0.001, 1),
    );
    expect(
      after.notices.filter((notice) => notice.code === 'SILO_HEATING'),
    ).toHaveLength(0);
    expect(() => assertStateInvariants(after)).not.toThrow();
  });
});

// @lat: [[unit-engine#Engine unit tests#storage tool wiring: dryer caps, bin entry, and lot moves]]
describe('storage tool wiring: dryer caps, bin entry, and lot moves', () => {
  function dryLotState(quantity: number, moisturePct: number): FarmState {
    const base = baseState();
    return {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-DRY',
          productId: 'corn',
          quantity,
          unit: 'bu',
          valueCents: quantity * 500,
          moisturePct,
        },
      ],
    };
  }

  function moveLotState(): FarmState {
    const base = baseState();
    return {
      ...base,
      structures: [
        ...base.structures,
        {
          id: 'BIN-A',
          name: 'Bin A',
          capacity: 1_000,
          capacityUnit: 'bu',
          condition: 80,
          resaleValueCents: 1_000,
        },
        {
          id: 'BIN-B',
          name: 'Bin B',
          capacity: 1_000,
          capacityUnit: 'bu',
          condition: 80,
          resaleValueCents: 1_000,
        },
        {
          id: 'BIN-C',
          name: 'Bin C',
          capacity: 300,
          capacityUnit: 'bu',
          condition: 80,
          resaleValueCents: 1_000,
        },
      ],
      inventory: [
        ...base.inventory,
        {
          id: 'L-MOVE',
          productId: 'corn',
          quantity: 400,
          unit: 'bu',
          valueCents: 200_000,
          storageStructureId: 'BIN-A',
        },
      ],
    };
  }

  test('over-capacity dry_batch dries only the accepted bushels', () => {
    const before = dryLotState(10_000, 20);
    const result = manageStorage(before, {
      action: 'dry_batch',
      lotId: 'L-DRY',
      targetMoisturePct: 15,
    });
    expect(result.code).toBe('CAPACITY_EXCEEDED');
    const data = result.data as Record<string, unknown>;
    // Default provisional dryer: 500 bu/hr x 10 hr window.
    expect(data).toMatchObject({
      requestedBu: 10_000,
      acceptedBu: 5_000,
      overflowBu: 5_000,
      capacityBuPerHour: 500,
      availableHours: 10,
    });
    const driedAccepted = (5_000 * (100 - 20)) / (100 - 15);
    // Whole-bushel accounting rounds the merged lot to a safe integer.
    expect(data['mergedQuantityBu']).toBe(Math.round(driedAccepted + 5_000));
    const lot = result.state.inventory.find((item) => item.id === 'L-DRY');
    expect(lot?.quantity).toBe(Math.round(driedAccepted + 5_000));
    expect(lot?.moisturePct).toBe(17.6);
    // Drying charge covers only the accepted bushels at the catalog rate.
    expect(result.state.finance.cashCents).toBe(
      before.finance.cashCents - 30_000,
    );
    expect(() => assertStateInvariants(result.state)).not.toThrow();
  });

  test('within-capacity dry_batch dries everything with an empty overflow', () => {
    const result = manageStorage(dryLotState(100, 20), {
      action: 'dry_batch',
      lotId: 'L-DRY',
      targetMoisturePct: 15,
    });
    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({
      requestedBu: 100,
      acceptedBu: 100,
      overflowBu: 0,
    });
    const lot = result.state.inventory.find((item) => item.id === 'L-DRY');
    // 100 bu at 20pts dries to 94.12 bu, rounded to whole bushels.
    expect(lot?.quantity).toBe(94);
    expect(lot?.valueCents).toBe(94 * 500);
  });

  test('dry_batch reads dryer capacity from state, not caller args', () => {
    const base = dryLotState(500, 18);
    const state = {
      ...base,
      dryer: { capacityBuPerHour: 100 },
    } as FarmState & { dryer: { capacityBuPerHour: number } };
    const result = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-DRY',
      targetMoisturePct: 15,
      capacityBuPerHour: 100,
      availableHours: 2,
    });
    expect(result.code).toBe('CAPACITY_EXCEEDED');
    expect(
      (result.data as { ignoredArgs: readonly string[] }).ignoredArgs,
    ).toContain('capacityBuPerHour');
    expect(result.data).toMatchObject({ acceptedBu: 200, overflowBu: 300 });
  });

  test('dry_batch on a missing lot stays a validation error', () => {
    expect(
      manageStorage(baseState(), { action: 'dry_batch', lotId: 'NOPE' }).code,
    ).toBe('VALIDATION_ERROR');
  });

  test('enter_bin allows a safe bin and denies with reasons otherwise', () => {
    // GB-07: harness and observer are persisted prerequisites, not caller flags.
    const crewed = (state: FarmState): FarmState => ({
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-HARNESS',
          productId: 'safety_harness',
          quantity: 1,
          unit: 'each',
          valueCents: 1,
        },
      ],
      labour: {
        wagesPayableCents: 0,
        workers: [
          {
            id: 'W-OBSERVER',
            role: 'observer',
            skill: 0.6,
            hourlyWageCents: 1_000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
          },
        ],
      },
    });
    const ok = manageStorage(crewed(baseState()), {
      action: 'enter_bin',
      oxygenPct: 20.5,
      crustedGrain: false,
      harnessUsed: true,
      standbyObserver: true,
    });
    expect(ok.code).toBe('OK');
    expect(ok.data).toMatchObject({
      action: 'enter_bin',
      allowed: true,
      reasons: [],
    });
    const denied = manageStorage(baseState(), {
      action: 'enter_bin',
      oxygenPct: 18,
      crustedGrain: true,
      harnessUsed: false,
      standbyObserver: false,
    });
    expect(denied.code).toBe('ENTRY_DENIED');
    const reasons = (denied.data as { reasons: readonly string[] }).reasons;
    expect(reasons).toContain('safety harness required');
    expect(reasons).toContain('standby observer required');
    expect(reasons).toContain(
      'crusted or bridged grain must be broken externally',
    );
    expect(() =>
      manageStorage(baseState(), {
        action: 'enter_bin',
        oxygenPct: 'not-a-number',
        crustedGrain: false,
        harnessUsed: true,
        standbyObserver: true,
      }),
    ).toThrow(ToolInputError);
  });

  test('manage_storage move re-homes a lot with destination capacity checks', () => {
    const moved = manageStorage(moveLotState(), {
      action: 'move',
      lotId: 'L-MOVE',
      structureId: 'BIN-B',
    });
    expect(moved.code).toBe('OK');
    expect(moved.data).toMatchObject({
      moved: true,
      movedFrom: 'BIN-A',
      structureId: 'BIN-B',
    });
    expect(
      moved.state.inventory.find((item) => item.id === 'L-MOVE')
        ?.storageStructureId,
    ).toBe('BIN-B');
    const full = manageStorage(moveLotState(), {
      action: 'move',
      lotId: 'L-MOVE',
      structureId: 'BIN-C',
    });
    expect(full.code).toBe('UNSAFE_STORAGE');
    expect(full.data).toMatchObject({ capacityShortfallBu: 100 });
  });

  test('store_grain transfers a stored lot instead of rejecting the move', () => {
    const moved = storeGrain(moveLotState(), {
      lotId: 'L-MOVE',
      structureId: 'BIN-B',
    });
    expect(moved.code).toBe('OK');
    expect(moved.data).toMatchObject({
      movedFrom: 'BIN-A',
      structureId: 'BIN-B',
      storedBushels: 400,
    });
    expect(
      moved.state.inventory.find((item) => item.id === 'L-MOVE')
        ?.storageStructureId,
    ).toBe('BIN-B');
    const stuck = storeGrain(moveLotState(), {
      lotId: 'L-MOVE',
      structureId: 'BIN-C',
    });
    expect(stuck.code).toBe('UNSAFE_STORAGE');
    expect(stuck.data).toMatchObject({
      movedFrom: 'BIN-A',
      capacityShortfallBu: 100,
    });
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(BIN_PREP_COST_CENTS).not.toBeAny();
expectTypeOf(BIN_PREP_MULTIPLIER_BAITED).not.toBeAny();
expectTypeOf(BIN_PREP_MULTIPLIER_PREPPED).not.toBeAny();
expectTypeOf(BIN_PREP_MULTIPLIER_UNPREPPED).not.toBeAny();
expectTypeOf(BIN_PREP_OWNER_HOURS).not.toBeAny();
expectTypeOf(LOGISTICS_BAITED).not.toBeAny();
expectTypeOf(LOGISTICS_PREPPED).not.toBeAny();
expectTypeOf(OPEN_AIR_UNCOVERED_MULTIPLIER).not.toBeAny();
expectTypeOf(OPEN_AIR_VERMIN_MULTIPLIER).not.toBeAny();
expectTypeOf(applyStorageShrink).not.toBeAny();
expectTypeOf(assertStateInvariants).not.toBeAny();
expectTypeOf(binPrepSpoilageMultiplier).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createMarketSystem).not.toBeAny();
expectTypeOf(grainQualityDecayBu).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(openAirExposureLossBu).not.toBeAny();
expectTypeOf(siloHeatingLossBu).not.toBeAny();
expectTypeOf(storageToolEntries).not.toBeAny();
expectTypeOf(wetBinSpoilageBu).not.toBeAny();
