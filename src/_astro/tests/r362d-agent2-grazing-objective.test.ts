/** Round-362d agent-2 sweep: a grazing objective and its double-recovery hint exist. */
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
};

describe('grazing objective', () => {
  test('lists a graze objective that follows the pasture-graze action', () => {
    const pending = buildObjectives(undefined, base);
    const objective = pending.find((entry) => entry.id === 'graze');
    expect(objective?.label).toBe('Graze a paddock');
    expect(objective?.actionId).toBe('pasture-graze');
    expect(objective?.done).toBe(false);
    const done = buildObjectives(undefined, { ...base, grazed: true });
    expect(done.find((entry) => entry.id === 'graze')?.done).toBe(true);
  });

  test('hints at double recovery on the pasture-graze action', () => {
    expect(
      actionHint({ id: 'pasture-graze', toolName: 'graze_paddock' }),
    ).toContain('double recovery');
  });
});
