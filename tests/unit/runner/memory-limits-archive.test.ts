/** Memory limits and archival policy. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  applyMemoryPatch,
  emptyMemory,
  MEMORY_ARCHIVE_ENTRY_LIMIT,
  MEMORY_ENTRY_CHARACTER_LIMIT,
  MEMORY_SCRATCHPAD_CHARACTER_LIMIT,
  MEMORY_SECTION_CHARACTER_LIMIT,
  MEMORY_SECTION_ENTRY_LIMIT,
  type MemoryState,
  paginateMemory,
  paginateMemoryArchive,
  paginateMemoryEntries,
  parseMemoryPatch,
} from '../../../src/farmbench/engine/memory.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const stamp = { yearIndex: 0, day: 1 };

// @lat: [[unit-runner#Runner unit tests#memory limits and archival policy]]
describe('memory limits and archival policy', () => {
  test('oversized section, scratchpad and entry values are rejected without mutation', async () => {
    const run = await createRun({ seed: 'memory-limit-seed' });
    const update = findTool('update_memory');
    if (update === undefined) throw new TypeError('update_memory missing');
    const state = {
      ...run.state,
      memory: { sections: { plans: 'keep' }, scratchpad: 'keep' },
    };

    const section = update.invoke(state, {
      section: 'plans',
      value: 'x'.repeat(MEMORY_SECTION_CHARACTER_LIMIT + 1),
    });
    const scratchpad = update.invoke(state, {
      scratchpad: 'x'.repeat(MEMORY_SCRATCHPAD_CHARACTER_LIMIT + 1),
    });
    const entry = update.invoke(state, {
      patch: {
        notes: {
          tooBig: { text: 'x'.repeat(MEMORY_ENTRY_CHARACTER_LIMIT + 1) },
        },
      },
    });

    expect(section).toMatchObject({
      code: 'MEMORY_SCHEMA_VIOLATION',
      data: { field: 'value' },
    });
    expect(scratchpad).toMatchObject({
      code: 'MEMORY_SCHEMA_VIOLATION',
      data: { field: 'scratchpad' },
    });
    expect(entry).toMatchObject({
      code: 'MEMORY_SCHEMA_VIOLATION',
      data: { field: 'notes.tooBig.entry' },
    });
    expect(section.state).toBe(state);
    expect(scratchpad.state).toBe(state);
    expect(entry.state).toBe(state);
  });

  test('section entry capacity is bounded and existing entries stay readable', async () => {
    const entries = Object.fromEntries(
      Array.from({ length: MEMORY_SECTION_ENTRY_LIMIT }, (_, index) => [
        `p${index}`,
        { text: `plan ${index}` },
      ]),
    );
    const memory = {
      sections: {},
      entries: { plans: entries },
      scratchpad: '',
    };
    const parsed = parseMemoryPatch({
      patch: { plans: { overflow: { text: 'one too many' } } },
    });
    expect(parsed.ok).toBe(true);
    const update = findTool('update_memory');
    if (update === undefined) throw new TypeError('update_memory missing');
    const run = await createRun({ seed: 'memory-capacity-seed' });
    const result = update.invoke(
      { ...run.state, memory },
      {
        patch: { plans: { overflow: { text: 'one too many' } } },
      },
    );
    expect(result).toMatchObject({
      code: 'MEMORY_SECTION_FULL',
      data: {
        section: 'plans',
        currentCount: MEMORY_SECTION_ENTRY_LIMIT,
        limit: MEMORY_SECTION_ENTRY_LIMIT,
      },
    });
  });

  test('section, entry and archive pagination has no omissions or duplicates', () => {
    const sections = Object.fromEntries(
      Array.from({ length: 23 }, (_, index) => [
        `section_${String(index).padStart(2, '0')}`,
        `value ${index}`,
      ]),
    );
    const entries = Object.fromEntries(
      Array.from({ length: 17 }, (_, index) => [
        `entry_${String(index).padStart(2, '0')}`,
        { text: `entry ${index}` },
      ]),
    );
    let memory: MemoryState = {
      ...emptyMemory(),
      sections,
      entries: { plans: entries },
    };
    for (let index = 0; index < 31; index += 1) {
      memory = applyMemoryPatch(
        memory,
        { section: 'plans', value: `plan ${index}` },
        stamp,
      );
    }

    const sectionKeys: string[] = [];
    let cursor: number | null = 0;
    while (cursor !== null) {
      const page = paginateMemory(memory, cursor, 4);
      sectionKeys.push(...page.items.map((item) => item.key));
      cursor = page.nextCursor;
    }
    expect(sectionKeys).toHaveLength(Object.keys(sections).length + 1);
    expect(new Set(sectionKeys).size).toBe(sectionKeys.length);

    const entryIds: string[] = [];
    cursor = 0;
    while (cursor !== null) {
      const page = paginateMemoryEntries(memory, 'plans', cursor, 3);
      entryIds.push(...page.items.map((item) => item.entryId));
      cursor = page.nextCursor;
    }
    expect(entryIds).toHaveLength(17);
    expect(new Set(entryIds).size).toBe(17);

    const archive: string[] = [];
    cursor = 0;
    while (cursor !== null) {
      const page = paginateMemoryArchive(memory, cursor, 7);
      archive.push(
        ...page.items.map((item) => `${item.section}:${String(item.value)}`),
      );
      cursor = page.nextCursor;
    }
    expect(archive).toHaveLength(30);
    expect(new Set(archive).size).toBe(30);
  });

  test('archive retention is bounded and reports dropped oldest records', () => {
    const archive = Array.from(
      { length: MEMORY_ARCHIVE_ENTRY_LIMIT },
      (_, index) => ({
        section: 'notes' as const,
        value: `old ${index}`,
        archivedAt: stamp,
        reason: 'overwritten' as const,
      }),
    );
    const next = applyMemoryPatch(
      { sections: { notes: 'current' }, scratchpad: '', archive },
      { section: 'notes', value: 'newer' },
      stamp,
    );
    expect(next.archive).toHaveLength(MEMORY_ARCHIVE_ENTRY_LIMIT);
    expect(next.archive?.[0]?.value).toBe('old 1');
    expect(next.archive?.at(-1)?.value).toBe('current');
    expect(next.archiveOverflowCount).toBe(1);
    const page = paginateMemoryArchive(next, 0, 5);
    expect(page.overflowCount).toBe(1);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(MEMORY_ARCHIVE_ENTRY_LIMIT).not.toBeAny();
expectTypeOf(MEMORY_ENTRY_CHARACTER_LIMIT).not.toBeAny();
expectTypeOf(MEMORY_SCRATCHPAD_CHARACTER_LIMIT).not.toBeAny();
expectTypeOf(MEMORY_SECTION_CHARACTER_LIMIT).not.toBeAny();
expectTypeOf(MEMORY_SECTION_ENTRY_LIMIT).not.toBeAny();
expectTypeOf(applyMemoryPatch).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(emptyMemory).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(paginateMemory).not.toBeAny();
expectTypeOf(paginateMemoryArchive).not.toBeAny();
expectTypeOf(paginateMemoryEntries).not.toBeAny();
expectTypeOf(parseMemoryPatch).not.toBeAny();
