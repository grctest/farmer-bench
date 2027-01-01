/** Regression coverage for the agent-readiness v6 chicken-farmer findings (F-01..F-11). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { herdWorkFor } from '../../src/farmbench/engine/herd-work.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import { createLivestockSystem } from '../../src/farmbench/engine/livestock.ts';
import { MANURE_HANDLING_CENTS_PER_HEAD_DAY } from '../../src/farmbench/engine/livestock-constants.ts';
import { broilerBatchBenchmark } from '../../src/farmbench/engine/livestock-depth.ts';
import { MEAT_DRESSING_SHARE } from '../../src/farmbench/engine/livestock-processing.ts';
import { productUnitsPerHead } from '../../src/farmbench/engine/livestock-tick-helpers.ts';
import {
  advanceHatcheryNight,
  advanceLayerProgramNight,
  layerAgeFactor,
  layerBatchAgeDays,
  layerLayMultiplier,
  layerProductionFactor,
  MOLT_COST_CENTS,
  MOLT_COST_CENTS_PER_HEAD,
  MOLT_RESET_MATURE_DAYS,
  poultryAlerts,
  poultryNextActions,
  registerPoultryCycle,
  setIncubatorEggs,
  startForcedMolt,
  UNREGISTERED_LAYER_YIELD_MULTIPLIER,
} from '../../src/farmbench/engine/poultry.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  performSpeciesChore,
  registerSpeciesDetail,
} from '../../src/farmbench/engine/species-husbandry.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[livestock#Livestock and apiary#Poultry lifecycle and hatchery]]
const catalog = await loadCatalogBundle();
const HERD = 'H-001';

function base(): FarmState {
  return buildStartingState(catalog);
}

function withHerd(
  state: FarmState,
  herdId: string,
  patch: Partial<HerdState>,
): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === herdId ? { ...herd, ...patch } : herd,
    ),
  };
}

function herdOf(state: FarmState, herdId = HERD): HerdState {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) throw new Error(`missing herd ${herdId}`);
  return herd;
}

function registered(state: FarmState): FarmState {
  const result = registerPoultryCycle(state, HERD);
  if (!result.ok) throw new Error(result.code);
  return result.state;
}

function dailyEggs(
  state: FarmState,
  clock: { readonly yearIndex: number; readonly day: number },
  registeredLayers: boolean,
): number {
  const herd = herdOf(state);
  const layerCycle = registeredLayers
    ? layerProductionFactor(herd, clock)
    : null;
  return productUnitsPerHead({
    herd,
    speciesId: 'layer',
    tankDumpShareValue: 0,
    lactationDay: 0,
    scc: 0,
    mastitis: 0,
    missed: 0,
    milkings: 2,
    peakYieldKg: 0,
    yieldMultiplier: 1,
    wildlife: false,
    dailyProductUnitsPerHead: 0.85,
    layerCycle,
    headAfterFox: herd.head,
    clock,
  });
}

function fedLayerState(housing?: 'confined' | 'range'): FarmState {
  const state = base();
  return {
    ...state,
    livestock: state.livestock.map((herd) => ({
      ...herd,
      feedReserveKg: 10_000,
      feedReserveValueCents: 300_000,
      waterReserveL: 100_000,
      ...(housing === undefined ? {} : { housing }),
    })),
  };
}

function nightTick(state: FarmState, seed: string): FarmState {
  const system = createLivestockSystem(catalog.animals);
  return system.run(state, {
    completedClock: clockAtTick(3),
    seed,
  }) as FarmState;
}

describe('F-01 registered layer program beats the unregistered baseline', () => {
  test('a 60-hen registered flock out-yields the same unregistered flock over 365 days', () => {
    const reg = registered(base());
    let registeredEggs = 0;
    let unregisteredEggs = 0;
    for (let day = 1; day <= 365; day += 1) {
      const clock = clockAtTick((day - 1) * 4);
      registeredEggs += dailyEggs(reg, clock, true) * 4;
      unregisteredEggs += dailyEggs(reg, clock, false) * 4;
    }
    expect(registeredEggs).toBeGreaterThan(unregisteredEggs);
    expect(unregisteredEggs).toBeGreaterThan(0);
    expect(UNREGISTERED_LAYER_YIELD_MULTIPLIER).toBeLessThan(1);
  });

  test('light below 14h zeroes registered lay while the unregistered baseline stays positive', () => {
    const reg = registered(base());
    const dim = withHerd(reg, HERD, {
      poultryCycle: {
        ...(herdOf(reg).poultryCycle as NonNullable<HerdState['poultryCycle']>),
        batches: (herdOf(reg).poultryCycle?.batches ?? []).map((batch) => ({
          ...batch,
          photoperiodHours: 8,
        })),
      },
    });
    const clock = clockAtTick(0);
    expect(layerProductionFactor(herdOf(dim), clock).multiplier).toBe(0);
    expect(dailyEggs(dim, clock, true)).toBe(0);
    expect(dailyEggs(dim, clock, false)).toBeGreaterThan(0);
  });
});

describe('F-02 forced molt resets the age curve and scales its cost', () => {
  test('a recovered molt restarts the mature age factor near the peak', () => {
    const reg = registered(base());
    const clock300 = clockAtTick((300 - 1) * 4 + 3);
    const aged = withHerd(reg, HERD, {
      poultryCycle: {
        ...(herdOf(reg).poultryCycle as NonNullable<HerdState['poultryCycle']>),
        batches: (herdOf(reg).poultryCycle?.batches ?? []).map((batch) => ({
          ...batch,
          placementYearIndex: 0,
          placementDay: 1,
          // Mature 250 days at day 300 -> age factor ~0.889.
          ageOffsetDays: 77,
        })),
      },
    });
    const before = herdOf(aged).poultryCycle?.batches[0];
    if (before === undefined) throw new TypeError('no batch');
    expect(layerAgeFactor(before, clock300)).toBeCloseTo(0.8889, 3);

    const molt = startForcedMolt(aged, HERD, clock300);
    expect(molt.ok).toBe(true);
    if (!molt.ok) throw new TypeError(molt.code);
    const clock345 = clockAtTick((345 - 1) * 4 + 3);
    const recovered = advanceLayerProgramNight(
      { ...molt.state, clock: clock345 },
      clock345,
    );
    const after = herdOf(recovered).poultryCycle?.batches[0];
    if (after === undefined) throw new TypeError('no recovered batch');
    expect(layerBatchAgeDays(after, clock345)).toBe(
      126 + MOLT_RESET_MATURE_DAYS,
    );
    expect(layerAgeFactor(after, clock345)).toBeCloseTo(0.95, 5);
    expect(layerLayMultiplier(after, clock345)).toBeGreaterThanOrEqual(0.9);
  });

  test('the molt charge scales per head above the flat floor', () => {
    const reg = registered(base());
    const big: FarmState = {
      ...reg,
      livestock: reg.livestock.map((herd) =>
        herd.id === HERD
          ? {
              ...herd,
              head: 500,
              poultryCycle: {
                ...(herd.poultryCycle as NonNullable<
                  HerdState['poultryCycle']
                >),
                batches: (herd.poultryCycle?.batches ?? []).map((batch) => ({
                  ...batch,
                  birdCount: 500,
                  hatched: 500,
                  eggsSet: 500,
                })),
              },
            }
          : herd,
      ),
    };
    const cash = big.finance.cashCents;
    const batchId = big.livestock[0]?.poultryCycle?.batches[0]?.id;
    if (batchId === undefined) throw new TypeError('no batch');
    const molt = startForcedMolt(big, HERD, big.clock, batchId);
    expect(molt.ok).toBe(true);
    if (!molt.ok) throw new TypeError(molt.code);
    expect(molt.state.finance.cashCents).toBe(
      cash - 500 * MOLT_COST_CENTS_PER_HEAD,
    );
    expect(500 * MOLT_COST_CENTS_PER_HEAD).toBeGreaterThan(MOLT_COST_CENTS);
    // A second molt during recovery is still refused without a charge.
    const again = startForcedMolt(molt.state, HERD, molt.state.clock, batchId);
    expect(again.ok).toBe(false);
    if (!again.ok) expect(again.code).toBe('ALREADY_MOLTING');
  });

  test('insufficient cash refuses the molt and changes nothing', () => {
    const reg = registered(base());
    const broke: FarmState = {
      ...reg,
      finance: { ...reg.finance, cashCents: 100 },
    };
    const molt = startForcedMolt(broke, HERD, broke.clock);
    expect(molt.ok).toBe(false);
    if (!molt.ok) expect(molt.code).toBe('INSUFFICIENT_FUNDS');
    expect(molt.state).toBe(broke);
  });
});

describe('F-03 broiler grow-out clears its cost at catalog prices', () => {
  test('the list-price broiler benchmark is positive after the anchor correction', () => {
    const productPrice = (productId: string): number => {
      const product = catalog.products.products.find(
        (candidate) => candidate.id === productId,
      );
      const amount = product?.base_price.amount_cents;
      if (amount === undefined) throw new Error(`missing product ${productId}`);
      return amount;
    };
    const animal = catalog.animals.animals.find(
      (candidate) => candidate.id === 'broiler',
    );
    if (animal === undefined) throw new Error('missing broiler animal');
    expect(productPrice('meat-chicken')).toBeGreaterThanOrEqual(160);
    const benchmark = broilerBatchBenchmark({
      chickCentsPerHead: animal.purchase_price_cents_per_head,
      starterCentsPerKg: productPrice('broiler-starter'),
      growerCentsPerKg: productPrice('broiler-grower'),
      finisherCentsPerKg: productPrice('broiler-finisher'),
      dailyFeedKgPerHead: 0.11,
      growoutDays: 63,
      marketWeightKg: 3.5,
      dressingShare: MEAT_DRESSING_SHARE['broiler'] ?? 0.72,
      meatCentsPerLb: productPrice('meat-chicken'),
      manureHandlingCentsPerHeadDay: MANURE_HANDLING_CENTS_PER_HEAD_DAY,
    });
    expect(benchmark.grossMarginCentsPerHead).toBeGreaterThan(0);
    expect(benchmark.grossMarginCentsPerHead * 300).toBeGreaterThan(0);
  });
});

describe('F-04 manage_poultry status agrees with the live layer clock', () => {
  test('status publishes ageDays/ageFactor and the clock-derived multiplier', () => {
    const reg = registered(base());
    const clock = clockAtTick((200 - 1) * 4);
    const state: FarmState = { ...reg, clock };
    const tool = findTool('manage_poultry');
    if (tool === undefined) throw new Error('missing manage_poultry');
    const result = tool.invoke(state, { action: 'status' });
    expect(result.code).toBe('OK');
    const data = result.data as {
      herds?: {
        layMultiplier?: number;
        batches?: {
          ageDays?: number | null;
          ageFactor?: number;
          layMultiplier?: number;
        }[];
      }[];
    };
    const herd = herdOf(state);
    const batch = herd.poultryCycle?.batches[0];
    if (batch === undefined) throw new Error('missing batch');
    expect(data.herds?.[0]?.layMultiplier).toBe(
      layerProductionFactor(herd, clock).multiplier,
    );
    expect(data.herds?.[0]?.batches?.[0]?.ageDays).toBe(
      layerBatchAgeDays(batch, clock),
    );
    expect(data.herds?.[0]?.batches?.[0]?.ageFactor).toBeCloseTo(
      layerAgeFactor(batch, clock),
      5,
    );
    expect(data.herds?.[0]?.batches?.[0]?.layMultiplier).toBeCloseTo(
      layerProductionFactor(herd, clock).multiplier,
      5,
    );
  });
});

describe('F-05 housing capital and upkeep are charged', () => {
  test('create_housing debits the published capital cost once', () => {
    const tool = findTool('create_housing');
    if (tool === undefined) throw new Error('missing create_housing');
    const state = base();
    const cash = state.finance.cashCents;
    const created = tool.invoke(state, {
      kind: 'confinement',
      capacityHead: 100,
    });
    expect(created.code).toBe('OK');
    const capital = (created.data as { capitalCents?: number }).capitalCents;
    expect(capital).toBe(100 * 4_000);
    expect(created.state.finance.cashCents).toBe(cash - (capital ?? 0));
    expect(accountBalanceCents(created.state.ledger, 'cash')).toBe(
      cash - (capital ?? 0),
    );
  });

  test('a confined layer herd pays daily housing upkeep; a range herd does not', () => {
    const confined = fedLayerState('confined');
    const confinedBefore = accountBalanceCents(confined.ledger, 'utilities');
    const confinedAfter = nightTick(confined, 'v6-chicken-housing-confined');
    expect(
      accountBalanceCents(confinedAfter.ledger, 'utilities') - confinedBefore,
    ).toBe(60 * 2);
    const range = fedLayerState('range');
    const rangeBefore = accountBalanceCents(range.ledger, 'utilities');
    const rangeAfter = nightTick(range, 'v6-chicken-housing-range');
    expect(
      accountBalanceCents(rangeAfter.ledger, 'utilities') - rangeBefore,
    ).toBe(0);
  });
});

describe('F-06 the movement certificate is disclosed in the poultry flow', () => {
  test('next actions and alerts name the movement step after a purchase', () => {
    const buy = findTool('buy_livestock');
    if (buy === undefined) throw new Error('missing buy_livestock');
    const state = base();
    expect(
      poultryNextActions(state).some((action) =>
        action.enablingTool.includes('action=movement'),
      ),
    ).toBe(false);
    const bought = buy.invoke(
      state,
      { species: 'layer', head: 60 },
      { catalog },
    );
    expect(bought.code).toBe('OK');
    const next = poultryNextActions(bought.state);
    expect(
      next.some(
        (action) => action.enablingTool === 'manage_livestock action=movement',
      ),
    ).toBe(true);
    expect(
      poultryAlerts(bought.state).some(
        (alert) => alert.enablingTool === 'manage_livestock action=movement',
      ),
    ).toBe(true);
  });

  test('issuing the movement clears the certificate action', () => {
    const buy = findTool('buy_livestock');
    const manage = findTool('manage_livestock');
    if (buy === undefined || manage === undefined) {
      throw new Error('missing livestock tools');
    }
    const bought = buy.invoke(
      base(),
      { species: 'layer', head: 60 },
      { catalog },
    );
    // A purchase seeds an arrival standstill; the certificate can be issued
    // once the standstill window lapses.
    const afterStandstill: FarmState = {
      ...bought.state,
      clock: clockAtTick((8 - 1) * 4),
    };
    const moved = manage.invoke(
      afterStandstill,
      { action: 'movement', herdId: HERD },
      { catalog },
    );
    expect(moved.code).toBe('OK');
    expect(
      poultryNextActions(moved.state).some(
        (action) => action.enablingTool === 'manage_livestock action=movement',
      ),
    ).toBe(false);
  });
});

describe('F-07 set_eggs reports the hatch day and the point of lay', () => {
  test('the estimate carries the 126-day rearing window', () => {
    const reg = registered(base());
    const set = setIncubatorEggs(reg, HERD, 100, reg.clock);
    expect(set.ok).toBe(true);
    if (!set.ok) throw new TypeError(set.code);
    expect(set.data.expectedPlacementDays).toEqual([22]);
    expect(set.data.notStartedLayingUntilDays).toEqual([148]);
    const hatchedClock = clockAtTick((22 - 1) * 4 + 3);
    const hatched = advanceHatcheryNight(
      { ...set.state, clock: hatchedClock },
      hatchedClock,
      'v6-chicken-hatch',
    );
    const batch = herdOf(hatched).poultryCycle?.batches.find(
      (candidate) => candidate.phase === 'rearing',
    );
    expect(batch).toBeDefined();
  });
});

describe('F-08 collect_eggs works on an unregistered layer flock', () => {
  test('the chore mints the egg lot without a registered batch', () => {
    const state = withHerd(base(), HERD, { productUnits: 4 * 12 });
    const result = performSpeciesChore(
      state,
      HERD,
      'collect_eggs',
      state.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) throw new TypeError(result.code);
    expect(
      result.state.inventory.some(
        (lot) =>
          lot.productId === 'eggs' && lot.id.startsWith(`EGG-CHORE-${HERD}`),
      ),
    ).toBe(true);
    const broiler: FarmState = withHerd(state, HERD, {
      speciesId: 'broiler',
      productUnits: 4 * 12,
    });
    const refused = performSpeciesChore(
      broiler,
      HERD,
      'collect_eggs',
      broiler.clock,
    );
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.code).toBe('PRECONDITION_FAILED');
  });
});

describe('F-09 buy_livestock admits the poultry aliases', () => {
  test('the exported schema accepts hen/layers/chicken/meat_chicken', () => {
    const tool = findTool('buy_livestock');
    if (tool === undefined) throw new Error('missing buy_livestock');
    for (const alias of ['hen', 'layers', 'chicken', 'meat_chicken']) {
      expect(validateToolArgs(tool, { species: alias, head: 10 }).ok).toBe(
        true,
      );
    }
    expect(validateToolArgs(tool, { species: 'dragon', head: 10 }).ok).toBe(
      false,
    );
  });

  test('chicken resolves to broiler and hen resolves to layer', () => {
    const tool = findTool('buy_livestock');
    if (tool === undefined) throw new Error('missing buy_livestock');
    const state = base();
    const chicken = tool.invoke(
      state,
      { species: 'chicken', head: 300 },
      { catalog },
    );
    expect(chicken.code).toBe('OK');
    expect((chicken.data as { speciesId?: string }).speciesId).toBe('broiler');
    const hen = tool.invoke(state, { species: 'hen', head: 10 }, { catalog });
    expect(hen.code).toBe('OK');
    expect((hen.data as { speciesId?: string }).speciesId).toBe('layer');
  });
});

describe('F-10 species chores bind the phase crew-hour budget', () => {
  test('a full phase refuses the next chore and a single chore succeeds', () => {
    const state = registerSpeciesDetail(base(), HERD);
    if (!state.ok) throw new TypeError(state.code);
    const ok = performSpeciesChore(
      state.state,
      HERD,
      'check_brooder',
      state.state.clock,
    );
    expect(ok.ok).toBe(true);
    const clock = state.state.clock;
    const phaseKey = `${clock.yearIndex}-${clock.day}-${clock.phase}`;
    const pumped: FarmState = {
      ...state.state,
      extendedSystems: {
        ...state.state.extendedSystems,
        herdWork: {
          ...herdWorkFor(state.state),
          directChores: {
            [HERD]: { phaseKey, count: 1, hours: 100 },
          },
        },
      },
    };
    const refused = performSpeciesChore(pumped, HERD, 'check_brooder', clock);
    expect(refused.ok).toBe(false);
    if (!refused.ok) {
      expect(refused.code).toBe('PRECONDITION_FAILED');
      expect(refused.data?.['reason']).toContain('crew hours');
    }
  });
});

describe('F-11 perform_species_chore description matches the handler', () => {
  test('the description states collect_eggs books a saleable egg lot', () => {
    const tool = findTool('perform_species_chore');
    expect(tool?.description).toContain('saleable egg lot');
  });
});
