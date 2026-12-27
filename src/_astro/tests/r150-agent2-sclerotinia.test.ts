/** Round-150 agent-2 sweep: sclerotinia pressure chip on the field risk strip. */
import { describe, expect, test } from 'bun:test';
import { fieldRisk } from '../src/game/crop-plan.ts';

describe('sclerotinia risk chip', () => {
  test('renders pressure and tone bands', () => {
    const high = fieldRisk({ sclerotiniaPressurePct: 60 }).find(
      (chip) => chip.id === 'sclerotinia',
    );
    expect(high?.value).toBe('60% pressure');
    expect(high?.tone).toBe('danger');
    const low = fieldRisk({ sclerotiniaPressurePct: 5 }).find(
      (chip) => chip.id === 'sclerotinia',
    );
    expect(low?.tone).toBe('info');
  });

  test('is absent when the engine publishes no pressure', () => {
    const chips = fieldRisk({});
    expect(chips.some((chip) => chip.id === 'sclerotinia')).toBe(false);
  });
});
