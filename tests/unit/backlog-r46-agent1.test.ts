/** Round-46: installed wildlife controls publish the field they sit on. */
import { describe, expect, test } from 'bun:test';
import { fieldDecisionProjection } from '../../src/farmbench/engine/observe-alerts.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#backlog-r46-agent1]]
const base = await createRun({ seed: 'r46-wildlife-field' });

function stateWithControl(): FarmState {
  const state = base.state;
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('missing field');
  return {
    ...state,
    fields: state.fields.map((candidate) =>
      candidate.id === field.id
        ? {
            ...candidate,
            wildlife: {
              controls: [
                {
                  id: 'WC-1',
                  controlId: 'fence',
                  installedYearIndex: state.clock.yearIndex,
                  installedDay: state.clock.day,
                },
              ],
              observations: [],
            },
          }
        : candidate,
    ),
  };
}

describe('wildlife control field projection', () => {
  test('publishes the owning fieldId on each installed control', () => {
    const state = stateWithControl();
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const view = fieldDecisionProjection(field, state);
    expect(view.wildlifeObservation?.controls?.[0]?.id).toBe('WC-1');
    expect(view.wildlifeObservation?.controls?.[0]?.fieldId).toBe(field.id);
  });
});
