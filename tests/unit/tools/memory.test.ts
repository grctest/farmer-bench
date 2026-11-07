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
});
