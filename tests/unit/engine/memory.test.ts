import { describe, expect, test } from 'bun:test';
import {
  applyMemoryPatch,
  clearScratchpad,
  emptyMemory,
} from '../../../src/farmbench/engine/memory.ts';

describe('memory patches', () => {
  test('applies section and scratchpad updates', () => {
    const memory = emptyMemory();
    const next = applyMemoryPatch(memory, {
      section: 'plan',
      value: 'plant corn',
      scratchpad: 'today',
    });
    expect(next.sections.plan).toBe('plant corn');
    expect(next.scratchpad).toBe('today');
  });

  test('deletes a section', () => {
    const memory = applyMemoryPatch(emptyMemory(), {
      section: 'plan',
      value: 'plant corn',
    });
    const next = applyMemoryPatch(memory, { deleteSection: 'plan' });
    expect(next.sections.plan).toBeUndefined();
  });

  test('clears within-day notes without deleting cross-day sections', () => {
    expect(
      clearScratchpad({
        sections: { plans: 'plant corn' },
        scratchpad: 'check field moisture',
      }),
    ).toEqual({
      sections: { plans: 'plant corn' },
      scratchpad: '',
    });
  });
});
