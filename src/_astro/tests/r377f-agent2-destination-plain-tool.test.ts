/** Round-377f agent-2 sweep: the destination board names the ranking capability in plain words, not the raw tool id. */
import { describe, expect, test } from 'bun:test';
import { destinationBoard } from '../src/game/haul-plan.ts';

describe('destination board wording', () => {
  test('replaces the raw get_elevator_matrix tool id with plain language', () => {
    const board = destinationBoard(undefined);
    const text = board.notPublished.map((entry) => entry.reason).join(' ');
    expect(text).not.toContain('get_elevator_matrix');
    expect(text).toContain('elevator ranking tool');
  });
});
