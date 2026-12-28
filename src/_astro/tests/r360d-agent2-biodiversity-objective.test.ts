/** Round-360d agent-2 sweep: a biodiversity objective and its beneficial-release hint exist. */
import { describe, expect, test } from 'bun:test';
import { actionHint } from '../src/game/hints.ts';
import { buildObjectives } from '../src/game/tutorial.ts';

const empty = {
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

describe('biodiversity objective', () => {
  test('adds a biodiversity objective that follows the beneficial release', () => {
    const pending = buildObjectives(undefined, empty);
    expect(pending.find((entry) => entry.id === 'biodiversity')?.done).toBe(
      false,
    );
    const done = buildObjectives(undefined, { ...empty, released: true });
    expect(done.find((entry) => entry.id === 'biodiversity')?.done).toBe(true);
  });

  test('gives the beneficial release action a biodiversity hint', () => {
    const hint = actionHint({
      id: 'release-beneficials',
      toolName: 'release_beneficials',
    });
    expect(hint).toContain('biodiversity');
  });
});
