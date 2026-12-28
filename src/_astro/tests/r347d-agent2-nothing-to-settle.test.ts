/** Round-347d agent-2 sweep: a quiet advance states that there is nothing to settle. */
import { describe, expect, test } from 'bun:test';
import { boundaryReceiptLines } from '../src/components/game/day-clock.tsx';
import { explainCode } from '../src/game/language.ts';

describe('quiet advance receipt', () => {
  test('uses the NOTHING_TO_SETTLE copy when the delta did not change', () => {
    const lines = boundaryReceiptLines(
      {
        changed: false,
        cashDeltaCents: 0,
        newMessages: 0,
        alertDelta: 0,
        deadlineDelta: 0,
        dayChanged: false,
        phaseChanged: false,
      },
      undefined,
    );
    expect(lines).toEqual([explainCode('NOTHING_TO_SETTLE')]);
    expect(lines[0]).toContain('nothing left to settle');
  });

  test('leaves the receipt unchanged when the delta did change', () => {
    const lines = boundaryReceiptLines(
      {
        changed: true,
        cashDeltaCents: 5_000,
        newMessages: 0,
        alertDelta: 0,
        deadlineDelta: 0,
        dayChanged: false,
        phaseChanged: false,
      },
      undefined,
    );
    expect(lines.some((line) => line.includes('nothing left to settle'))).toBe(
      false,
    );
  });
});
