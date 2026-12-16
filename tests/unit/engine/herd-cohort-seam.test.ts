/** WP-L01 seam: calving keeps the dam clock, bought-bred seeds gestation, days open. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advanceHerdGestation,
  BREEDING_WINDOWS,
} from '../../../src/farmbench/engine/livestock-breeding.ts';
import { cullClassForHerd } from '../../../src/farmbench/engine/livestock-cohorts.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { buyLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

// @lat: [[unit-engine#Engine unit tests#herd-cohort-seam]]
const catalog = await loadCatalogBundle();
const SEED = 'herd-cohort-seam';
const COW_TERM = BREEDING_WINDOWS['cow']?.gestationDays ?? 283;

function starter(): FarmState {
  return buildStartingState(catalog);
}

function beefHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-BEEF',
    speciesId: 'beef_cow_calf',
    head: 6,
    valueCents: 900_000,
    healthPct: 100,
    conditionScore: 3,
    avgWeightKg: 550,
    feedReserveKg: 5_000,
    waterReserveL: 5_000,
    ...overrides,
  };
}

function stateWith(herd: HerdState): FarmState {
  return { ...starter(), livestock: [herd] };
}

/** Runs one Night phase of the real livestock system over the state. */
function nightTick(state: FarmState, day: number): FarmState {
  const system = createLivestockSystem(catalog.animals);
  return system.run(state, {
    completedClock: { ...state.clock, phase: 'night' as const, day },
    seed: SEED,
  }) as FarmState;
}

function herdOf(state: FarmState, herdId = 'H-BEEF'): HerdState {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) throw new Error(`missing herd ${herdId}`);
  return herd;
}

describe('WP-L01 offspring cohort seam', () => {
  test('a calving patch never rewrites the dam age or weight clock', () => {
    const dam = beefHerd({
      daysSinceBirth: 1_000,
      avgWeightKg: 600,
      breeding: { status: 'bred', daysBred: COW_TERM - 1, species: 'cow' },
    });
    let calving: ReturnType<typeof advanceHerdGestation> | undefined;
    for (let attempt = 0; attempt < 40 && calving === undefined; attempt += 1) {
      const patch = advanceHerdGestation(dam, 'night', {
        seed: `dam-age-${attempt}`,
        yearIndex: 2,
        day: 100,
      });
      if (patch.head !== undefined && patch.head > dam.head) calving = patch;
    }
    expect(calving).toBeDefined();
    expect(calving?.head).toBe(dam.head + 1);
    expect(calving?.breeding?.status).toBe('open');
    // The patch type no longer exposes the dam clock at all; assert at runtime
    // that a calving patch does not carry it.
    const patch = calving as {
      daysSinceBirth?: number;
      avgWeightKg?: number;
    };
    expect(patch.daysSinceBirth).toBeUndefined();
    expect(patch.avgWeightKg).toBeUndefined();
  });

  test('a cow that calves at day 1,000 still reports age >= 1,000 the next day', () => {
    let state = stateWith(
      beefHerd({
        daysSinceBirth: 1_000,
        avgWeightKg: 600,
        breeding: { status: 'bred', daysBred: COW_TERM - 1, species: 'cow' },
      }),
    );
    state = nightTick(state, 100);
    expect(herdOf(state).daysSinceBirth).toBeGreaterThanOrEqual(1_001);
    state = nightTick(state, 101);
    const dam = herdOf(state);
    expect(dam.daysSinceBirth).toBeGreaterThanOrEqual(1_002);
    // The next night's growth pass must not price the dam as a newborn.
    expect(dam.avgWeightKg ?? 0).toBeGreaterThan(500);
  });
});

