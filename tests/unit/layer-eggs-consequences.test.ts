/** Regression coverage for the layer-hens-and-eggs consequence report findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { EGG_CENTS_PER_DOZEN } from '../../src/farmbench/engine/automation-effects.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  contaminatedEggLots,
  disposeContaminatedEggs,
  eggLotContaminationShare,
} from '../../src/farmbench/engine/food-safety.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import { herdSharesWaterWith } from '../../src/farmbench/engine/livestock-disease.ts';
import { domainObservationAlerts } from '../../src/farmbench/engine/observe-alerts.ts';
import {
  nextLayerShellQualityPct,
  poultryNextActions,
  registerPoultryCycle,
} from '../../src/farmbench/engine/poultry.ts';
import {
  advanceSpeciesChoresNight,
  performSpeciesChore,
  speciesChoreAlerts,
} from '../../src/farmbench/engine/species-husbandry.ts';
import type {
  FarmState,
  HerdState,
  InventoryLotState,
} from '../../src/farmbench/engine/state/types.ts';
import { manageLivestock } from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import { sellLivestockProduct } from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'layer-eggs-consequences';
const base = await createRun({ seed: SEED });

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

function herdOf(state: FarmState, herdId = 'H-001'): HerdState {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) throw new Error(`missing herd ${herdId}`);
  return herd;
}

function registeredState(): FarmState {
  const registered = registerPoultryCycle(base.state, 'H-001');
  if (!registered.ok) throw new Error(registered.code);
  return registered.state;
}

function collectEggs(
  state: FarmState,
  productUnits = 4 * 12,
): {
  readonly state: FarmState;
  readonly lot: InventoryLotState;
} {
  const drawn = withHerd(state, 'H-001', {
    productUnits,
    speciesDetail: { kind: 'poultry' },
  });
  const result = performSpeciesChore(
    drawn,
    'H-001',
    'collect_eggs',
    drawn.clock,
  );
  if (!result.ok) throw new Error(result.code);
  const lot = result.state.inventory.find(
    (candidate) =>
      candidate.productId === 'eggs' && candidate.id.startsWith('EGG-CHORE-'),
  );
  if (lot === undefined) throw new Error('missing collected egg lot');
  return { state: result.state, lot };
}

describe('F-01 manual egg collection stamps contamination', () => {
  test('a contaminated floor lot carries the persisted share and can be disposed', () => {
    const contaminated = withHerd(registeredState(), 'H-001', {
      productUnits: 4 * 12,
      floorEggContaminationPct: 10,
      speciesDetail: { kind: 'poultry' },
    });
    const result = performSpeciesChore(
      contaminated,
      'H-001',
      'collect_eggs',
      contaminated.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const lot = result.state.inventory.find(
      (candidate) => candidate.id === result.data.eggLotId,
    );
    expect(lot).toBeDefined();
    if (lot === undefined) return;
    expect(lot.grade).toBe('contaminated');
    expect(eggLotContaminationShare(lot)).toBeCloseTo(0.1, 6);
    expect(lot.storageQuality?.eggContaminationPct).toBeCloseTo(0.1, 6);
    expect(contaminatedEggLots(result.state)).toContain(lot.id);
    const disposed = disposeContaminatedEggs(
      result.state,
      lot.id,
      result.state.clock,
    );
    expect(disposed.ok).toBe(true);
    if (!disposed.ok) return;
    expect(disposed.data.disposalCostCents).toBe(2_500);
    expect(
      disposed.state.inventory.some((candidate) => candidate.id === lot.id),
    ).toBe(false);
  });

  test('the collect action also stamps the persisted share', () => {
    const contaminated = withHerd(registeredState(), 'H-001', {
      productUnits: 4 * 12,
      floorEggContaminationPct: 10,
      speciesDetail: { kind: 'poultry' },
    });
    const result = manageLivestock(
      contaminated,
      { action: 'collect', herdId: 'H-001', product: 'eggs' },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('OK');
    const lot = result.state.inventory.find(
      (candidate) => candidate.productId === 'eggs',
    );
    expect(lot?.grade).toBe('contaminated');
    expect(lot === undefined ? 0 : eggLotContaminationShare(lot)).toBeCloseTo(
      0.1,
      6,
    );
  });

  test('a clean lot refuses disposal as not contaminated', () => {
    const clean = collectEggs(registeredState());
    const disposed = disposeContaminatedEggs(
      clean.state,
      clean.lot.id,
      clean.state.clock,
    );
    expect(disposed.ok).toBe(false);
    if (disposed.ok) return;
    expect(disposed.code).toBe('LOT_NOT_CONTAMINATED');
  });
});

describe('F-02 collect_eggs posts the inventory/livestock_sales entry', () => {
  test('collecting books the lot value and selling returns the inventory account to zero', () => {
    const start = registeredState();
    const inventoryBefore = accountBalanceCents(start.ledger, 'inventory');
    const collected = collectEggs(start);
    const valueCents = 4 * EGG_CENTS_PER_DOZEN;
    expect(accountBalanceCents(collected.state.ledger, 'inventory')).toBe(
      inventoryBefore + valueCents,
    );
    expect(accountBalanceCents(collected.state.ledger, 'livestock_sales')).toBe(
      valueCents,
    );
    const sold = sellLivestockProduct(
      collected.state,
      { product: 'eggs', qty: 4 * 12 },
      { catalog, seed: SEED },
    );
    expect(sold.code).toBe('OK');
    expect(accountBalanceCents(sold.state.ledger, 'inventory')).toBe(
      inventoryBefore,
    );
  });

  test('a repeated same-day collect posts no second inventory debit', () => {
    const collected = collectEggs(registeredState());
    const before = accountBalanceCents(collected.state.ledger, 'inventory');
    const repeat = performSpeciesChore(
      collected.state,
      'H-001',
      'collect_eggs',
      collected.state.clock,
    );
    expect(repeat.ok).toBe(false);
    if (!repeat.ok) expect(repeat.code).toBe('PRECONDITION_FAILED');
    expect(accountBalanceCents(collected.state.ledger, 'inventory')).toBe(
      before,
    );
  });
});

describe('F-03 hold_eggs makes the warm cold chain reachable', () => {
  test('hold_eggs stamps holdingTempC and warm storage steps A to B to C', () => {
    const collected = collectEggs(registeredState());
    const held = findTool('manage_storage');
    if (held === undefined) throw new Error('missing manage_storage');
    const at30 = held.invoke(
      collected.state,
      { action: 'hold_eggs', lotId: collected.lot.id, temperatureC: 30 },
      { catalog, seed: SEED },
    );
    expect(at30.code).toBe('OK');
    const lot = at30.state.inventory.find(
      (candidate) => candidate.id === collected.lot.id,
    );
    expect(lot?.storageQuality?.holdingTempC).toBe(30);
    const day = at30.state.clock.day;
    const stepped = advanceSpeciesChoresNight(at30.state, {
      ...at30.state.clock,
      day: day + 7,
      phase: 'night',
    });
    const graded = stepped.inventory.find(
      (candidate) => candidate.id === collected.lot.id,
    );
    expect(graded?.grade).toBe('B');
    const spoiled = advanceSpeciesChoresNight(stepped, {
      ...stepped.clock,
      day: day + 14,
      phase: 'night',
    });
    expect(
      spoiled.inventory.find((candidate) => candidate.id === collected.lot.id)
        ?.grade,
    ).toBe('C');
  });

  test('a cold or absent holding temperature does not step within six days', () => {
    const collected = collectEggs(registeredState());
    const cold = {
      ...collected.state,
      inventory: collected.state.inventory.map((candidate) =>
        candidate.id === collected.lot.id
          ? {
              ...candidate,
              storageQuality: {
                ...candidate.storageQuality,
                holdingTempC: 6,
              },
            }
          : candidate,
      ),
    };
    const day = collected.state.clock.day;
    const sixDays = advanceSpeciesChoresNight(cold, {
      ...cold.clock,
      day: day + 6,
      phase: 'night',
    });
    expect(
      sixDays.inventory.find((candidate) => candidate.id === collected.lot.id)
        ?.grade,
    ).toBe('A');
    const twentyOneDays = advanceSpeciesChoresNight(cold, {
      ...cold.clock,
      day: day + 21,
      phase: 'night',
    });
    expect(
      twentyOneDays.inventory.find(
        (candidate) => candidate.id === collected.lot.id,
      )?.grade,
    ).toBe('B');
  });
});

describe('F-04 shell quality declines with feed sufficiency', () => {
  test('shortfeeding lowers shell quality while full feed holds it', () => {
    let starved = 100;
    let fed = 100;
    for (let night = 0; night < 10; night += 1) {
      starved = nextLayerShellQualityPct(starved, 100, 0);
      fed = nextLayerShellQualityPct(fed, 100, 1);
    }
    expect(starved).toBeLessThan(100);
    expect(fed).toBe(100);
  });
});

describe('F-05 layer reserve alerts use the layer per-head need', () => {
  test('ten days of layer feed does not raise a feed-cover alert', () => {
    const tenDays = withHerd(base.state, 'H-001', {
      head: 60,
      feedReserveKg: 66,
      waterReserveL: 150,
    });
    const alerts = domainObservationAlerts(tenDays);
    expect(alerts.some((alert) => alert.id === 'reserve:feed:H-001')).toBe(
      false,
    );
    const empty = withHerd(base.state, 'H-001', {
      head: 60,
      feedReserveKg: 0,
      waterReserveL: 0,
    });
    expect(
      domainObservationAlerts(empty).some(
        (alert) => alert.id === 'reserve:feed:H-001',
      ),
    ).toBe(true);
  });
});

describe('F-06 manage_livestock collect honours the egg withdrawal', () => {
  test('an active treatment blocks egg collection and leaves product units', () => {
    const state = withHerd(registeredState(), 'H-001', {
      productUnits: 4 * 12,
      treatments: [
        {
          id: 'T-1',
          groupId: 'H-001',
          product: 'antibiotic',
          startedTick: base.state.clock.ticks,
          withdrawalTicks: 100,
        },
      ],
    });
    const result = manageLivestock(
      state,
      { action: 'collect', herdId: 'H-001', product: 'eggs' },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('WITHDRAWAL_BLOCKED');
    expect(herdOf(result.state).productUnits).toBe(4 * 12);
  });

  test('collection succeeds once the withdrawal lapses', () => {
    const state = withHerd(registeredState(), 'H-001', {
      productUnits: 4 * 12,
      treatments: [
        {
          id: 'T-1',
          groupId: 'H-001',
          product: 'antibiotic',
          startedTick: 0,
          withdrawalTicks: 0,
        },
      ],
    });
    const result = manageLivestock(
      state,
      { action: 'collect', herdId: 'H-001', product: 'eggs' },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('OK');
  });
});

describe('chicken-farmer F-08: collect_eggs works without the poultry cycle', () => {
  test('an unregistered layer flock no longer needs manage_poultry action=register', () => {
    const alerts = speciesChoreAlerts(base.state);
    const collect = alerts.find(
      (alert) => alert.id === 'species:H-001:collect_eggs',
    );
    expect(collect?.enablingTool).not.toBe('manage_poultry action=register');
    const registered = registeredState();
    const after = speciesChoreAlerts(registered).find(
      (alert) => alert.id === 'species:H-001:collect_eggs',
    );
    expect(after?.enablingTool).not.toBe('manage_poultry action=register');
  });
});

describe('F-08 perform_species_chore description matches the saleable lot', () => {
  test('the description mentions the saleable egg lot', () => {
    const tool = findTool('perform_species_chore');
    expect(tool?.description).toContain('saleable egg lot');
  });
});

describe('F-09 depopulated flock egg lots honour the farm control zone', () => {
  test('a persisted HPAI zone blocks selling the stored lot after depopulation', () => {
    const collected = collectEggs(registeredState());
    const withoutHerd: FarmState = {
      ...collected.state,
      livestock: collected.state.livestock.filter(
        (herd) => herd.id !== 'H-001',
      ),
      extendedSystems: {
        ...collected.state.extendedSystems,
        diseaseControlZones: [
          {
            id: 'zone-1',
            pathogen: 'high_path_ai',
            controlZoneMiles: 6,
            daysRemaining: 10,
            orderedYearIndex: collected.state.clock.yearIndex,
            orderedDay: collected.state.clock.day,
          },
        ],
      },
    };
    const blocked = sellLivestockProduct(
      withoutHerd,
      { product: 'eggs', qty: 4 * 12 },
      { catalog, seed: SEED },
    );
    expect(blocked.code).toBe('CONTROL_ZONE_BLOCK');
    expect((blocked.data as { daysRemaining?: number }).daysRemaining).toBe(10);
    const clean: FarmState = {
      ...withoutHerd,
      extendedSystems: {
        ...withoutHerd.extendedSystems,
        diseaseControlZones: [],
      },
    };
    const sold = sellLivestockProduct(
      clean,
      { product: 'eggs', qty: 4 * 12 },
      { catalog, seed: SEED },
    );
    expect(sold.code).toBe('OK');
  });
});

describe('F-10 the primary egg sale path refuses an unsound grade', () => {
  test('an unsound lot without quarantine is refused and moves no cash', () => {
    const collected = collectEggs(registeredState());
    const unsound: FarmState = {
      ...collected.state,
      inventory: collected.state.inventory.map((candidate) =>
        candidate.id === collected.lot.id
          ? { ...candidate, grade: 'unsound' }
          : candidate,
      ),
    };
    const before = unsound.finance.cashCents;
    const refused = sellLivestockProduct(
      unsound,
      { product: 'eggs', qty: 4 * 12 },
      { catalog, seed: SEED },
    );
    expect(refused.code).toBe('UNSOUND_LOT');
    expect(refused.state.finance.cashCents).toBe(before);
  });

  test('a B-grade lot still sells at the documented multiplier', () => {
    const collected = collectEggs(registeredState());
    const gradeB: FarmState = {
      ...collected.state,
      inventory: collected.state.inventory.map((candidate) =>
        candidate.id === collected.lot.id
          ? { ...candidate, grade: 'B' }
          : candidate,
      ),
    };
    const sold = sellLivestockProduct(
      gradeB,
      { product: 'eggs', qty: 4 * 12 },
      { catalog, seed: SEED },
    );
    expect(sold.code).toBe('OK');
  });
});

describe('F-11 cross-flock coupling stays pen-scoped', () => {
  test('flocks share a water point only when they occupy the same paddock', () => {
    const first = { id: 'H-A', paddockId: 'P1', head: 60 };
    const second = { id: 'H-B', paddockId: 'P1', head: 60 };
    const separate = { id: 'H-C', paddockId: 'P2', head: 60 };
    expect(herdSharesWaterWith(first, [first, second])).toBe(true);
    expect(herdSharesWaterWith(first, [first, separate])).toBe(false);
  });
});

describe('F-13 egg-sale next action names sell_product', () => {
  test('stored eggs yield sell_product product=eggs', () => {
    const collected = collectEggs(registeredState());
    const actions = poultryNextActions(collected.state);
    const sell = actions.find(
      (action) => action.id === 'poultry:next:sell:H-001',
    );
    expect(sell?.enablingTool).toBe('sell_product product=eggs');
  });
});
