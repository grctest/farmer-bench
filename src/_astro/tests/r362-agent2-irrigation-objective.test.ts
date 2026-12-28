/** Round-362 agent-2 sweep: an irrigation objective tracks the irrigate action. */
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
};

describe('irrigation objective', () => {
  test('lists an irrigate objective and flips it when irrigation is recorded', () => {
    const pending = buildObjectives(undefined, base);
    const objective = pending.find((entry) => entry.id === 'irrigate');
    expect(objective?.label).toBe('Irrigate a field');
    expect(objective?.actionId).toBe('irrigate');
    expect(objective?.done).toBe(false);
    const done = buildObjectives(undefined, { ...base, irrigated: true });
    expect(done.find((entry) => entry.id === 'irrigate')?.done).toBe(true);
  });
});
