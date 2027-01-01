/** Regressions for the agent-readiness v6 colostrum-neonatal findings (CN-D..CN-R). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  herdWithdrawalActive,
  matchingWithdrawalActive,
} from '../../src/farmbench/engine/food-safety.ts';
import { ensureIndividuals } from '../../src/farmbench/engine/livestock-cohorts.ts';
import { dystociaAtCalving } from '../../src/farmbench/engine/livestock-husbandry.ts';
import {
  applyMineralTick,
  applyNightlyCopperDose,
  COLOSTRUM_REPLACER_CENTS_PER_LITRE,
  COLOSTRUM_WINDOW_DAYS,
  colostrumStatus,
  recordHerdBirth,
} from '../../src/farmbench/engine/livestock-nutrition.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import {
  MANAGE_LIVESTOCK_ACTIONS,
  manageLivestock,
} from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#agent-readiness-v6-colostrum-neonatal]]
const catalog = await loadCatalogBundle();
const SEED = 'v6-colostrum-neonatal';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function buySpecies(
  speciesId: string,
  head: number,
  from: FarmState = baseState(),
): FarmState {
  const bought = buyLivestock(from, { speciesId, head }, { catalog });
  if (bought.code !== 'OK') throw new Error(`buy failed: ${bought.code}`);
  return bought.state;
}

function herdOf(state: FarmState, speciesId: string): HerdState {
  const herd = state.livestock.find(
    (candidate) => candidate.speciesId === speciesId,
  );
  if (herd === undefined) throw new Error(`missing ${speciesId} herd`);
  return herd;
}

function patchHerd(
  state: FarmState,
  herdId: string,
  patch: Partial<HerdState>,
): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((candidate) =>
      candidate.id === herdId ? { ...candidate, ...patch } : candidate,
    ),
  };
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  if (result.data === null || typeof result.data !== 'object') {
    throw new Error('result data is not an object');
  }
  return result.data as Record<string, unknown>;
}

function accountDelta(
  before: FarmState,
  after: FarmState,
  accountId: string,
): { readonly debits: number; readonly credits: number } {
  const beforeAccount = before.ledger.accounts.find(
    (account) => account.accountId === accountId,
  );
  const afterAccount = after.ledger.accounts.find(
    (account) => account.accountId === accountId,
  );
  return {
    debits:
      (afterAccount?.debitsCents ?? 0) - (beforeAccount?.debitsCents ?? 0),
    credits:
      (afterAccount?.creditsCents ?? 0) - (beforeAccount?.creditsCents ?? 0),
  };
}

function stockedMineral(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-MIN',
        productId: 'mineral-mix',
        quantity: 100,
        unit: 'kg',
        valueCents: 20_000,
      },
    ],
  };
}

function individualSheep(head: number): {
  readonly state: FarmState;
  readonly herd: HerdState;
} {
  const base = buySpecies('sheep', head);
  const herd = herdOf(base, 'sheep');
  const table = ensureIndividuals(herd);
  const state: FarmState = {
    ...base,
    livestock: base.livestock.map((candidate) =>
      candidate.id === herd.id
        ? { ...candidate, individuals: [...table.animals] }
        : candidate,
    ),
  };
  return { state, herd: herdOf(state, 'sheep') };
}

describe('CN-D: colostrum feeding settles a replacer cost through the ledger', () => {
  test('positive: feeding litres posts a balanced feed debit / cash credit', () => {
    const state = buySpecies('sheep', 8);
    const herd = herdOf(state, 'sheep');
    const born = recordHerdBirth(
      {
        ...herd,
        colostrum: {
          reserveL: 4,
          lastBirthYearIndex: state.clock.yearIndex,
          lastBirthDay: state.clock.day,
          newborns: 2,
        },
      },
      state.clock,
      4,
    );
    const seeded = patchHerd(state, herd.id, born);
    const result = manageLivestock(
      seeded,
      { action: 'colostrum', herdId: herd.id, calves: 2 },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['litresUsed']).toBe(4);
    const cost = 4 * COLOSTRUM_REPLACER_CENTS_PER_LITRE;
    expect(data['replacerCostCents']).toBe(cost);
    expect(accountDelta(seeded, result.state, 'feed').debits).toBe(cost);
    expect(accountDelta(seeded, result.state, 'cash').credits).toBe(cost);
  });

  test('negative: no reserve and no litre fed leaves the ledger untouched', () => {
    const state = buySpecies('sheep', 8);
    const herd = herdOf(state, 'sheep');
    const born = recordHerdBirth(
      {
        ...herd,
        colostrum: {
          reserveL: 0,
          lastBirthYearIndex: state.clock.yearIndex,
          lastBirthDay: state.clock.day,
          newborns: 1,
        },
      },
      state.clock,
      0,
    );
    const seeded = patchHerd(state, herd.id, born);
    const result = manageLivestock(
      seeded,
      { action: 'colostrum', herdId: herd.id, calves: 1 },
      { catalog },
    );
    const data = dataOf(result);
    expect(data['fedCalves']).toBe(0);
    expect(data['replacerCostCents']).toBe(0);
    expect(result.state.ledger.accounts).toEqual(seeded.ledger.accounts);
  });
});

describe('CN-G: individual-detail copper withdrawal reaches herd/product gates', () => {
  test('positive: per-head copper dose blocks product lots and the status readout', () => {
    const { state, herd } = individualSheep(8);
    const stocked = stockedMineral(state);
    const dosed = manageLivestock(
      stocked,
      {
        action: 'minerals',
        herdId: herd.id,
        inventoryLotId: 'L-MIN',
        quantityKg: 1.75,
      },
      { catalog },
    );
    expect(dosed.code).toBe('COPPER_TOXICITY');
    const after = herdOf(dosed.state, 'sheep');
    expect(after.treatments).toBeUndefined();
    expect(herdWithdrawalActive(after, dosed.state.clock.ticks)).toBe(true);
    expect(
      matchingWithdrawalActive([after], 'lamb', dosed.state.clock.ticks),
    ).toBe(true);
    const status = findTool('get_herd_status')?.invoke(
      dosed.state,
      { herdId: herd.id },
      { catalog },
    );
    if (status === undefined) throw new Error('missing get_herd_status');
    const statusData = dataOf(status);
    const herds = statusData['herds'] as readonly Record<string, unknown>[];
    const row = herds.find((candidate) => candidate['herdId'] === herd.id);
    const withdrawal = row?.['withdrawal'] as
      | { readonly active: boolean }
      | undefined;
    expect(withdrawal?.active).toBe(true);
  });

  test('negative: after the 28-day withdrawal the gates clear', () => {
    const { state, herd } = individualSheep(8);
    const stocked = stockedMineral(state);
    const dosed = manageLivestock(
      stocked,
      {
        action: 'minerals',
        herdId: herd.id,
        inventoryLotId: 'L-MIN',
        quantityKg: 1.75,
      },
      { catalog },
    );
    const laterTicks = dosed.state.clock.ticks + 28 * 4 + 1;
    const after = herdOf(dosed.state, 'sheep');
    expect(herdWithdrawalActive(after, laterTicks)).toBe(false);
    expect(matchingWithdrawalActive([after], 'lamb', laterTicks)).toBe(false);
  });
});

describe('CN-H: assist_birth rolls the dam-side dystocia risk and ewe litter', () => {
  test('positive: thin dam with no sire weight reports severe and can lose the calf', () => {
    const base = buySpecies('sheep', 20);
    const herd = herdOf(base, 'sheep');
    const risky = patchHerd(base, herd.id, {
      conditionScore: 1.8,
      healthPct: 50,
      avgWeightKg: 70,
      breeding: { status: 'bred', daysBred: 145, species: 'ewe' },
    });
    let losses = 0;
    let sawSevere = false;
    for (let attempt = 0; attempt < 60; attempt += 1) {
      const result = manageLivestock(
        risky,
        { action: 'assist_birth', herdId: herd.id, method: 'jack' },
        { catalog, seed: `cn-h-${attempt}` },
      );
      const data = dataOf(result);
      if (data['dystociaSeverity'] === 'severe') sawSevere = true;
      if (data['calfLost'] === true) losses += 1;
    }
    expect(sawSevere).toBe(true);
    expect(losses).toBeGreaterThan(0);

    const lostResult = (() => {
      for (let attempt = 0; attempt < 60; attempt += 1) {
        const result = manageLivestock(
          risky,
          { action: 'assist_birth', herdId: herd.id, method: 'jack' },
          { catalog, seed: `cn-h-${attempt}` },
        );
        if (dataOf(result)['calfLost'] === true) return result;
      }
      throw new Error('no loss draw found');
    })();
    const after = herdOf(lostResult.state, 'sheep');
    const deaths = (after.movements ?? []).filter(
      (movement) => movement.kind === 'death',
    );
    expect(
      deaths.filter((movement) => movement.note?.includes('jack')),
    ).toHaveLength(1);
  });

  test('negative: section never loses the calf and ewe litter adds both lambs', () => {
    const base = buySpecies('sheep', 30);
    const herd = herdOf(base, 'sheep');
    const ready = patchHerd(base, herd.id, {
      conditionScore: 1.8,
      healthPct: 50,
      breeding: { status: 'bred', daysBred: 145, species: 'ewe' },
      litterAccumulator: 0.5,
    });
    const result = manageLivestock(
      ready,
      { action: 'assist_birth', herdId: herd.id, method: 'section' },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['calfLost']).toBe(false);
    expect(data['litter']).toBe(2);
    const after = herdOf(result.state, 'sheep');
    expect(after.head).toBe(herd.head + 2);
    expect(after.colostrum?.reserveL).toBe(4);
  });
});

describe('CN-I: colostrum window is two days and hours-left stays open-positive', () => {
  test('positive: age 0/1 open, age 2 refused with VALIDATION_ERROR', () => {
    const base = buySpecies('sheep', 8);
    const herd = herdOf(base, 'sheep');
    const born = recordHerdBirth(
      {
        ...herd,
        colostrum: {
          reserveL: 2,
          lastBirthYearIndex: base.clock.yearIndex,
          lastBirthDay: base.clock.day,
          newborns: 1,
        },
      },
      base.clock,
      2,
    );
    const seeded = patchHerd(base, herd.id, born);
    const day0 = colostrumStatus(herdOf(seeded, 'sheep'), seeded.clock);
    expect(day0.windowOpen).toBe(true);
    const day1 = colostrumStatus(herdOf(seeded, 'sheep'), {
      ...seeded.clock,
      day: seeded.clock.day + 1,
    });
    expect(day1.windowOpen).toBe(true);
    expect((COLOSTRUM_WINDOW_DAYS - 1) * 24).toBeGreaterThan(0);
    const aged = patchHerd(seeded, herd.id, {
      colostrum: {
        ...(herdOf(seeded, 'sheep').colostrum ?? {}),
        lastBirthDay: seeded.clock.day - COLOSTRUM_WINDOW_DAYS,
      },
    });
    expect(colostrumStatus(herdOf(aged, 'sheep'), aged.clock).windowOpen).toBe(
      false,
    );
    const refused = manageLivestock(
      aged,
      { action: 'colostrum', herdId: herd.id, calves: 1 },
      { catalog },
    );
    expect(refused.code).toBe('VALIDATION_ERROR');
  });

  test('negative: age 0 and 1 still feed', () => {
    const base = buySpecies('sheep', 8);
    const herd = herdOf(base, 'sheep');
    const born = recordHerdBirth(
      {
        ...herd,
        colostrum: {
          reserveL: 4,
          lastBirthYearIndex: base.clock.yearIndex,
          lastBirthDay: base.clock.day,
          newborns: 2,
        },
      },
      base.clock,
      4,
    );
    const seeded = patchHerd(base, herd.id, born);
    const day0 = manageLivestock(
      seeded,
      { action: 'colostrum', herdId: herd.id, calves: 1 },
      { catalog },
    );
    expect(dataOf(day0)['fedCalves']).toBe(1);
    const day1State = patchHerd(day0.state, herd.id, {
      colostrum: {
        ...(herdOf(day0.state, 'sheep').colostrum ?? {}),
        lastBirthDay: day0.state.clock.day - 1,
      },
    });
    const day1 = manageLivestock(
      day1State,
      { action: 'colostrum', herdId: herd.id, calves: 1 },
      { catalog },
    );
    expect(dataOf(day1)['fedCalves']).toBe(1);
  });
});

describe('CN-J: observation colostrum and dystocia blocks cover breeding species', () => {
  test('positive: a sheep herd shows the colostrum and dystocia blocks', () => {
    const state = buySpecies('sheep', 8);
    const herd = herdOf(state, 'sheep');
    const seeded = patchHerd(state, herd.id, {
      breeding: { status: 'bred', daysBred: 10, species: 'ewe' },
      colostrum: {
        reserveL: 2,
        newborns: 1,
        lastBirthYearIndex: state.clock.yearIndex,
        lastBirthDay: state.clock.day,
      },
    });
    const observation = buildObservation(seeded, { navCents: 0 });
    const row = observation.herds.find((candidate) => candidate.id === herd.id);
    expect(row?.colostrum).toBeDefined();
    expect(row?.dystociaRisk).toBeDefined();
  });

  test('negative: a layer herd omits them', () => {
    const state = buySpecies('layer', 50);
    const observation = buildObservation(state, { navCents: 0 });
    const row = observation.herds.find(
      (candidate) => candidate.speciesId === 'layer',
    );
    expect(row?.colostrum).toBeUndefined();
    expect(row?.dystociaRisk).toBeUndefined();
  });
});

describe('CN-K: give_colostrum requires a herd and aliases are discoverable', () => {
  test('positive: empty give_colostrum fails boundary validation; aliases are listed', () => {
    const tool = findTool('give_colostrum');
    if (tool === undefined) throw new Error('give_colostrum missing');
    expect(validateToolArgs(tool, {}).ok).toBe(false);
    expect(validateToolArgs(tool, { herd_id: 'H-001' }).ok).toBe(true);
    for (const alias of [
      'feed_colostrum',
      'assess_copper_risk',
      'copper_risk',
      'set_mineral_deficiencies',
      'set_deficiencies',
      'record_deficiencies',
      'assess_mineral_status',
    ]) {
      expect(MANAGE_LIVESTOCK_ACTIONS).toContain(alias);
    }
  });
});

describe('CN-L: engine modules import cleanly in either order', () => {
  test('livestock-nutrition and grazing are cycle-free first imports', () => {
    for (const modulePath of [
      './src/farmbench/engine/livestock-nutrition.ts',
      './src/farmbench/engine/grazing.ts',
    ]) {
      const result = Bun.spawnSync(['bun', '-e', `import '${modulePath}'`]);
      expect(result.exitCode).toBe(0);
    }
  });
});

describe('CN-M: newborns and treatment records are bounded and unique', () => {
  test('positive: forged newborns or duplicate treatment ids throw', () => {
    const state = buySpecies('sheep', 8);
    const herd = herdOf(state, 'sheep');
    const forged = patchHerd(state, herd.id, {
      colostrum: { newborns: -1 },
    });
    expect(() => assertStateInvariants(forged)).toThrow();
    const duplicate = patchHerd(state, herd.id, {
      treatments: [
        {
          id: 'TRT-DUP',
          groupId: herd.id,
          product: 'p',
          startedTick: 0,
          withdrawalTicks: 0,
        },
        {
          id: 'TRT-DUP',
          groupId: herd.id,
          product: 'p',
          startedTick: 0,
          withdrawalTicks: 0,
        },
      ],
    });
    expect(() => assertStateInvariants(duplicate)).toThrow();
  });

  test('negative: a standard herd still passes the invariants', () => {
    const state = buySpecies('sheep', 8);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });
});

describe('CN-N: a lapsed colostrum window reports its missed newborns', () => {
  test('positive: unfed newborns appear as missed; fed newborns report zero', () => {
    const base = buySpecies('sheep', 8);
    const clock = { ...base.clock, day: 10 };
    const unfed = {
      ...herdOf(base, 'sheep'),
      colostrum: {
        newborns: 2,
        calvesFed: 0,
        reserveL: 0,
        lastBirthYearIndex: clock.yearIndex,
        lastBirthDay: 8,
      },
    };
    expect(colostrumStatus(unfed, clock).calvesMissed).toBe(2);
    const fed = {
      ...unfed,
      colostrum: { ...unfed.colostrum, calvesFed: 2 },
    };
    expect(colostrumStatus(fed, clock).calvesMissed).toBe(0);
  });
});

describe('CN-P: Night mineral pass clears recovered condition/health flags', () => {
  test('positive: a recovered condition clears low condition at Night', () => {
    const outcome = applyMineralTick({
      minerals: {
        inventoryKg: 100,
        deficiencyFlags: ['low condition', 'poor health'],
      },
      head: 10,
      night: true,
      conditionScore: 3,
      healthPct: 100,
    });
    expect(outcome.deficiencyFlags).not.toContain('low condition');
    expect(outcome.deficiencyFlags).not.toContain('poor health');
  });

  test('negative: a still-thin herd keeps the flag', () => {
    const outcome = applyMineralTick({
      minerals: { inventoryKg: 100, deficiencyFlags: [] },
      head: 10,
      night: true,
      conditionScore: 2,
      healthPct: 100,
    });
    expect(outcome.deficiencyFlags).toContain('low condition');
  });
});

describe('CN-O: a persisted copper dose settles once, not every night', () => {
  test('positive: one supplement event poisons once and consumes a bounded dose', () => {
    const base = buySpecies('sheep', 40);
    const herd = herdOf(base, 'sheep');
    const prepared = patchHerd(stockedMineral(base), herd.id, {
      feedLot: { feedLotId: 'L-MIN' },
      minerals: {
        inventoryKg: 10,
        lastSupplementedYearIndex: 0,
        lastSupplementedDay: 1,
        deficiencyFlags: [],
      },
    });
    const first = applyNightlyCopperDose({
      herd: herdOf(prepared, 'sheep'),
      inventory: prepared.inventory,
      clock: { yearIndex: 0, day: 1 },
      currentTick: prepared.clock.ticks,
    });
    expect(first.applied).toBe(true);
    const afterFirst = first.herd.minerals?.inventoryKg ?? 0;
    expect(afterFirst).toBeLessThan(10);
    expect(afterFirst).toBeGreaterThan(0);
    const nextDay = applyNightlyCopperDose({
      herd: first.herd,
      inventory: prepared.inventory,
      clock: { yearIndex: 0, day: 2 },
      currentTick: prepared.clock.ticks + 4,
    });
    expect(nextDay.applied).toBe(false);
  });

  test('negative: a fresh supplement event on a new day settles again', () => {
    const base = buySpecies('sheep', 40);
    const herd = herdOf(base, 'sheep');
    const first = applyNightlyCopperDose({
      herd: {
        ...herd,
        feedLot: { feedLotId: 'L-MIN' },
        minerals: {
          inventoryKg: 10,
          lastSupplementedYearIndex: 0,
          lastSupplementedDay: 1,
          deficiencyFlags: [],
        },
      },
      inventory: stockedMineral(base).inventory,
      clock: { yearIndex: 0, day: 1 },
      currentTick: base.clock.ticks,
    });
    expect(first.applied).toBe(true);
    const second = applyNightlyCopperDose({
      herd: {
        ...first.herd,
        minerals: {
          ...(first.herd.minerals ?? {}),
          inventoryKg: 10,
          lastSupplementedYearIndex: 0,
          lastSupplementedDay: 2,
        },
      },
      inventory: stockedMineral(base).inventory,
      clock: { yearIndex: 0, day: 2 },
      currentTick: base.clock.ticks + 4,
    });
    expect(second.applied).toBe(true);
  });
});

describe('CN-Q: lambing_prep charges once and lowers dystocia losses', () => {
  test('positive: a ready kit is billed once and lowers seeded losses', () => {
    const base = buySpecies('beef_cow_calf', 10);
    const herd = herdOf(base, 'beef_cow_calf');
    const first = manageLivestock(
      base,
      { action: 'lambing_prep', herdId: herd.id },
      { catalog },
    );
    expect(first.code).toBe('OK');
    expect(dataOf(first)['feeCents']).toBe(6000);
    expect(accountDelta(base, first.state, 'cash').credits).toBe(6000);
    const second = manageLivestock(
      first.state,
      { action: 'lambing_prep', herdId: herd.id },
      { catalog },
    );
    expect(dataOf(second)['feeCents']).toBe(0);
    expect(accountDelta(first.state, second.state, 'cash').credits).toBe(0);

    const bare = {
      ...herdOf(base, 'beef_cow_calf'),
      avgWeightKg: 400,
      breedingInputs: { sireBirthWeightKg: 45 },
    };
    const ready = {
      ...herdOf(first.state, 'beef_cow_calf'),
      avgWeightKg: 400,
      breedingInputs: { sireBirthWeightKg: 45 },
    };
    let bareLosses = 0;
    let readyLosses = 0;
    for (let day = 1; day <= 400; day += 1) {
      if (
        dystociaAtCalving(bare, {
          seed: `cn-q-${day}`,
          day,
          yearIndex: 0,
          phase: 'night',
        }).calfLost
      ) {
        bareLosses += 1;
      }
      if (
        dystociaAtCalving(ready, {
          seed: `cn-q-${day}`,
          day,
          yearIndex: 0,
          phase: 'night',
        }).calfLost
      ) {
        readyLosses += 1;
      }
    }
    expect(bareLosses).toBeGreaterThan(0);
    expect(readyLosses).toBeLessThan(bareLosses);
  });

  test('negative: an unready kit pays nothing and does not change the flag', () => {
    const base = buySpecies('beef_cow_calf', 10);
    const herd = herdOf(base, 'beef_cow_calf');
    const result = manageLivestock(
      base,
      { action: 'lambing_prep', herdId: herd.id, pensReady: false },
      { catalog },
    );
    expect(result.code).toBe('LAMBING_KIT_SHORT');
    expect(dataOf(result)['feeCents']).toBe(0);
    expect(herdOf(result.state, 'beef_cow_calf').lambingKitReady).toBe(false);
  });
});

describe('CN-R: vet keeps a residual severe loss so section is not dominated', () => {
  test('positive: severe risk loses sometimes under vet, never under section', () => {
    const base = buySpecies('beef_cow_calf', 6);
    const herd = herdOf(base, 'beef_cow_calf');
    const severe = patchHerd(base, herd.id, {
      breeding: { status: 'bred', daysBred: 280, species: 'cow' },
      breedingInputs: { sireBirthWeightKg: 45 },
      avgWeightKg: 400,
    });
    let vetLosses = 0;
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const result = manageLivestock(
        severe,
        { action: 'assist_birth', herdId: herd.id, method: 'vet' },
        { catalog, seed: `cn-r-${attempt}` },
      );
      if (dataOf(result)['calfLost'] === true) vetLosses += 1;
    }
    expect(vetLosses).toBeGreaterThan(0);

    let sectionLosses = 0;
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const result = manageLivestock(
        severe,
        { action: 'assist_birth', herdId: herd.id, method: 'section' },
        { catalog, seed: `cn-r-${attempt}` },
      );
      if (dataOf(result)['calfLost'] === true) sectionLosses += 1;
    }
    expect(sectionLosses).toBe(0);
  });

  test('negative: fees stay at the published ladder', () => {
    const base = buySpecies('beef_cow_calf', 6);
    const herd = herdOf(base, 'beef_cow_calf');
    const severe = patchHerd(base, herd.id, {
      breeding: { status: 'bred', daysBred: 280, species: 'cow' },
      breedingInputs: { sireBirthWeightKg: 45 },
      avgWeightKg: 400,
    });
    for (const [method, fee] of [
      ['jack', 3000],
      ['vet', 12000],
      ['section', 35000],
    ] as const) {
      const result = manageLivestock(
        severe,
        { action: 'assist_birth', herdId: herd.id, method },
        { catalog, seed: SEED },
      );
      expect(dataOf(result)['feeCents']).toBe(fee);
    }
  });
});
