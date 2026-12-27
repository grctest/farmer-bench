/** Round-47c: per-field beneficial eligibility is published with reasons. */
import { describe, expect, test } from 'bun:test';
import { fieldDecisionProjection } from '../../src/farmbench/engine/observe-alerts.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#backlog-r47c-agent1]]
const base = await createRun({ seed: 'r47c-beneficial-eligibility' });

describe('beneficial field eligibility projection', () => {
  test('publishes an eligibility row per beneficial with the crop fit reason', () => {
    const baseField = base.state.fields[0];
    if (baseField === undefined) throw new TypeError('missing field');
    const state = {
      ...base.state,
      fields: base.state.fields.map((candidate) =>
        candidate.id === baseField.id
          ? { ...candidate, cropStand: { cropId: 'corn' } }
          : candidate,
      ),
    } as unknown as FarmState;
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const view = fieldDecisionProjection(field, state);
    const rows = view.beneficialEligibility ?? [];
    expect(rows.length).toBeGreaterThan(0);
    const eligible = rows.find((row) => row.eligible);
    expect(eligible?.beneficialId).toBeDefined();
    const refused = rows.find((row) => !row.eligible);
    expect(refused?.reason).toBe('INCOMPATIBLE_BENEFICIAL');
  });

  test('refuses every beneficial on a bare field with no active crop', () => {
    const baseField = base.state.fields[0];
    if (baseField === undefined) throw new TypeError('missing field');
    const { cropStand: _stand, ...bare } = baseField;
    void _stand;
    const state = {
      ...base.state,
      fields: base.state.fields.map((candidate) =>
        candidate.id === baseField.id ? bare : candidate,
      ),
    } as FarmState;
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const view = fieldDecisionProjection(field, state);
    const rows = view.beneficialEligibility ?? [];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => !row.eligible)).toBe(true);
    expect(rows.every((row) => row.reason === 'NO_ACTIVE_CROP')).toBe(true);
  });
});
