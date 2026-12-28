/** Round-371c agent-2 sweep: an energy objective (biogas digester) and its hint exist. */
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
  eqip: false,
  digester: false,
};

describe('energy objective', () => {
  test('lists a biogas digester objective tied to the digester action', () => {
    const pending = buildObjectives(undefined, base);
    const objective = pending.find((entry) => entry.id === 'energy');
    expect(objective?.label).toBe('Build a biogas digester');
    expect(objective?.actionId).toBe('digester');
    expect(objective?.done).toBe(false);
    const done = buildObjectives(undefined, { ...base, digester: true });
    expect(done.find((entry) => entry.id === 'energy')?.done).toBe(true);
  });

  test('gives the build_digester action a hint', () => {
    expect(
      actionHint({ id: 'digester', toolName: 'build_digester' }),
    ).toContain('biogas');
  });
});
