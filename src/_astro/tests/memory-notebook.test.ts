import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type {
  MemoryArchiveDeskView,
  MemoryDeskView,
} from '../src/api/types.ts';
import {
  MemoryNotebook,
  restoreArgs,
} from '../src/components/game/memory-notebook.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#memory-notebook]]
const baseMemory: MemoryDeskView = {
  sections: [
    {
      section: 'plans',
      entryCount: 2,
      entryIds: ['plan-1', 'plan-2'],
      legacyChars: 12,
      legacyText: 'plant corn',
      archivedCount: 3,
      latestStamp: { yearIndex: 0, day: 5 },
    },
    {
      section: 'notes',
      entryCount: 0,
      entryIds: [],
      legacyChars: 0,
      archivedCount: 1,
    },
  ],
  archive: [
    {
      section: 'plans',
      entryId: 'plan-1',
      value: { what: 'spray field 2', due_day: 4 },
      reason: 'overwritten',
      stamp: { yearIndex: 0, day: 5 },
      truncated: false,
    },
    {
      section: 'notes',
      entryId: 'scratchpad',
      value: 'old scratch',
      reason: 'deleted',
      stamp: { yearIndex: 0, day: 6 },
      truncated: false,
    },
  ],
  archiveNextCursor: null,
  archiveTotal: 2,
  archiveOverflowCount: 5,
  scratchpad: 'check moisture',
  scratchpadChars: 14,
  scratchpadSnapshot: { yearIndex: 0, day: 6 },
  enablingTool: 'get_memory',
  updateTool: 'update_memory',
};

function render(memory: MemoryDeskView | undefined): string {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(
    createElement(MemoryNotebook, {
      memory,
      day: 6,
      yearIndex: 0,
      actions: [],
      onOpenAction: () => undefined,
    }),
  );
  return window.document.body.textContent ?? '';
}

describe('memory notebook desk', () => {
  test('shows notebook sections with counts and the latest stamp', () => {
    const text = render(baseMemory);
    expect(text).toContain('Farm notebook');
    expect(text).toContain('Plans');
    expect(text).toContain('2 entries');
    expect(text).toContain('3 archived');
    expect(text).toContain('last change day 5');
    expect(text).toContain('12 chars of long-form notes');
    expect(text).not.toContain('undefined');
  });

  test('surfaces archive overflow with a count', () => {
    const text = render(baseMemory);
    expect(text).toContain('Archive overflow');
    expect(text).toContain('5 oldest entries were dropped');
  });

  test('lists archive entries with reason and stamp', () => {
    const text = render(baseMemory);
    expect(text).toContain('Archive browser');
    expect(text).toContain('plan-1');
    expect(text).toContain('overwritten');
    expect(text).toContain('day 5');
    expect(text).toContain('cleared scratchpad snapshot');
    expect(text).toContain('Restore this value');
  });

  test('explains the scratchpad clear and links its snapshot', () => {
    const text = render(baseMemory);
    expect(text).toContain('check moisture');
    expect(text).toContain('cleared at the end of the day');
    expect(text).toContain('Last snapshot: day 6');
  });

  test('keeps an empty archive honest', () => {
    const text = render({
      ...baseMemory,
      archive: [],
      archiveTotal: 0,
      archiveOverflowCount: 0,
      scratchpad: '',
      scratchpadSnapshot: undefined,
    });
    expect(text).toContain('Nothing archived yet');
    expect(text).toContain('The scratchpad is empty');
  });

  test('says when memory is not published at all', () => {
    const text = render(undefined);
    expect(text).toContain('not readable in this session');
  });
});

describe('memory restore arguments', () => {
  const entry = (
    overrides: Partial<MemoryArchiveDeskView>,
  ): MemoryArchiveDeskView => ({
    section: 'plans',
    value: 'old plan',
    reason: 'overwritten',
    stamp: { yearIndex: 0, day: 5 },
    truncated: false,
    ...overrides,
  });

  test('restores a structured entry through the patch form', () => {
    expect(
      restoreArgs(
        entry({ entryId: 'plan-1', value: { what: 'spray', due_day: 4 } }),
      ),
    ).toEqual({
      patch: { plans: { 'plan-1': { what: 'spray', due_day: 4 } } },
    });
  });

  test('restores a legacy section value through the legacy form', () => {
    expect(restoreArgs(entry({}))).toEqual({
      section: 'plans',
      value: 'old plan',
    });
  });

  test('restores a scratchpad snapshot to the scratchpad', () => {
    expect(
      restoreArgs(
        entry({ section: 'notes', entryId: 'scratchpad', value: 'old note' }),
      ),
    ).toEqual({ scratchpad: 'old note' });
  });

  test('refuses to restore a truncated value', () => {
    expect(restoreArgs(entry({ truncated: true }))).toBeUndefined();
  });
});
