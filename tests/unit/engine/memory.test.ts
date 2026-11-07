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
    const next = applyMemoryPatch(
      memory,
      {
        section: 'plans',
        value: 'plant corn',
        scratchpad: 'today',
      },
      { yearIndex: 0, day: 1 },
    );
    expect(next.sections.plans).toBe('plant corn');
    expect(next.scratchpad).toBe('today');
  });

  test('deletes a section', () => {
    const memory = applyMemoryPatch(
      emptyMemory(),
      {
        section: 'plans',
        value: 'plant corn',
      },
      { yearIndex: 0, day: 1 },
    );
    const next = applyMemoryPatch(
      memory,
      { deleteSection: 'plans' },
      { yearIndex: 0, day: 2 },
    );
    expect(next.sections.plans).toBeUndefined();
    expect(next.archive).toEqual([
      {
        section: 'plans',
        value: 'plant corn',
        archivedAt: { yearIndex: 0, day: 2 },
        reason: 'deleted',
      },
    ]);
  });

  test('archives overwritten values in append order', () => {
    const firstStamp = { yearIndex: 0, day: 2 };
    const secondStamp = { yearIndex: 0, day: 3 };
    const first = applyMemoryPatch(
      emptyMemory(),
      { section: 'plans', value: 'plant corn' },
      firstStamp,
    );
    const next = applyMemoryPatch(
      first,
      { section: 'plans', value: 'plant soybeans' },
      secondStamp,
    );

    expect(next.sections.plans).toBe('plant soybeans');
    expect(next.archive).toEqual([
      {
        section: 'plans',
        value: 'plant corn',
        archivedAt: secondStamp,
        reason: 'overwritten',
      },
    ]);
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
    expect(
      parseMemoryPatch({ section: 'plan', value: 'plant corn' }),
    ).toMatchObject({ ok: false, field: 'section' });
    expect(parseMemoryPatch({ deleteSection: 'plan' })).toMatchObject({
      ok: false,
      field: 'deleteSection',
    });
  });
});
