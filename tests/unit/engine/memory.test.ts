import { describe, expect, test } from 'bun:test';
import {
  applyMemoryPatch,
  clearScratchpad,
  emptyMemory,
  parseMemoryPatch,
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

  test('validates complete, non-conflicting patch operations', () => {
    expect(
      parseMemoryPatch({
        section: 'plans',
        value: 'plant corn',
        scratchpad: 'check moisture',
      }),
    ).toEqual({
      ok: true,
      patch: {
        section: 'plans',
        value: 'plant corn',
        scratchpad: 'check moisture',
      },
    });
    expect(parseMemoryPatch({ scratchpad: '' })).toEqual({
      ok: true,
      patch: { scratchpad: '' },
    });
    expect(parseMemoryPatch({ section: 'plans' })).toMatchObject({
      ok: false,
      field: 'value',
    });
    expect(
      parseMemoryPatch({
        section: 'plans',
        value: 'plant corn',
        deleteSection: 'plans',
      }),
    ).toMatchObject({ ok: false, field: 'deleteSection' });
    expect(
      parseMemoryPatch({ section: 'plans', value: 'plant corn', typo: true }),
    ).toMatchObject({ ok: false, field: 'typo' });
  });
});
