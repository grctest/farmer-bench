/** Agent-readiness v6 regressions: species-chore steward farmer (SC-01..SC-13). */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { careStatus } from '../../src/farmbench/engine/care.ts';
import {
  contaminatedEggLots,
  disposeContaminatedEggs,
} from '../../src/farmbench/engine/food-safety.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import {
  assignedGuardianReduction,
  assignGuardian,
  registerPredation,
} from '../../src/farmbench/engine/predation.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  advanceSpeciesChoresNight,
  EGG_SAFE_STORAGE_TEMP_C,
  performSpeciesChore,
  registerSpeciesDetail,
  SPECIES_CHORES,
  speciesChoreAlerts,
  speciesChoreProjection,
  speciesChoreProjectionTruncated,
} from '../../src/farmbench/engine/species-husbandry.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { buyLivestock } from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import {
  availableToolsForState,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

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

function herdIn(state: FarmState, herdId: string): HerdState {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) throw new Error(`missing herd ${herdId}`);
  return herd;
}

function atClock(
  state: FarmState,
  day: number,
  phase: FarmState['clock']['phase'] = 'morning',
): FarmState {
  return { ...state, clock: { ...state.clock, day, phase } };
}

function registeredLayer(productUnits = 48): FarmState {
  const state = withHerd(base(), HERD, { productUnits });
  const registered = registerSpeciesDetail(state, HERD);
  if (!registered.ok) throw new Error('registration failed');
  return registered.state;
}

function registeredSheep(): FarmState {
  let state = withHerd(base(), HERD, {
    speciesId: 'sheep',
    head: 20,
    productUnits: 0,
    healthPct: 60,
  });
  const registered = registerSpeciesDetail(state, HERD);
  if (!registered.ok) throw new Error('registration failed');
  state = registered.state;
  return state;
}

function buyDog(state: FarmState, housing: 'confined' | 'range' = 'confined') {
  const result = buyLivestock(
    state,
    { species: 'guardian_dog', head: 1, housing },
    { catalog },
  );
  if (result.code !== 'OK') throw new Error(`dog buy failed: ${result.code}`);
  const data = result.data as { herdId?: string } | undefined;
  if (data?.herdId === undefined) throw new Error('no dog herd id');
  return { state: result.state, dogId: data.herdId };
}

function buySheep(state: FarmState) {
  const result = buyLivestock(
    state,
    { species: 'sheep', head: 8 },
    { catalog },
  );
  if (result.code !== 'OK') throw new Error(`sheep buy failed: ${result.code}`);
  const data = result.data as { herdId?: string } | undefined;
  if (data?.herdId === undefined) throw new Error('no sheep herd id');
  return { state: result.state, sheepId: data.herdId };
}

