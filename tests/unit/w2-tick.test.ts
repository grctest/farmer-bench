/** W2 live-tick wiring regressions: mortality, hunger and determinism. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createLivestockSystem } from '../../src/farmbench/engine/livestock.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#w2-tick]]
const catalog = await loadCatalogBundle();

function singleHerdState(input: {
  readonly head: number;
  readonly feedKg: number;
  readonly waterL: number;
  readonly healthPct: number;
}): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    fields: [],
    notices: [],
    livestock: [
      {
        id: 'H-W2',
        speciesId: 'sheep',
        head: input.head,
        valueCents: 500_000,
        feedReserveKg: input.feedKg,
        feedReserveValueCents: input.feedKg > 0 ? 15_000 : 0,
        waterReserveL: input.waterL,
        healthPct: input.healthPct,
        housing: 'confined',
      },
    ],
  };
}

function runNights(state: FarmState, seed: string, nights: number): FarmState {
  const system = createLivestockSystem(catalog.animals);
  let current = state;
  for (let night = 0; night < nights; night += 1) {
    current = system.run(current, {
      completedClock: clockAtTick(3 + night * 4),
      seed,
    }) as FarmState;
  }
  return current;
}

function headOf(state: FarmState): number {
  const herd = state.livestock.find((candidate) => candidate.id === 'H-W2');
  if (herd === undefined) throw new Error('missing W2 herd');
  return herd.head;
}

describe('w2 live-tick wiring', () => {
  test('a starved herd loses more head than a fed herd', () => {
    const fed = runNights(
      singleHerdState({
        head: 60,
        feedKg: 10_000,
        waterL: 100_000,
        healthPct: 100,
      }),
      'w2-starve-fed',
      4,
    );
    const starved = runNights(
      singleHerdState({ head: 60, feedKg: 0, waterL: 100_000, healthPct: 100 }),
      'w2-starve-empty',
      4,
    );
    expect(headOf(starved)).toBeLessThan(headOf(fed));
  });

  test('healthPct changes tick mortality with feed and water held equal', () => {
    const healthy = runNights(
      singleHerdState({
        head: 60,
        feedKg: 10_000,
        waterL: 100_000,
        healthPct: 100,
      }),
      'w2-health-high',
      4,
    );
    const sick = runNights(
      singleHerdState({
        head: 60,
        feedKg: 10_000,
        waterL: 100_000,
        healthPct: 0,
      }),
      'w2-health-low',
      4,
    );
    expect(headOf(sick)).toBeLessThan(headOf(healthy));
  });

  test('death notices are neither duplicated nor missing', () => {
    const result = runNights(
      singleHerdState({ head: 60, feedKg: 0, waterL: 100_000, healthPct: 100 }),
      'w2-notices',
      3,
    );
    const attrition = result.notices.filter(
      (notice) => notice.code === 'HERD_ATTRITION',
    );
    expect(attrition).toHaveLength(3);
    expect(new Set(attrition.map((notice) => notice.id)).size).toBe(3);
    const reported = attrition.reduce((total, notice) => {
      const match = /lost (\d+) head/.exec(notice.message);
      return total + (match === null ? 0 : Number(match[1]));
    }, 0);
    expect(reported).toBe(60 - headOf(result));
  });

  test('a fixed seed reproduces head, health and notices exactly', () => {
    const makeState = () =>
      singleHerdState({ head: 60, feedKg: 0, waterL: 100_000, healthPct: 40 });
    const first = runNights(makeState(), 'w2-determinism', 4);
    const second = runNights(makeState(), 'w2-determinism', 4);
    expect(headOf(first)).toBe(headOf(second));
    expect(first.livestock.map((herd) => herd.healthPct)).toEqual(
      second.livestock.map((herd) => herd.healthPct),
    );
    expect(first.notices).toEqual(second.notices);
  });
});
