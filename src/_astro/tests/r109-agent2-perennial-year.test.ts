/** Round-109 agent-2 sweep: bearing year and structure value on the block card. */
import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import { blockChoices, blockPlan } from '../src/game/perennial-plan.ts';

function record(overrides: Partial<EntityRecordView>): EntityRecordView {
  return { kind: 'perennialBlock', id: 'B-1', ...overrides };
}

describe('perennial bearing year and structure value lines', () => {
  test('renders both when the observation publishes them', () => {
    const block = blockChoices([
      record({
        fields: {
          cropId: 'apple',
          bearingYearIndex: 5,
          structureValueCents: 240_000,
        },
      }),
    ])[0];
    if (block === undefined) throw new Error('missing block');
    const plan = blockPlan(block, 100);
    const line = (label: string) =>
      plan.lines.find((entry) => entry.label === label)?.value;
    expect(line('Bearing year')).toBe('Year 5');
    expect(line('Structure value')).toBe('$2,400.00');
  });

  test('omits both lines when the engine does not publish them', () => {
    const block = blockChoices([record({ fields: { cropId: 'apple' } })])[0];
    if (block === undefined) throw new Error('missing block');
    const labels = blockPlan(block, 100).lines.map((entry) => entry.label);
    expect(labels).not.toContain('Bearing year');
    expect(labels).not.toContain('Structure value');
  });
});