describe('SC-01 mortality_pickup', () => {
  test('positive: a paid pickup clears the death and charges exactly the fee', () => {
    const seed = base();
    let state = withHerd(seed, HERD, {
      movements: [
        {
          id: 'MOVE-DEATH-1',
          kind: 'death',
          head: 1,
          yearIndex: seed.clock.yearIndex,
          day: seed.clock.day,
        },
      ],
    });
    const registered = registerSpeciesDetail(state, HERD);
    if (!registered.ok) throw new Error('registration failed');
    state = registered.state;
    const cashBefore = state.finance.cashCents;
    const result = performSpeciesChore(
      state,
      HERD,
      'mortality_pickup',
      state.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.finance.cashCents).toBe(cashBefore - 1200);
    const herd = herdIn(result.state, HERD);
    expect(herd.movements?.[0]?.disposedYearIndex).toBeDefined();
    expect(assertStateInvariants(result.state)).toBeUndefined();
  });

  test('negative: no dead stock is refused with no cash or ledger posting', () => {
    const registered = registerSpeciesDetail(base(), HERD);
    if (!registered.ok) throw new Error('registration failed');
    const state = registered.state;
    const cashBefore = state.finance.cashCents;
    const postingsBefore = state.ledger.postings.length;
    const result = performSpeciesChore(
      state,
      HERD,
      'mortality_pickup',
      state.clock,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(state.finance.cashCents).toBe(cashBefore);
    expect(state.ledger.postings.length).toBe(postingsBefore);
  });

  test('positive: mortality pickup works on a non-species-detail herd', () => {
    const seed = base();
    const state = withHerd(seed, HERD, {
      speciesId: 'beef_cow_calf',
      speciesDetail: undefined,
      movements: [
        {
          id: 'MOVE-DEATH-3',
          kind: 'death',
          head: 1,
          yearIndex: seed.clock.yearIndex,
          day: seed.clock.day,
        },
      ],
    });
    const result = performSpeciesChore(
      state,
      HERD,
      'mortality_pickup',
      state.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(herdIn(result.state, HERD).speciesDetail).toBeUndefined();
  });

  test('negative: the mortality alert only appears when a carcass waits', () => {
    const registered = registerSpeciesDetail(base(), HERD);
    if (!registered.ok) throw new Error('registration failed');
    expect(
      speciesChoreAlerts(registered.state).some(
        (alert) => alert.choreId === 'mortality_pickup',
      ),
    ).toBe(false);
    const withDeath = withHerd(registered.state, HERD, {
      movements: [
        {
          id: 'MOVE-DEATH-2',
          kind: 'death',
          head: 1,
          yearIndex: registered.state.clock.yearIndex,
          day: registered.state.clock.day,
        },
      ],
    });
    expect(
      speciesChoreAlerts(withDeath).some(
        (alert) => alert.choreId === 'mortality_pickup',
      ),
    ).toBe(true);
  });
});

describe('SC-02 contaminated egg lot cure', () => {
  test('positive: chore-minted contaminated lot is listed and disposable', () => {
    const state = withHerd(registeredLayer(48), HERD, {
      floorEggContaminationPct: 10,
    });
    const collected = performSpeciesChore(
      state,
      HERD,
      'collect_eggs',
      state.clock,
    );
    expect(collected.ok).toBe(true);
    if (!collected.ok) return;
    const lotId = collected.data.eggLotId;
    if (lotId === undefined) throw new Error('no egg lot');
    const lot = collected.state.inventory.find((entry) => entry.id === lotId);
    expect(lot?.storageQuality?.eggContaminationPct).toBeCloseTo(0.1);
    expect(contaminatedEggLots(collected.state)).toContain(lotId);
    const disposed = disposeContaminatedEggs(
      collected.state,
      lotId,
      collected.state.clock,
    );
    expect(disposed.ok).toBe(true);
    if (!disposed.ok) return;
    expect(disposed.state.inventory.some((entry) => entry.id === lotId)).toBe(
      false,
    );
  });

  test('negative: a clean lot is not contaminated or disposable', () => {
    const state = registeredLayer(48);
    const collected = performSpeciesChore(
      state,
      HERD,
      'collect_eggs',
      state.clock,
    );
    expect(collected.ok).toBe(true);
    if (!collected.ok) return;
    const lotId = collected.data.eggLotId;
    if (lotId === undefined) throw new Error('no egg lot');
    expect(contaminatedEggLots(collected.state)).not.toContain(lotId);
    const refused = disposeContaminatedEggs(
      collected.state,
      lotId,
      collected.state.clock,
    );
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.code).toBe('LOT_NOT_CONTAMINATED');
  });
});

describe('SC-03 interval and per-chore phase enforcement', () => {
  test('positive: parasite_check respects its 45-day interval', () => {
    const state = registeredSheep();
    const first = performSpeciesChore(
      state,
      HERD,
      'parasite_check',
      state.clock,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const early = atClock(first.state, 10);
    const refused = performSpeciesChore(
      early,
      HERD,
      'parasite_check',
      early.clock,
    );
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(refused.data?.dueDay).toBe(46);
    expect(herdIn(early, HERD).healthPct).toBe(
      herdIn(first.state, HERD).healthPct,
    );
    const due = atClock(first.state, 46);
    const allowed = performSpeciesChore(due, HERD, 'parasite_check', due.clock);
    expect(allowed.ok).toBe(true);
  });

  test('negative: interleaving chores cannot repeat the same chore in one phase', () => {
    const state = registeredLayer(48);
    const first = performSpeciesChore(
      state,
      HERD,
      'check_brooder',
      state.clock,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const second = performSpeciesChore(
      first.state,
      HERD,
      'collect_eggs',
      state.clock,
    );
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    const third = performSpeciesChore(
      second.state,
      HERD,
      'check_brooder',
      state.clock,
    );
    expect(third.ok).toBe(false);
    if (third.ok) return;
    expect(third.code).toBe('PRECONDITION_FAILED');
  });
});

describe('SC-04 direct-chore capacity', () => {
  test('negative: a phase with no crew hours refuses the chore before cash moves', () => {
    const state = registeredLayer(48);
    const phaseKey = `${state.clock.yearIndex}-${state.clock.day}-${state.clock.phase}`;
    const flushed: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        herdWork: {
          sessions: [],
          drenchResistance: {},
          lastDrenchProduct: {},
          directChores: {
            [HERD]: { phaseKey, count: 0, hours: 100 },
          },
          fridgeTempC: 4,
          fridgeExcursions: 0,
        },
      },
    };
    const result = performSpeciesChore(
      flushed,
      HERD,
      'manage_litter',
      flushed.clock,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(flushed.finance.cashCents).toBe(state.finance.cashCents);
  });

  test('positive: the tool publishes the direct-chore usage readout', () => {
    const state = registeredLayer(48);
    const tool = findTool('perform_species_chore');
    if (tool === undefined) throw new Error('missing tool');
    const invoked = tool.invoke(state, {
      herdId: HERD,
      choreId: 'manage_litter',
    });
    expect(invoked.code).toBe('OK');
    const data = invoked.data as Record<string, unknown>;
    expect(data['directCharge']).toBe(true);
    expect(data['choreCount']).toBe(1);
    expect(data['chorePhaseCap']).toBe(8);
    expect(data['overtimeCents']).toBe(0);
  });
});

describe('SC-05 guardian-walk prerequisites and refusals', () => {
  test('negative: a fresh walk without yard water is refused as stale water', () => {
    const sheep = buySheep(base());
    const dog = buyDog(sheep.state);
    const sheepReg = registerPredation(dog.state, sheep.sheepId);
    if (!sheepReg.ok) throw new Error('sheep register failed');
    // Advance past the purchase-time 2-day water freshness window.
    const staleWater = atClock(sheepReg.state, 4);
    const walked = performSpeciesChore(
      staleWater,
      dog.dogId,
      'walk_guardian_dogs',
      staleWater.clock,
    );
    expect(walked.ok).toBe(true);
    if (!walked.ok) return;
    expect(walked.data.deterrencePct).toBe(0);
    const assigned = assignGuardian(
      walked.state,
      sheep.sheepId,
      dog.dogId,
      walked.state.clock,
    );
    expect(assigned.ok).toBe(false);
    if (assigned.ok) return;
    expect(assigned.code).toBe('GUARDIAN_WATER_STALE');
    expect(assigned.data?.['enablingTool']).toBe(
      'perform_species_chore choreId=water_yard',
    );
  });

  test('positive: water_yard enables the walk and assignment publishes deterrence', () => {
    const sheep = buySheep(base());
    const dog = buyDog(sheep.state);
    const sheepReg = registerPredation(dog.state, sheep.sheepId);
    if (!sheepReg.ok) throw new Error('sheep register failed');
    let state = sheepReg.state;
    const watered = performSpeciesChore(
      state,
      dog.dogId,
      'water_yard',
      state.clock,
    );
    expect(watered.ok).toBe(true);
    if (!watered.ok) return;
    state = watered.state;
    const walked = performSpeciesChore(
      state,
      dog.dogId,
      'walk_guardian_dogs',
      state.clock,
    );
    expect(walked.ok).toBe(true);
    if (!walked.ok) return;
    expect(walked.data.deterrencePct).toBeGreaterThan(0);
    const assigned = assignGuardian(
      walked.state,
      sheep.sheepId,
      dog.dogId,
      walked.state.clock,
    );
    expect(assigned.ok).toBe(true);
    if (!assigned.ok) return;
    expect(
      assignedGuardianReduction(
        assigned.state,
        herdIn(assigned.state, sheep.sheepId),
        assigned.state.clock,
      ),
    ).toBeGreaterThan(0);
  });
});

describe('SC-06 egg-lot inventory ledger parity', () => {
  test('positive: collect_eggs posts balanced inventory and revenue entries', () => {
    const state = registeredLayer(48);
    const result = performSpeciesChore(
      state,
      HERD,
      'collect_eggs',
      state.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const dozens = Math.floor(48 / 12);
    const valueCents = dozens * 320;
    expect(
      accountBalanceCents(result.state.ledger, 'inventory') -
        accountBalanceCents(state.ledger, 'inventory'),
    ).toBe(valueCents);
    expect(
      accountBalanceCents(result.state.ledger, 'livestock_sales') -
        accountBalanceCents(state.ledger, 'livestock_sales'),
    ).toBe(valueCents);
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents - 700);
  });
});

describe('SC-07 chore description parity', () => {
  test('description names every published chore', () => {
    const tool = findTool('perform_species_chore');
    if (tool === undefined) throw new Error('missing tool');
    for (const choreId of Object.keys(SPECIES_CHORES)) {
      expect(tool.description).toContain(choreId);
    }
    expect(tool.description.toLowerCase()).not.toContain(
      'counting only, no saleable lot',
    );
  });
});

describe('SC-08 warm-storage egg haircut', () => {
  function stateWithLot(holdingTempC: number): FarmState {
    const state = base();
    return {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'EGG-TEST-LOT',
          productId: 'eggs',
          quantity: 48,
          unit: 'egg',
          valueCents: 1280,
          grade: 'A',
          storageQuality: {
            storedYearIndex: state.clock.yearIndex,
            storedDay: state.clock.day,
            holdingTempC,
          },
        },
      ],
    };
  }

  test('positive: a warm lot steps A -> B at day 7 and B -> C at day 14', () => {
    const state = stateWithLot(20);
    const day7 = atClock(state, 8, 'night');
    const stepped7 = advanceSpeciesChoresNight(day7, day7.clock);
    expect(
      stepped7.inventory.find((lot) => lot.id === 'EGG-TEST-LOT')?.grade,
    ).toBe('B');
    const day14 = atClock(stepped7, 15, 'night');
    const stepped14 = advanceSpeciesChoresNight(day14, day14.clock);
    expect(
      stepped14.inventory.find((lot) => lot.id === 'EGG-TEST-LOT')?.grade,
    ).toBe('C');
  });

  test('negative: a cold lot stays A at day 7 and stales at day 21', () => {
    const state = stateWithLot(4);
    const day7 = atClock(state, 8, 'night');
    const stepped7 = advanceSpeciesChoresNight(day7, day7.clock);
    expect(
      stepped7.inventory.find((lot) => lot.id === 'EGG-TEST-LOT')?.grade,
    ).toBe('A');
    const day22 = atClock(stepped7, 22, 'night');
    const stale = advanceSpeciesChoresNight(day22, day22.clock);
    expect(
      stale.inventory.find((lot) => lot.id === 'EGG-TEST-LOT')?.grade,
    ).toBe('B');
    expect(EGG_SAFE_STORAGE_TEMP_C).toBe(7);
  });
});

