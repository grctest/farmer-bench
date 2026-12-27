/** Round 83: egg cold-chain notice names a player next action, not a raw tool call. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/index.ts';
import { advanceSpeciesChoresNight } from '../../src/farmbench/engine/species-husbandry.ts';

// @lat: [[unit#Unit test suite#r83-agent3-egg-cold-chain]]
const base = await createRun({ seed: 'r83-egg-cold-chain' });

describe('egg cold-chain notice copy', () => {
  test('does not print a raw sell_product invocation', () => {
    const template = base.state.inventory[0];
    const eggs = {
      ...template,
      id: 'EGG-LOT-1',
      productId: 'eggs',
      unit: 'dozen',
      quantity: 30,
      grade: 'A',
      storageQuality: {
        storedYearIndex: 0,
        storedDay: 1,
        holdingTempC: 20,
      },
    };
    const state = {
      ...base.state,
      inventory: [eggs],
    } as unknown as typeof base.state;
    const next = advanceSpeciesChoresNight(state, {
      ...state.clock,
      day: 10,
      phase: 'night',
    });
    const message = next.notices
      .map((notice) => notice.message)
      .find((text) => text.includes('EGG-LOT-1'));
    expect(message).toBeDefined();
    expect(message).not.toContain('sell_product');
    expect(message).toContain('Sell the eggs on the market desk');
  });
});
