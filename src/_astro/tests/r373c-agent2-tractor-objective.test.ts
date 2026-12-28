/** Round-373c agent-2 sweep: a row-crop tractor objective exists in the tutorial track. */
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
};

describe('row-crop tractor objective', () => {
  test('lists a tractor objective tied to the machine purchase action', () => {
    const pending = buildObjectives(undefined, base);
    const objective = pending.find((entry) => entry.id === 'tractor');
    expect(objective?.label).toBe('Get a row-crop tractor');
    expect(objective?.actionId).toBe('buy-machine');
    expect(objective?.done).toBe(false);
    const done = buildObjectives(undefined, { ...base, tractor: true });
    expect(done.find((entry) => entry.id === 'tractor')?.done).toBe(true);
  });
});