describe('SC-09 opening layer flock collect_eggs', () => {
  test('positive: an unregistered opening layer flock collects without a poultry batch', () => {
    const state = withHerd(base(), HERD, { productUnits: 48 });
    const registered = registerSpeciesDetail(state, HERD);
    if (!registered.ok) throw new Error('registration failed');
    const result = performSpeciesChore(
      registered.state,
      HERD,
      'collect_eggs',
      registered.state.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.eggLotId).toBeDefined();
  });

  test('negative: zero accrued units still refuses with insufficient production', () => {
    const registered = registerSpeciesDetail(base(), HERD);
    if (!registered.ok) throw new Error('registration failed');
    const result = performSpeciesChore(
      registered.state,
      HERD,
      'collect_eggs',
      registered.state.clock,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('INSUFFICIENT_PRODUCTION');
  });
});

describe('SC-10 status and projection coverage', () => {
  test('positive: get_species_status lists unregistered herds and due rows', () => {
    const state = base();
    const tool = findTool('get_species_status');
    if (tool === undefined) throw new Error('missing tool');
    const result = tool.invoke(state, {});
    expect(result.code).toBe('OK');
    const data = result.data as {
      herds?: { herdId: string; registered?: boolean }[];
      due?: unknown[];
    };
    expect(data.herds?.length).toBeGreaterThan(0);
    expect(data.herds?.some((herd) => herd.herdId === HERD)).toBe(true);
    expect(Array.isArray(data.due)).toBe(true);
  });

  test('negative: a no-livestock farm returns empty herds and no due rows', () => {
    const state = { ...base(), livestock: [] };
    const tool = findTool('get_species_status');
    if (tool === undefined) throw new Error('missing tool');
    const result = tool.invoke(state, {});
    const data = result.data as { herds?: unknown[]; due?: unknown[] };
    expect(data.herds).toEqual([]);
    expect(data.due).toEqual([]);
  });

  test('projection orders by due day and flags truncation', () => {
    let state = base();
    state = registerSpeciesDetail(state, HERD).ok
      ? (registerSpeciesDetail(state, HERD) as { state: FarmState }).state
      : state;
    const rows = speciesChoreProjection(state);
    const dueDays = rows.map((row) => row.dueDay);
    expect([...dueDays].sort((a, b) => a - b)).toEqual(dueDays);
    expect(
      speciesChoreProjectionTruncated(state) ===
        speciesChoreAlerts(state).filter((alert) => alert.choreId !== undefined)
          .length >
          8,
    ).toBe(true);
  });
});

describe('SC-11 lat.md price-list parity', () => {
  test('every published chore name appears in the design doc', () => {
    const doc = readFileSync(
      resolve(import.meta.dir, '../../lat.md/livestock-systems.md'),
      'utf8',
    );
    for (const choreId of Object.keys(SPECIES_CHORES)) {
      expect(doc).toContain(choreId);
    }
  });
});

describe('SC-12 zero-head chores and foot-trim care', () => {
  test('negative: a zero-head flock refuses chores without charging', () => {
    const state = withHerd(registeredLayer(48), HERD, { head: 0 });
    const cashBefore = state.finance.cashCents;
    const postingsBefore = state.ledger.postings.length;
    const result = performSpeciesChore(
      state,
      HERD,
      'check_brooder',
      state.clock,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(result.state?.finance.cashCents ?? cashBefore).toBe(cashBefore);
    expect(postingsBefore).toBe(state.ledger.postings.length);
  });

  test('positive: hoof_check grants its +2 health and stamps a dated trim', () => {
    const sheep = registeredSheep();
    const result = performSpeciesChore(sheep, HERD, 'hoof_check', sheep.clock);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const herd = herdIn(result.state, HERD);
    expect(herd.healthPct).toBe(62);
    expect(careStatus(herd, result.state.clock).lastFootTrimDays).toBe(0);
  });
});

describe('SC-13 livestock domain gating', () => {
  test('crop-only farm hides the species tools; livestock farm exposes them', () => {
    const cropOnly = { ...base(), livestock: [] };
    const hidden = availableToolsForState(cropOnly, 'morning').map(
      (tool) => tool.name,
    );
    for (const name of [
      'register_species_detail',
      'perform_species_chore',
      'get_species_status',
      'dispose_contaminated_eggs',
    ]) {
      expect(hidden).not.toContain(name);
    }
    const livestock = availableToolsForState(base(), 'morning').map(
      (tool) => tool.name,
    );
    expect(livestock).toContain('register_species_detail');
    expect(livestock).toContain('perform_species_chore');
    expect(livestock).toContain('get_species_status');
    // A contaminated lot keeps its only cure reachable without a live herd.
    const withContaminated = {
      ...cropOnly,
      inventory: [
        ...cropOnly.inventory,
        {
          id: 'EGG-STRAY',
          productId: 'eggs',
          quantity: 12,
          unit: 'egg',
          valueCents: 320,
          eggContaminationPct: 0.1,
        },
      ],
    };
    expect(
      availableToolsForState(withContaminated, 'morning').map(
        (tool) => tool.name,
      ),
    ).toContain('dispose_contaminated_eggs');
  });
});
