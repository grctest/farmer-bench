/** T4 — bin prep: sweeping, rodents, ground piles.
 *
 * Fail-before rationale (old tree): prep could not be chosen distinctly from
 * neglect — no StructureState prep fields, no prep_bin action, and the
 * spoilage fns took no multiplier, so a prepped-vs-unprepped Night gap was
 * always zero. Every gap assertion below fails on that tree and passes now.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  BIN_PREP_MULTIPLIER_BAITED,
  BIN_PREP_MULTIPLIER_PREPPED,
  OPEN_AIR_UNCOVERED_MULTIPLIER,
  OPEN_AIR_VERMIN_MULTIPLIER,
  openAirExposureLossBu,
  wetBinSpoilageBu,
} from '../../../src/farmbench/engine/drying.ts';
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  BIN_PREP_COST_CENTS,
  BIN_PREP_MULTIPLIER_UNPREPPED,
  BIN_PREP_OWNER_HOURS,
  binPrepSpoilageMultiplier,
  grainQualityDecayBu,
  BIN_PREP_MULTIPLIER_BAITED as LOGISTICS_BAITED,
  BIN_PREP_MULTIPLIER_PREPPED as LOGISTICS_PREPPED,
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
      (s) => s.id === 'grain_bin_hopper',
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
      unbaited.state.structures.find((s) => s.id === 'grain_bin_hopper'),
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
      blocked.state.structures.find((s) => s.id === 'grain_bin_hopper')
        ?.lastBinPrepYearIndex,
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

describe('T4 invariants: prep fields optional, bounded, presence-agnostic', () => {
  test('absent prep fields pass; partial/broken records throw', () => {
    expect(() => assertStateInvariants(baseState())).not.toThrow();
    const partial: FarmState = {
      ...baseState(),
      structures: baseState().structures.map((s) =>
        s.id === 'grain_bin_hopper' ? { ...s, lastBinPrepYearIndex: 0 } : s,
      ),
    };
    expect(() => assertStateInvariants(partial)).toThrow(TypeError);
    const badDay: FarmState = {
      ...baseState(),
      structures: baseState().structures.map((s) =>
        s.id === 'grain_bin_hopper'
          ? { ...s, lastBinPrepYearIndex: 0, lastBinPrepDay: 400 }
          : s,
      ),
    };
    expect(() => assertStateInvariants(badDay)).toThrow(TypeError);
    const badBait: FarmState = {
      ...baseState(),
      structures: baseState().structures.map((s) =>
        s.id === 'grain_bin_hopper'
          ? { ...s, binBaited: 'yes' as unknown as boolean }
          : s,
      ),
    };
    expect(() => assertStateInvariants(badBait)).toThrow(TypeError);
  });
});

describe('T4 live path: Night tick moves the prepped-vs-unprepped gap', () => {
  test('realism_v1 Night: prepped lot keeps more grain than unprepped', () => {
    const after = nightTick(nightPairState('realism_v1'));
    const kept = (id: string) =>
      after.inventory.find((lot) => lot.id === id)?.quantity ?? Number.NaN;
    expect(kept('L-P')).toBeLessThan(10_000);
    expect(kept('L-U')).toBeLessThan(10_000);
    expect(kept('L-P')).toBeGreaterThan(kept('L-U'));
    expect(() => assertStateInvariants(after)).not.toThrow();
  });

  test('standard Night: identical bins shrink identically (no drift)', () => {
    const after = nightTick(nightPairState('standard'));
    const kept = (id: string) =>
      after.inventory.find((lot) => lot.id === id)?.quantity ?? Number.NaN;
    expect(kept('L-P')).toBe(kept('L-U'));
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
