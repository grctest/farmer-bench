/** Round-64: rotation refusals publish a wait-until year and alternative crop. */
import { describe, expect, test } from 'bun:test';
import { rotationAcceptance } from '../../src/farmbench/engine/field-history.ts';

// @lat: [[unit#Unit test suite#backlog-r64-agent1]]
describe('rotation refusal wait-until and alternative', () => {
  test('publishes the year the crop can return and an alternative', () => {
    const verdict = rotationAcceptance({
      history: [{ cropId: 'potato', yearIndex: 9 }],
      cropId: 'potato',
      currentYearIndex: 10,
      policy: 'strict',
    });
    expect(verdict.accepted).toBe(false);
    expect(verdict.waitUntilYearIndex).toBe(12);
    expect(verdict.alternativeCropId).toBeDefined();
    expect(verdict.alternativeCropId).not.toBe('potato');
  });

  test('leaves the fields absent when the rotation is accepted', () => {
    const verdict = rotationAcceptance({
      history: [{ cropId: 'soybean', yearIndex: 5 }],
      cropId: 'corn',
      currentYearIndex: 10,
      policy: 'strict',
    });
    expect(verdict.accepted).toBe(true);
    expect(verdict.waitUntilYearIndex).toBeUndefined();
    expect(verdict.alternativeCropId).toBeUndefined();
  });
});
