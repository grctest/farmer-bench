import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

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
      scratchpad: 'check moisture',
    });

    expect(result).toMatchObject({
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

  describe('get_memory tool', () => {
    test('preserves the full-state response when no query is supplied', async () => {
      const run = await createRun({ seed: 'full-memory-read' });
      const memory = {
        sections: { plans: 'plant corn' },
        scratchpad: 'today only',
      };
      const state = { ...run.state, memory };
      const tool = findTool('get_memory');
      if (tool === undefined) {
        throw new TypeError('get_memory tool is not registered');
      }

      expect(tool.invoke(state, {}).data).toBe(memory);
      expect(tool.invoke(state, undefined).data).toBe(memory);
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
      });
      const secondPage = tool.invoke(state, { cursor: 2, limit: 2 });
      expect(secondPage.data).toEqual({
        items: [{ key: 'watch', value: 'third' }],
        nextCursor: null,
      });
      expect(tool.invoke(state, { section: 'plans' }).data).toEqual({
        items: [{ key: 'plans', value: 'second' }],
        nextCursor: null,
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
