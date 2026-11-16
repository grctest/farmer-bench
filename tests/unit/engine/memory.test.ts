/** Memory patches. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  applyMemoryPatch,
  clearScratchpad,
  emptyMemory,
  parseMemoryPatch,
} from '../../../src/farmbench/engine/memory.ts';

// @lat: [[unit-engine#Engine unit tests#memory patches]]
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
    expect(next.sections['plans']).toBe('plant corn');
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
    expect(next.sections['plans']).toBeUndefined();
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

    expect(next.sections['plans']).toBe('plant soybeans');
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

  test('validates typed section entries before applying an atomic patch', () => {
    const parsed = parseMemoryPatch({
      patch: {
        plans: {
          spring: { text: 'plant corn after the soil warms', due_day: 30 },
        },
        commitments: {
          delivery: {
            what: 'deliver corn to the elevator',
            counterparty: 'Prairie Grain',
            due_day: 250,
            refs: ['C-001'],
          },
        },
        hypotheses: {
          dryland: {
            claim: 'reduced tillage will conserve water',
            evidence: 'soil moisture trend',
            status: 'open',
            check_by: 45,
          },
        },
        watch: {
          rainfall: {
            what: 'rainfall forecast',
            trigger: 'less than 10 mm this week',
            check_by: 25,
          },
        },
        beliefs: {
          yield: { value: 180, as_of_day: 12, basis: 'recent average' },
        },
        lessons: {
          planting: { text: 'wait for trafficable soil', source_day: 8 },
        },
        notes: {
          reminder: { text: 'review the crop plan' },
        },
      },
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      throw new TypeError('valid typed memory patch was rejected');
    }

    const next = applyMemoryPatch(emptyMemory(), parsed.patch, {
      yearIndex: 0,
      day: 1,
    });

    expect(next.entries).toEqual({
      plans: {
        spring: { text: 'plant corn after the soil warms', due_day: 30 },
      },
      commitments: {
        delivery: {
          what: 'deliver corn to the elevator',
          counterparty: 'Prairie Grain',
          due_day: 250,
          refs: ['C-001'],
        },
      },
      hypotheses: {
        dryland: {
          claim: 'reduced tillage will conserve water',
          evidence: 'soil moisture trend',
          status: 'open',
          check_by: 45,
        },
      },
      watch: {
        rainfall: {
          what: 'rainfall forecast',
          trigger: 'less than 10 mm this week',
          check_by: 25,
        },
      },
      beliefs: {
        yield: { value: 180, as_of_day: 12, basis: 'recent average' },
      },
      lessons: {
        planting: { text: 'wait for trafficable soil', source_day: 8 },
      },
      notes: { reminder: { text: 'review the crop plan' } },
    });
    expect(
      parseMemoryPatch({
        patch: { commitments: { contract: { what: 'deliver grain' } } },
      }),
    ).toMatchObject({
      ok: false,
      field: 'commitments.contract.due_day',
    });
    expect(
      parseMemoryPatch({
        patch: {
          hypotheses: {
            test: {
              claim: 'claim',
              evidence: 'evidence',
              status: 'maybe',
            },
          },
        },
      }),
    ).toMatchObject({ ok: false, field: 'hypotheses.test.status' });
    expect(
      parseMemoryPatch({ patch: { notes: { empty: { text: '' } } } }),
    ).toMatchObject({ ok: false, field: 'notes.empty.text' });
  });

  test('archives overwritten and deleted structured entries', () => {
    const initial = applyMemoryPatch(
      emptyMemory(),
      { entries: { plans: { spring: { text: 'plant corn' } } } },
      { yearIndex: 0, day: 1 },
    );
    const next = applyMemoryPatch(
      initial,
      {
        entries: {
          plans: { spring: { text: 'plant soybeans' }, later: null },
        },
      },
      { yearIndex: 0, day: 2 },
    );
    const deleted = applyMemoryPatch(
      next,
      { entries: { plans: { spring: null } } },
      { yearIndex: 0, day: 3 },
    );

    expect(deleted.entries?.plans).toEqual({});
    expect(deleted.archive).toEqual([
      {
        section: 'plans',
        entryId: 'spring',
        value: { text: 'plant corn' },
        archivedAt: { yearIndex: 0, day: 2 },
        reason: 'overwritten',
      },
      {
        section: 'plans',
        entryId: 'spring',
        value: { text: 'plant soybeans' },
        archivedAt: { yearIndex: 0, day: 3 },
        reason: 'deleted',
      },
    ]);
  });

  test('preserves reserved-looking entry ids as ordinary keys', () => {
    const parsed = parseMemoryPatch({
      patch: {
        notes: Object.fromEntries([['__proto__', { text: 'keep safely' }]]),
      },
    });
    if (!parsed.ok) {
      throw new TypeError('reserved-looking entry id was rejected');
    }

    const next = applyMemoryPatch(emptyMemory(), parsed.patch, {
      yearIndex: 0,
      day: 1,
    });

    expect(Object.hasOwn(next.entries?.notes ?? {}, '__proto__')).toBe(true);
    expect(
      Object.getOwnPropertyDescriptor(next.entries?.notes ?? {}, '__proto__')
        ?.value,
    ).toEqual({ text: 'keep safely' });
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(applyMemoryPatch).not.toBeAny();
expectTypeOf(clearScratchpad).not.toBeAny();
expectTypeOf(emptyMemory).not.toBeAny();
expectTypeOf(parseMemoryPatch).not.toBeAny();