describe('WP-L01 purchased bred stock', () => {
  test('buying with daysBred 200 yields a bred cow and a calf 83 days later', () => {
    const bought = buyLivestock(
      starter(),
      { species: 'beef_cow_calf', head: 6, daysBred: 200 },
      { catalog },
    );
    expect(bought.code).toBe('OK');
    const herd = bought.state.livestock.find(
      (candidate) => candidate.speciesId === 'beef_cow_calf',
    );
    expect(herd?.breeding).toEqual({
      status: 'bred',
      daysBred: 200,
      species: 'cow',
    });
    expect((bought.data as { bred: boolean }).bred).toBe(true);
    expect(
      (bought.data as { parturitionId?: string }).parturitionId,
    ).toBeDefined();
    if (herd === undefined) throw new Error('missing bred herd');
    let current = herd;
    for (let day = 1; day <= 82; day += 1) {
      current = {
        ...current,
        ...advanceHerdGestation(current, 'night', {
          seed: SEED,
          yearIndex: 0,
          day,
        }),
      };
    }
    expect(current.breeding?.daysBred).toBe(282);
    expect(current.head).toBe(herd.head);
    const calving = advanceHerdGestation(current, 'night', {
      seed: SEED,
      yearIndex: 0,
      day: 83,
    });
    expect(calving.head).toBe(herd.head + 1);
    expect(calving.breeding?.status).toBe('open');
  });

  test('a feedlot purchase with daysBred stays not breedable and echoes it', () => {
    const bought = buyLivestock(
      starter(),
      { species: 'feedlot', head: 10, daysBred: 50 },
      { catalog },
    );
    expect(bought.code).toBe('OK');
    const herd = bought.state.livestock.find(
      (candidate) => candidate.speciesId === 'feedlot',
    );
    expect(herd?.breeding).toBeUndefined();
    expect((bought.data as { bred: boolean }).bred).toBe(false);
    expect(
      (bought.data as { ignoredArgs?: readonly string[] }).ignoredArgs ?? [],
    ).toContain('daysBred');
  });

  test('an invalid daysBred is ignored, not written onto the herd', () => {
    const bought = buyLivestock(
      starter(),
      { species: 'beef_cow_calf', head: 6, daysBred: -5 },
      { catalog },
    );
    expect(bought.code).toBe('OK');
    const herd = bought.state.livestock.find(
      (candidate) => candidate.speciesId === 'beef_cow_calf',
    );
    expect(herd?.breeding).toBeUndefined();
    expect(
      (bought.data as { ignoredArgs?: readonly string[] }).ignoredArgs ?? [],
    ).toContain('daysBred');
  });
});

describe('WP-L01 days-open derivation', () => {
  test('a bred cow is never open_cow culled after a Night tick', () => {
    const stale = beefHerd({
      daysSinceBirth: 800,
      daysOpen: 150,
      breeding: { status: 'bred', daysBred: 40, species: 'cow' },
    });
    const ticked = nightTick(stateWith(stale), 100);
    const herd = herdOf(ticked);
    expect(herd.breeding?.status).toBe('bred');
    expect(herd.daysOpen).toBe(0);
    expect(cullClassForHerd(herd).cullClass).not.toBe('open_cow');
  });

  test('an open cow accrues days open from her persisted calving stamp', () => {
    const open = beefHerd({
      daysSinceBirth: 1_200,
      breeding: { status: 'open', daysBred: 0, species: 'cow' },
      colostrum: { lastBirthYearIndex: 0, lastBirthDay: 10 },
    });
    const ticked = nightTick(stateWith(open), 110);
    expect(herdOf(ticked).daysOpen).toBe(100);
  });

  test('a just-calved cow restarts days open at zero', () => {
    const calving = beefHerd({
      daysSinceBirth: 1_000,
      breeding: { status: 'bred', daysBred: COW_TERM - 1, species: 'cow' },
      colostrum: { lastBirthYearIndex: 0, lastBirthDay: 10 },
    });
    const ticked = nightTick(stateWith(calving), 100);
    expect(herdOf(ticked).daysOpen).toBe(0);
  });

  test('non-breeding species carry no days-open field', () => {
    const ticked = nightTick(starter(), 100);
    expect(herdOf(ticked, 'H-001').daysOpen).toBeUndefined();
  });
});
