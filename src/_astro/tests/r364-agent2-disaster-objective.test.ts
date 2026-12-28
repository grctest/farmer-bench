/** Round-364 agent-2 sweep: a disaster-response objective and its hint exist. */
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
};

describe('disaster objective', () => {
  test('lists a disaster response objective that follows the incident action', () => {
    const pending = buildObjectives(undefined, base);
    const objective = pending.find((entry) => entry.id === 'disaster');
    expect(objective?.label).toBe('Respond to a disaster incident');
    expect(objective?.actionId).toBe('respond-incident');
    expect(objective?.done).toBe(false);
    const done = buildObjectives(undefined, { ...base, responded: true });
    expect(done.find((entry) => entry.id === 'disaster')?.done).toBe(true);
  });

  test('gives the incident response action a hint', () => {
    expect(
      actionHint({ id: 'respond-incident', toolName: 'respond_to_incident' }),
    ).toContain('notice window');
  });
});
