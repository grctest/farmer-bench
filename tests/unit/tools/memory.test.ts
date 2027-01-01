/** Update_memory tool. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#update_memory tool]]
describe('update_memory tool', () => {
  test('rejects malformed patches without changing memory', async () => {
    const run = await createRun({ seed: 'invalid-memory-patch' });
    const memory = {
      sections: { plans: 'keep this plan' },
      scratchpad: 'keep these notes',
    };
    const state = { ...run.state, memory };
    const tool = findTool('update_memory');
    if (tool === undefined) {
      throw new TypeError('update_memory tool is not registered');
    }

    const result = tool.invoke(state, { section: 'plans' });

    expect(result).toMatchObject({
      code: 'MEMORY_SCHEMA_VIOLATION',
      data: { field: 'value' },
    });
    expect(result.state).toBe(state);
    expect(result.state.memory).toBe(memory);
  });

  test('applies a valid patch after validation', async () => {
    const run = await createRun({ seed: 'valid-memory-patch' });
    const tool = findTool('update_memory');
    if (tool === undefined) {
      throw new TypeError('update_memory tool is not registered');
    }

    const result = tool.invoke(run.state, {
      section: 'plans',
      value: 'plant corn',
    });
    const scratchpad = tool.invoke(result.state, {
      scratchpad: 'check moisture',
    });

    expect(result).toMatchObject({
      code: 'OK',
      data: {
        sections: { plans: 'plant corn' },
      },
    });
    expect(scratchpad).toMatchObject({
      code: 'OK',
      data: {
        sections: { plans: 'plant corn' },
        scratchpad: 'check moisture',
      },
    });
  });

  test('archives replaced and deleted values and paginates history', async () => {
    const run = await createRun({ seed: 'memory-archive' });
    const state = {
      ...run.state,
      memory: {
        sections: { plans: 'old plan', notes: 'old note' },
        scratchpad: '',
      },
    };
    const updateTool = findTool('update_memory');
    const readTool = findTool('get_memory');
    if (updateTool === undefined || readTool === undefined) {
      throw new TypeError('memory tools are not registered');
    }

    const overwritten = updateTool.invoke(state, {
      section: 'plans',
      value: 'new plan',
    });
    const deleted = updateTool.invoke(overwritten.state, {
      deleteSection: 'notes',
    });
    const firstPage = readTool.invoke(deleted.state, {
      archive: true,
      limit: 1,
    });
    const secondPage = readTool.invoke(deleted.state, {
      archive: true,
      cursor: 1,
      limit: 1,
    });

    expect(deleted.state.memory?.archive).toEqual([
      {
        section: 'plans',
        value: 'old plan',
        archivedAt: {
          yearIndex: run.state.clock.yearIndex,
          day: run.state.clock.day,
        },
        reason: 'overwritten',
      },
      {
        section: 'notes',
        value: 'old note',
        archivedAt: {
          yearIndex: run.state.clock.yearIndex,
          day: run.state.clock.day,
        },
        reason: 'deleted',
      },
    ]);
    expect(firstPage.data).toMatchObject({
      items: [{ section: 'plans', value: 'old plan' }],
      nextCursor: 1,
    });
    expect(secondPage.data).toMatchObject({
      items: [{ section: 'notes', value: 'old note' }],
      nextCursor: null,
    });
  });

  test('applies structured entries and supports filtered entry reads', async () => {
    const run = await createRun({ seed: 'structured-memory' });
    const updateTool = findTool('update_memory');
    const readTool = findTool('get_memory');
    if (updateTool === undefined || readTool === undefined) {
      throw new TypeError('memory tools are not registered');
    }

    const updated = updateTool.invoke(run.state, {
      patch: {
        plans: {
          spring: { text: 'plant corn', due_day: 30, refs: ['F-001'] },
          fall: { text: 'price grain', due_day: 200 },
        },
        beliefs: {
          corn_yield: { value: 180, as_of_day: 12, basis: 'recent average' },
        },
      },
    });
    const changed = updateTool.invoke(updated.state, {
      patch: {
        plans: {
          spring: { text: 'plant soybeans', due_day: 30, refs: ['F-001'] },
        },
      },
    });
    const firstPage = readTool.invoke(changed.state, {
      section: 'plans',
      limit: 1,
    });
    const secondPage = readTool.invoke(changed.state, {
      section: 'plans',
      cursor: 1,
      limit: 1,
    });
    const selectedEntry = readTool.invoke(changed.state, {
      section: 'plans',
      entry_id: 'spring',
    });
    const archivedEntry = readTool.invoke(changed.state, {
      archive: true,
      section: 'plans',
      entry_id: 'spring',
    });

    expect(updated).toMatchObject({
      code: 'OK',
      state: {
        memory: {
          entries: {
            plans: {
              spring: { text: 'plant corn', due_day: 30, refs: ['F-001'] },
              fall: { text: 'price grain', due_day: 200 },
            },
            beliefs: {
              corn_yield: {
                value: 180,
                as_of_day: 12,
                basis: 'recent average',
              },
            },
          },
        },
      },
    });
    expect(firstPage.data).toMatchObject({
      items: [{ entryId: 'fall' }],
      nextCursor: 1,
    });
    expect(secondPage.data).toMatchObject({
      items: [{ entryId: 'spring' }],
      nextCursor: null,
    });
    expect(selectedEntry.data).toMatchObject({
      items: [{ entryId: 'spring', entry: { text: 'plant soybeans' } }],
      nextCursor: null,
    });
    expect(archivedEntry.data).toMatchObject({
      items: [
        {
          entryId: 'spring',
          value: { text: 'plant corn' },
          reason: 'overwritten',
        },
      ],
      nextCursor: null,
    });
  });

  test('rejects references that are not public engine ids', async () => {
    const run = await createRun({ seed: 'unknown-memory-reference' });
    const tool = findTool('update_memory');
    if (tool === undefined) {
      throw new TypeError('update_memory tool is not registered');
    }

    const result = tool.invoke(run.state, {
      patch: {
        plans: { spring: { text: 'plant corn', refs: ['F-404'] } },
      },
    });

    expect(result).toMatchObject({
      code: 'UNKNOWN_ID',
      data: {
        refs: [{ section: 'plans', entryId: 'spring', id: 'F-404' }],
      },
    });
    expect(result.state).toBe(run.state);
    expect(result.state.memory).toBeUndefined();
  });

  test('requires confirmation before deleting more than three entries', async () => {
    const run = await createRun({ seed: 'confirm-memory-delete' });
    const state = {
      ...run.state,
      memory: {
        sections: {},
        entries: {
          plans: {
            a: { text: 'a' },
            b: { text: 'b' },
            c: { text: 'c' },
            d: { text: 'd' },
          },
        },
        scratchpad: '',
      },
    };
    const tool = findTool('update_memory');
    if (tool === undefined) {
      throw new TypeError('update_memory tool is not registered');
    }
    const patch = {
      patch: { plans: { a: null, b: null, c: null, d: null } },
    };

    const rejected = tool.invoke(state, patch);
    const confirmed = tool.invoke(state, {
      ...patch,
      confirm_delete: true,
    });

    expect(rejected).toMatchObject({
      code: 'CONFIRM_REQUIRED',
      data: {
        deletions: [
          { section: 'plans', entryId: 'a' },
          { section: 'plans', entryId: 'b' },
          { section: 'plans', entryId: 'c' },
          { section: 'plans', entryId: 'd' },
        ],
      },
    });
    expect(rejected.state).toBe(state);
    expect(confirmed).toMatchObject({
      code: 'OK',
      state: { memory: { entries: { plans: {} } } },
    });
    expect(confirmed.state.memory?.archive).toHaveLength(4);
  });

  test('requires confirmation before deleting an entry with an open reference', async () => {
    const run = await createRun({ seed: 'confirm-referenced-memory-delete' });
    const state = {
      ...run.state,
      memory: {
        sections: {},
        entries: {
          plans: {
            spring: { text: 'plant corn', refs: ['F-001'] },
          },
        },
        scratchpad: '',
      },
    };
    const tool = findTool('update_memory');
    if (tool === undefined) {
      throw new TypeError('update_memory tool is not registered');
    }

    const deletion = { patch: { plans: { spring: null } } };
    const rejected = tool.invoke(state, deletion);
    const confirmed = tool.invoke(state, {
      ...deletion,
      confirm_delete: true,
    });

    expect(rejected).toMatchObject({
      code: 'CONFIRM_REQUIRED',
      data: {
        deletions: [{ section: 'plans', entryId: 'spring' }],
        referencedDeletions: [{ section: 'plans', entryId: 'spring' }],
      },
    });
    expect(rejected.state).toBe(state);
    expect(confirmed).toMatchObject({
      code: 'OK',
      state: { memory: { entries: { plans: {} } } },
    });
  });

  test('does not require confirmation for references to completed work orders', async () => {
    const run = await createRun({ seed: 'completed-memory-reference' });
    const workOrder = createWorkOrder({
      id: 'WO-CLOSED',
      operation: 'till',
      fieldId: 'F-001',
      acres: 1,
      plan: {
        passes: 1,
        distanceKm: 1,
        fieldEfficiency: 1,
        areaRateHaH: 1,
        areaRateAcH: 1,
        timeHours: 1,
      },
      createdTick: 0,
    });
    const state = {
      ...run.state,
      workOrders: [{ ...workOrder, status: 'complete' as const }],
      memory: {
        sections: {},
        entries: {
          plans: {
            spring: { text: 'plant corn', refs: ['WO-CLOSED'] },
          },
        },
        scratchpad: '',
      },
    };
    const tool = findTool('update_memory');
    if (tool === undefined) {
      throw new TypeError('update_memory tool is not registered');
    }

    const result = tool.invoke(state, {
      patch: { plans: { spring: null } },
    });

    expect(result).toMatchObject({
      code: 'OK',
      state: { memory: { entries: { plans: {} } } },
    });
  });

  test('allows deleting exactly three entries without confirmation', async () => {
    const run = await createRun({ seed: 'three-memory-deletes' });
    const state = {
      ...run.state,
      memory: {
        sections: {},
        entries: {
          plans: {
            a: { text: 'a' },
            b: { text: 'b' },
            c: { text: 'c' },
          },
        },
        scratchpad: '',
      },
    };
    const tool = findTool('update_memory');
    if (tool === undefined) {
      throw new TypeError('update_memory tool is not registered');
    }

    const result = tool.invoke(state, {
      patch: { plans: { a: null, b: null, c: null } },
    });

    expect(result).toMatchObject({
      code: 'OK',
      state: { memory: { entries: { plans: {} } } },
    });
    expect(result.state.memory?.archive).toHaveLength(3);
  });

  describe('get_memory tool', () => {
    test('default read omits the archive and reports its length', async () => {
      const run = await createRun({ seed: 'full-memory-read' });
      const memory = {
        sections: { plans: 'plant corn' },
        scratchpad: 'today only',
        archive: [
          {
            section: 'plans' as const,
            value: 'old plan',
            archivedAt: { yearIndex: 0, day: 1 },
            reason: 'overwritten' as const,
          },
        ],
        archiveOverflowCount: 2,
      };
      const state = { ...run.state, memory };
      const tool = findTool('get_memory');
      if (tool === undefined) {
        throw new TypeError('get_memory tool is not registered');
      }

      const read = tool.invoke(state, {});
      expect(read.data).toMatchObject({
        sections: { plans: 'plant corn' },
        scratchpad: 'today only',
        archiveLength: 1,
        archiveOverflowCount: 2,
        reminders: [],
      });
      expect(read.data).not.toHaveProperty('archive');
      expect(read.data).toEqual(tool.invoke(state, undefined).data);
    });

    test('returns stable pages with optional section filtering', async () => {
      const run = await createRun({ seed: 'paged-memory-read' });
      const state = {
        ...run.state,
        memory: {
          sections: {
            watch: 'third',
            beliefs: 'first',
            plans: 'second',
          },
          scratchpad: '',
        },
      };
      const tool = findTool('get_memory');
      if (tool === undefined) {
        throw new TypeError('get_memory tool is not registered');
      }

      const firstPage = tool.invoke(state, { limit: 2 });
      expect(firstPage.data).toEqual({
        items: [
          { key: 'beliefs', value: 'first' },
          { key: 'plans', value: 'second' },
        ],
        nextCursor: 2,
        reminders: [],
      });
      const secondPage = tool.invoke(state, { cursor: 2, limit: 2 });
      expect(secondPage.data).toEqual({
        items: [{ key: 'watch', value: 'third' }],
        nextCursor: null,
        reminders: [],
      });
      expect(tool.invoke(state, { section: 'plans' }).data).toEqual({
        items: [{ key: 'plans', value: 'second' }],
        nextCursor: null,
        reminders: [],
      });
    });

    test('rejects invalid queries without changing state', async () => {
      const run = await createRun({ seed: 'invalid-memory-query' });
      const state = {
        ...run.state,
        memory: { sections: { plans: 'keep' }, scratchpad: '' },
      };
      const tool = findTool('get_memory');
      if (tool === undefined) {
        throw new TypeError('get_memory tool is not registered');
      }

      const result = tool.invoke(state, { cursor: -1 });

      expect(result).toMatchObject({
        code: 'MEMORY_SCHEMA_VIOLATION',
        data: { field: 'cursor' },
      });
      expect(result.state).toBe(state);
    });
  });
});

// @lat: [[unit-tools#Tool unit tests#update_memory tool]]
describe('memory tool dispatcher contract', () => {
  test('get_memory reaches archive pages, filters, ref recall and larger limits', async () => {
    const run = await createRun({ seed: 'memory-dispatcher-read' });
    const session = createSession(run);
    await invokeTool(session, 'update_memory', {
      patch: { plans: { p1: { text: 'alpha', refs: ['F-001'] } } },
    });
    await invokeTool(session, 'update_memory', {
      patch: { plans: { p1: { text: 'beta', refs: ['F-001'] } } },
    });
    await invokeTool(session, 'update_memory', {
      section: 'plans',
      value: 'legacy plan',
    });
    await invokeTool(session, 'update_memory', {
      section: 'plans',
      value: 'newer plan',
    });

    const archive = await invokeTool(session, 'get_memory', {
      archive: true,
      cursor: 0,
      limit: 25,
    });
    expect(archive.code).toBe('OK');
    expect(archive.data).toMatchObject({
      items: [
        {
          section: 'plans',
          entryId: 'p1',
          value: { text: 'alpha' },
          reason: 'overwritten',
        },
        { section: 'plans', value: 'legacy plan', reason: 'overwritten' },
      ],
      nextCursor: null,
    });

    const filtered = await invokeTool(session, 'get_memory', {
      archive: true,
      section: 'plans',
      entry_id: 'p1',
      cursor: 0,
      limit: 25,
    });
    expect(filtered.code).toBe('OK');
    expect(filtered.data).toMatchObject({
      items: [{ entryId: 'p1', value: { text: 'alpha' } }],
    });

    const recall = await invokeTool(session, 'get_memory', {
      action: 'recall',
      refs: ['F-001'],
    });
    expect(recall.code).toBe('OK');
    expect(recall.data).toMatchObject({
      hits: [{ section: 'plans', entryId: 'p1', matchedRefs: ['F-001'] }],
    });

    const largeLimit = await invokeTool(session, 'get_memory', {
      cursor: 0,
      limit: 50,
    });
    expect(largeLimit.code).toBe('OK');
  });

  test('update_memory reaches scratchpad, deleteSection and confirm_delete', async () => {
    const run = await createRun({ seed: 'memory-dispatcher-write' });
    const session = createSession(run);

    const scratchpad = await invokeTool(session, 'update_memory', {
      scratchpad: 'check moisture',
    });
    expect(scratchpad.code).toBe('OK');
    const read = await invokeTool(session, 'get_memory', {});
    expect(read.data).toMatchObject({ scratchpad: 'check moisture' });

    await invokeTool(session, 'update_memory', {
      section: 'notes',
      value: 'legacy note',
    });
    const deleted = await invokeTool(session, 'update_memory', {
      deleteSection: 'notes',
    });
    expect(deleted.code).toBe('OK');
    expect(deleted.data).toMatchObject({
      archive: [{ section: 'notes', value: 'legacy note', reason: 'deleted' }],
    });

    await invokeTool(session, 'update_memory', {
      patch: {
        notes: {
          n1: { text: 'one' },
          n2: { text: 'two' },
          n3: { text: 'three' },
          n4: { text: 'four' },
        },
      },
    });
    const bulk = await invokeTool(session, 'update_memory', {
      patch: { notes: { n1: null, n2: null, n3: null, n4: null } },
    });
    expect(bulk.code).toBe('CONFIRM_REQUIRED');
    const confirmed = await invokeTool(session, 'update_memory', {
      patch: { notes: { n1: null, n2: null, n3: null, n4: null } },
      confirm_delete: true,
    });
    expect(confirmed.code).toBe('OK');
  });

  test('default get_memory omits the archive and reports its length', async () => {
    const run = await createRun({ seed: 'memory-dispatcher-summary' });
    const session = createSession(run);
    await invokeTool(session, 'update_memory', {
      section: 'plans',
      value: 'a',
    });
    await invokeTool(session, 'update_memory', {
      section: 'plans',
      value: 'b',
    });

    const summary = await invokeTool(session, 'get_memory', {});
    expect(summary.code).toBe('OK');
    expect(summary.data).toMatchObject({ archiveLength: 1, reminders: [] });
    expect(summary.data).not.toHaveProperty('archive');

    const page = await invokeTool(session, 'get_memory', {
      archive: true,
      limit: 1,
    });
    expect(page.code).toBe('OK');
    expect(page.data).toMatchObject({
      items: [{ value: 'a' }],
      nextCursor: null,
    });
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
