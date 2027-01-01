/** Agent-readiness v6: mineral-and-copper-safety farmer regressions (F-01..F-08). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createLivestockSystem } from '../../src/farmbench/engine/livestock.ts';
import {
  ensureIndividuals,
  saleGateForHerd,
} from '../../src/farmbench/engine/livestock-cohorts.ts';
import {
  applyCopperPoisoning,
  assessCopperPoisoning,
  COPPER_DOSING_PER_HEAD_CAP,
  COPPER_TOXICITY_WITHDRAWAL_DAYS,
} from '../../src/farmbench/engine/livestock-nutrition.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import { manageLivestock } from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'agent-readiness-v6-mineral-copper-safety-farmer';

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
} {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED }) as {
    readonly state: FarmState;
    readonly code: string;
    readonly data: unknown;
  };
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function stockMineral(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'T-MIN',
        productId: 'mineral-mix',
        quantity: 100,
        unit: 'kg',
        valueCents: 20_000,
      },
    ],
  };
}

function buySheep(head: number, withIndividuals = false): FarmState {
  const bought = buyLivestock(
    stockMineral(buildStartingState(catalog)),
    { speciesId: 'sheep', head: Math.min(head, 70) },
    { catalog, seed: SEED },
  );
  expect(bought.code).toBe('OK');
  if (!withIndividuals) return bought.state;
  const herd = bought.state.livestock.find((row) => row.speciesId === 'sheep');
  if (herd === undefined) throw new Error('missing sheep herd');
  const grown: FarmState = {
    ...bought.state,
    livestock: bought.state.livestock.map((row) =>
      row.id === herd.id ? { ...row, head, valueCents: 25_000 * head } : row,
    ),
  };
  const regrown = sheepHerd(grown);
  const table = ensureIndividuals(regrown, { seed: SEED });
  return {
    ...grown,
    livestock: grown.livestock.map((row) =>
      row.id === herd.id ? { ...row, individuals: [...table.animals] } : row,
    ),
  };
}

function sheepHerd(state: FarmState): HerdState {
  const herd = state.livestock.find((row) => row.speciesId === 'sheep');
  if (herd === undefined) throw new Error('missing sheep herd');
  return herd;
}

function dose(
  state: FarmState,
  herdId: string,
  quantityKg: number,
): ReturnType<typeof manageLivestock> {
  return manageLivestock(
    state,
    {
      action: 'minerals',
      herdId,
      inventoryLotId: 'T-MIN',
      quantityKg,
    },
    { catalog, seed: SEED },
  );
}

function accountTotals(
  state: FarmState,
  accountId: string,
): { readonly debits: number; readonly credits: number } {
  const account = state.ledger.accounts.find(
    (row) => row.accountId === accountId,
  );
  return {
    debits: account?.debitsCents ?? 0,
    credits: account?.creditsCents ?? 0,
  };
}

describe('F-01: assess_copper_risk admits the quantity it requires', () => {
  test('positive: schema accepts quantityKg and the dry run poisons a sheep', () => {
    const copperTool = findTool('assess_copper_risk');
    if (copperTool === undefined) throw new Error('missing copper tool');
    expect(
      validateToolArgs(copperTool, {
        herdId: 'H-001',
        productId: 'mineral-mix',
        quantityKg: 10,
      }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(copperTool, {
        herd_id: 'H-001',
        product_id: 'mineral-mix',
        quantity_kg: 10,
      }).ok,
    ).toBe(true);
    const state = buySheep(20);
    const herd = sheepHerd(state);
    const result = invoke('assess_copper_risk', state, {
      herdId: herd.id,
      productId: 'mineral-mix',
      quantityKg: 10,
    });
    expect(result.code).toBe('OK');
    expect(result.state).toBe(state);
    const assessment = dataOf(result)['assessment'] as { poisoned: boolean };
    expect(assessment.poisoned).toBe(true);
  });

  test('negative: no quantity is rejected and a non-sheep herd is clean', () => {
    const copperTool = findTool('assess_copper_risk');
    if (copperTool === undefined) throw new Error('missing copper tool');
    expect(
      validateToolArgs(copperTool, {
        herdId: 'H-001',
        productId: 'mineral-mix',
      }).ok,
    ).toBe(false);
    const state = buySheep(20);
    const layer = state.livestock.find((row) => row.speciesId === 'layer');
    if (layer === undefined) throw new Error('missing layer herd');
    const result = invoke('assess_copper_risk', state, {
      herdId: layer.id,
      productId: 'mineral-mix',
      quantityKg: 10,
    });
    expect(result.code).toBe('OK');
    const assessment = dataOf(result)['assessment'] as { poisoned: boolean };
    expect(assessment.poisoned).toBe(false);
  });
});

describe('F-02: capped copper attribution is state-backed and disclosed', () => {
  test('positive: a 101-head flock gets a group withdrawal, disclosure and reconciled head', () => {
    const state = buySheep(101, true);
    const herd = sheepHerd(state);
    const result = dose(state, herd.id, 40);
    expect(result.code).toBe('COPPER_TOXICITY');
    const data = dataOf(result);
    expect(data['attributionCapped']).toBe(true);
    expect(data['attributionCapHead']).toBe(COPPER_DOSING_PER_HEAD_CAP);
    const disclosure = data['attributionDisclosure'] as {
      capHead: number;
      affectedHead: number;
      flockHead: number;
    };
    expect(disclosure.capHead).toBe(COPPER_DOSING_PER_HEAD_CAP);
    expect(disclosure.affectedHead).toBe(1);
    const after = sheepHerd(result.state);
    const active = (after.individuals ?? []).filter(
      (animal) => animal.status === undefined || animal.status === 'active',
    ).length;
    const dead = (after.individuals ?? []).filter(
      (animal) => animal.status === 'dead',
    ).length;
    expect(after.head).toBe(active);
    expect(active + dead).toBe(101);
    expect(
      (after.treatments ?? []).some(
        (treatment) => treatment.animalIds === undefined,
      ),
    ).toBe(true);
    const tick = result.state.clock.ticks;
    const gate = saleGateForHerd(after, after.treatments ?? [], tick);
    expect(gate.allowed).toBe(false);
    expect(gate.code).toBe('WITHDRAWAL_BLOCKED');
    const afterClock = saleGateForHerd(
      after,
      after.treatments ?? [],
      tick + COPPER_TOXICITY_WITHDRAWAL_DAYS * 4,
    );
    expect(afterClock.allowed).toBe(true);
  });

  test('negative: a 100-head flock is uncapped and clears on the same clock', () => {
    const state = buySheep(100, true);
    const herd = sheepHerd(state);
    const result = dose(state, herd.id, 40);
    expect(result.code).toBe('COPPER_TOXICITY');
    const data = dataOf(result);
    expect(data['capped']).toBe(false);
    expect(data['attributionCapped']).toBe(false);
    expect(data['attributionDisclosure']).toBeUndefined();
    const after = sheepHerd(result.state);
    expect(
      (after.treatments ?? []).some(
        (treatment) => treatment.animalIds === undefined,
      ),
    ).toBe(false);
    const tick = result.state.clock.ticks;
    expect(saleGateForHerd(after, after.treatments ?? [], tick).allowed).toBe(
      false,
    );
    expect(
      saleGateForHerd(
        after,
        after.treatments ?? [],
        tick + COPPER_TOXICITY_WITHDRAWAL_DAYS * 4,
      ).allowed,
    ).toBe(true);
  });
});

describe('F-03: per-head copper withdrawal is visible to herd readouts', () => {
  test('positive: get_herd_status, get_food_safety_status and observation agree', () => {
    const state = buySheep(20, true);
    const herd = sheepHerd(state);
    const dosed = dose(state, herd.id, 2);
    expect(dosed.code).toBe('COPPER_TOXICITY');
    const status = invoke('get_herd_status', dosed.state, {
      herdId: herd.id,
    });
    const statusHerds = dataOf(status)['herds'] as Array<{
      herdId: string;
      withdrawal: { active: boolean; ticksRemaining: number };
    }>;
    const statusRow = statusHerds.find((row) => row.herdId === herd.id);
    expect(statusRow?.withdrawal.active).toBe(true);
    expect(statusRow?.withdrawal.ticksRemaining).toBeGreaterThan(0);
    const food = invoke('get_food_safety_status', dosed.state, {
      herdId: herd.id,
    });
    const foodHerds = dataOf(food)['herds'] as Array<{
      herdId: string;
      withdrawal: { active: boolean; ticksRemaining: number };
    }>;
    const foodRow = foodHerds.find((row) => row.herdId === herd.id);
    expect(foodRow?.withdrawal.active).toBe(true);
    expect(foodRow?.withdrawal.ticksRemaining).toBe(
      statusRow?.withdrawal.ticksRemaining,
    );
    const observation = buildObservation(dosed.state, { seed: SEED });
    const observedHerd = observation.herds.find((row) => row.id === herd.id);
    const copperWithdrawal = (
      observedHerd as {
        detail?: {
          mineral?: { copper?: { withdrawal?: { ticksRemaining?: number } } };
        };
      }
    )?.detail?.mineral?.copper?.withdrawal;
    expect(copperWithdrawal?.ticksRemaining).toBe(
      statusRow?.withdrawal.ticksRemaining,
    );
  });

  test('negative: an untreated flock reads inactive and expires together', () => {
    const state = buySheep(20, true);
    const herd = sheepHerd(state);
    const untreated = invoke('get_herd_status', state, { herdId: herd.id });
    const row = (
      dataOf(untreated)['herds'] as Array<{
        herdId: string;
        withdrawal: { active: boolean; ticksRemaining: number };
      }>
    ).find((candidate) => candidate.herdId === herd.id);
    expect(row?.withdrawal.active).toBe(false);
    expect(row?.withdrawal.ticksRemaining).toBe(0);
  });
});

describe('F-04: nightly copper dose consumes stock and bills the vet once', () => {
  test('positive: one Night settles one dose, debits stock and posts the vet bill', () => {
    const base = buySheep(40);
    const herd = sheepHerd(base);
    const prepared: FarmState = {
      ...base,
      livestock: base.livestock.map((row) =>
        row.id === herd.id
          ? {
              ...row,
              feedLot: { feedLotId: 'T-MIN' },
              minerals: {
                inventoryKg: 10,
                lastSupplementedYearIndex: 0,
                lastSupplementedDay: 1,
                deficiencyFlags: [],
              },
            }
          : row,
      ),
    };
    const system = createLivestockSystem(catalog.animals);
    const ran = system.run(prepared, {
      completedClock: { ...prepared.clock, phase: 'night' as const },
      seed: SEED,
    }) as FarmState;
    const dosedHerd = ran.livestock.find((row) => row.id === herd.id);
    expect(dosedHerd?.minerals?.inventoryKg ?? 0).toBeLessThan(10);
    expect((dosedHerd?.copperDoseStamps ?? []).length).toBe(1);
    expect(accountTotals(ran, 'veterinary').debits).toBeGreaterThan(0);
    const again = system.run(ran, {
      completedClock: { ...ran.clock, phase: 'night' as const },
      seed: SEED,
    }) as FarmState;
    expect(accountTotals(again, 'veterinary').debits).toBe(
      accountTotals(ran, 'veterinary').debits,
    );
  });
});

describe('F-05: same-tick copper doses produce distinct treatment ids', () => {
  test('positive: two group-path doses yield two distinct treatment ids', () => {
    const base = buySheep(20);
    const herd = sheepHerd(base);
    const assessment = assessCopperPoisoning({
      speciesId: 'sheep',
      productId: 'mineral-mix',
      quantityKg: 10,
      head: herd.head,
    });
    const first = applyCopperPoisoning(
      herd,
      assessment,
      base.clock,
      base.clock.ticks,
      10,
    );
    const second = applyCopperPoisoning(
      first.herd,
      assessment,
      base.clock,
      base.clock.ticks,
      10,
    );
    const ids = (second.herd.treatments ?? []).map((treatment) => treatment.id);
    expect(ids.length).toBe(2);
    expect(new Set(ids).size).toBe(2);
  });
});

describe('F-06: per-head copper withdrawal clock matches the group clock', () => {
  test('positive: day-1 dose expires at tick 112 and is blocked at 111', () => {
    const state = buySheep(20, true);
    const herd = sheepHerd(state);
    const dosed = dose(state, herd.id, 2);
    expect(dosed.code).toBe('COPPER_TOXICITY');
    const after = sheepHerd(dosed.state);
    const doseTick = dosed.state.clock.ticks;
    const until = doseTick + COPPER_TOXICITY_WITHDRAWAL_DAYS * 4;
    expect(
      saleGateForHerd(after, after.treatments ?? [], until - 1).allowed,
    ).toBe(false);
    expect(saleGateForHerd(after, after.treatments ?? [], until).allowed).toBe(
      true,
    );
  });
});

describe('F-07: mineral consumption posts the ledger expense', () => {
  test('positive: dosing debits feed and credits inventory by the lot value', () => {
    const state = buySheep(20);
    const herd = sheepHerd(state);
    const before = state.ledger.postings.length;
    const beforeFeed = accountTotals(state, 'feed').debits;
    const beforeInventory = accountTotals(state, 'inventory').credits;
    const dosed = dose(state, herd.id, 2);
    expect(dosed.code).toBe('COPPER_TOXICITY');
    expect(dosed.state.ledger.postings.length).toBeGreaterThan(before);
    expect(accountTotals(dosed.state, 'feed').debits).toBeGreaterThan(
      beforeFeed,
    );
    expect(accountTotals(dosed.state, 'inventory').credits).toBeGreaterThan(
      beforeInventory,
    );
  });

  test('negative: an invalid lot leaves the ledger untouched', () => {
    const state = buySheep(20);
    const herd = sheepHerd(state);
    const before = state.ledger.postings.length;
    const result = manageLivestock(
      state,
      {
        action: 'minerals',
        herdId: herd.id,
        inventoryLotId: 'T-MISSING',
        quantityKg: 2,
      },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('INSUFFICIENT_INVENTORY');
    expect(result.state.ledger.postings.length).toBe(before);
  });
});

describe('F-08: manage_livestock advertises the feed hazard opt-ins', () => {
  test('positive: the schema admits allowHazard and the ration opt-ins', () => {
    const manage = findTool('manage_livestock');
    if (manage === undefined) throw new Error('missing manage_livestock');
    expect(
      validateToolArgs(manage, {
        action: 'feed',
        herdId: 'H-001',
        inventoryLotId: 'T-MIN',
        quantityKg: 1,
        allowHazard: true,
        allowIncompleteRation: true,
        rationPolicy: 'strict',
      }).ok,
    ).toBe(true);
  });
});
