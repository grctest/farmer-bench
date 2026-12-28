/** Round-356 agent-2 sweep: replay frames label an unavailable state hash explicitly. */
import { describe, expect, test } from 'bun:test';
import { replayFrameHashLabel } from '../src/game/replay-hash.ts';

describe('replay frame hash label', () => {
  test('prints the published hash when present', () => {
    expect(replayFrameHashLabel({ stateHash: 'abc123' })).toBe('abc123');
  });

  test('names the unavailable state when the hash is missing', () => {
    expect(
      replayFrameHashLabel({
        hashUnavailableReason: 'the stored snapshot has no state hash',
      }),
    ).toBe(
      'State hash unavailable: the stored snapshot has no state hash.',
    );
  });

  test('falls back to a not-published sentence', () => {
    expect(replayFrameHashLabel({})).toBe(
      'State hash not published for this frame.',
    );
  });
});
