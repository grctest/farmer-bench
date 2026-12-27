/** Round-99 agent-2 sweep: training yield factor in the perennial plan. */
import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import { blockChoices, blockPlan } from '../src/game/perennial-plan.ts';

function record(overrides: Partial<EntityRecordView>): EntityRecordView {
  return { kind: 'perennialBlock', id: 'B-1', ...overrides };
}

describe('perennial training yield factor', () => {
  test('renders the training yield multiplier when published', () => {
    const block = blockChoices([
      record({
        fields: {
          cropId: 'apple',
          trainingSystem: 'pergola',
          trainingSystemYieldFactor: 1.15,
        },
      }),
    ])[0];
    expect(block).toBeDefined();
    if (block === undefined) return;
    const line = blockPlan(block, 100).lines.find(
      (entry) => entry.label === 'Training yield',
    );
    expect(line?.value).toBe('×1.15');
  });

  test('omits the line when the engine publishes no factor', () => {
    const block = blockChoices([
      record({ fields: { cropId: 'apple', trainingSystem: 'pergola' } }),
    ])[0];
    if (block === undefined) throw new Error('missing block');
    const line = blockPlan(block, 100).lines.find(
      (entry) => entry.label === 'Training yield',
    );
    expect(line).toBeUndefined();
  });
});
