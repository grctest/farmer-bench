/** Round-358b agent-2 sweep: a missing run outcome reads unavailable with its reason. */
import { describe, expect, test } from 'bun:test';
import { runOutcomeReadout } from '../src/game/run-outcome.ts';

describe('run outcome readout', () => {
  test('prints a published outcome as-is', () => {
    expect(runOutcomeReadout({ outcome: 'completed' })).toEqual({
      label: 'completed',
    });
  });

  test('names the reason when the outcome is missing', () => {
    expect(runOutcomeReadout({ status: 'failed' })).toEqual({
      label: 'unavailable',
      reason: 'run status is failed',
    });
    expect(runOutcomeReadout({ failureClass: 'timeout' })).toEqual({
      label: 'unavailable',
      reason: 'failed as timeout',
    });
  });

  test('falls back to an honest reason when neither outcome nor status is on file', () => {
    expect(runOutcomeReadout({})).toEqual({
      label: 'unavailable',
      reason: 'the run has no outcome or status on file',
    });
  });
});
