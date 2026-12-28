/** Round-373e agent-2 sweep: the journal names the requested value beside each ignored key. */
import { describe, expect, test } from 'bun:test';
import { ignoredArgNotes } from '../src/game/journal-lines.ts';

describe('ignored argument notes', () => {
  test('carries the requested value next to the ignored key', () => {
    expect(ignoredArgNotes(['price'], { price: 5 })).toBe('price=5');
    expect(ignoredArgNotes(['price', 'floor'], { price: 5 })).toBe(
      'price=5, floor=not sent',
    );
  });
});
