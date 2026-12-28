/** Round-373d agent-2 sweep: tutorial objectives for comparing varieties and setting population. */
import { describe, expect, test } from 'bun:test';
import { buildObjectives } from '../src/game/tutorial.ts';

const base = {
  planted: false,
  tended: false,
  harvested: false,
  sold: false,
  chored: false,
  released: false,
  scouted: false,
  bees: false,
  pond: false,
  irrigated: false,
  grazed: false,
  responded: false,
  cooled: false,
  eqip: false,
  digester: false,
  tractor: false,
  varietyCompared: false,
  populationSet: false,
};

describe('variety compare and population objectives', () => {
  test('lists both objectives and flips them from their progress flags', () => {
    const pending = buildObjectives(undefined, base);
    const compare = pending.find((entry) => entry.id === 'variety-compare');
    const population = pending.find((entry) => entry.id === 'population');
    expect(compare?.label).toBe('Compare seed varieties');
    expect(compare?.actionId).toBe('variety-ranking');
    expect(compare?.done).toBe(false);
    expect(population?.label).toBe('Set a planting population');
    expect(population?.actionId).toBe('plant');
    expect(population?.done).toBe(false);

    const done = buildObjectives(undefined, {
      ...base,
      varietyCompared: true,
      populationSet: true,
    });
    expect(
      done.find((entry) => entry.id === 'variety-compare')?.done,
    ).toBe(true);
    expect(done.find((entry) => entry.id === 'population')?.done).toBe(true);
  });
});
