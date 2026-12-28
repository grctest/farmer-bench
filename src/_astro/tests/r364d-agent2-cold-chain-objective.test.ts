/** Round-364d agent-2 sweep: a flower cooler/cold-chain objective and its hint exist. */
import { describe, expect, test } from 'bun:test';
import { actionHint } from '../src/game/hints.ts';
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
};

describe('cold-chain objective', () => {
  test('lists a cooler-holding objective that follows the hold-flowers action', () => {
    const pending = buildObjectives(undefined, base);
    const objective = pending.find((entry) => entry.id === 'cold-chain');
    expect(objective?.label).toBe('Hold cut flowers in the cooler');
    expect(objective?.actionId).toBe('hold-flowers');
    expect(objective?.done).toBe(false);
    const done = buildObjectives(undefined, { ...base, cooled: true });
    expect(done.find((entry) => entry.id === 'cold-chain')?.done).toBe(true);
  });

  test('gives the hold-flowers action a cold-chain hint', () => {
    expect(
      actionHint({ id: 'hold-flowers', toolName: 'hold_flowers' }),
    ).toContain('Cold chain');
  });
});
