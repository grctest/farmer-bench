/** Defines agent tools for reading and updating the run's bounded memory store. */
import {
  applyMemoryPatch,
  emptyMemory,
  parseMemoryPatch,
} from '../../engine/memory.ts';
import type { OrderedToolDefinition } from '../registry-types.ts';

export const memoryToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 7,
    tool: {
      name: 'get_memory',
      domain: 'memory',
      action: 'get',
      phase: '*',
      description: 'Return agent-managed memory state.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: state.memory ?? emptyMemory(),
      }),
    },
  },
  {
    order: 77,
    tool: {
      name: 'update_memory',
      domain: 'memory',
      action: 'patch',
      phase: '*',
      description: 'Apply a validated memory delta patch.',
      invoke: (state, args) => {
        const parsed = parseMemoryPatch(args);
        if (!parsed.ok) {
          return {
            state,
            code: 'MEMORY_SCHEMA_VIOLATION',
            data: { field: parsed.field, reason: parsed.reason },
          };
        }
        const memory = state.memory ?? emptyMemory();
        const nextMemory = applyMemoryPatch(memory, parsed.patch);
        return {
          state: { ...state, memory: nextMemory },
          code: 'OK',
          data: nextMemory,
        };
      },
    },
  },
];
