/** Round-369d agent-2 sweep: an EQIP cost-share objective and its preapproval hint exist. */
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
};

describe('EQIP objective', () => {
  test('lists an EQIP objective tied to the preapproval tool', () => {
    const pending = buildObjectives(undefined, base);
    const objective = pending.find((entry) => entry.id === 'eqip');
    expect(objective?.label).toBe('Apply for EQIP cost-share');
    expect(objective?.actionId).toBe('tool:apply_eqip_preapproval');
    expect(objective?.done).toBe(false);
    const done = buildObjectives(undefined, { ...base, eqip: true });
    expect(done.find((entry) => entry.id === 'eqip')?.done).toBe(true);
  });

  test('gives the EQIP preapproval tool a hint', () => {
    expect(
      actionHint({
        id: 'tool:apply_eqip_preapproval',
        toolName: 'apply_eqip_preapproval',
      }),
    ).toContain('preapproval');
  });
});
