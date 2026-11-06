/** Defines agent tools for reading and updating the run's bounded memory store. */
import {
  applyMemoryPatch,
  emptyMemory,
  type MemoryPatch,
} from '../../engine/memory.ts';
import { asRecord, type OrderedToolDefinition } from '../registry-types.ts';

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
        const input = asRecord(args);
        const memory = state.memory ?? emptyMemory();
        const nextMemory = applyMemoryPatch(memory, {
          section:
            typeof input.section === 'string' ? input.section : undefined,
          value: typeof input.value === 'string' ? input.value : undefined,
          deleteSection:
            typeof input.deleteSection === 'string'
              ? input.deleteSection
              : undefined,
          scratchpad:
            typeof input.scratchpad === 'string' ? input.scratchpad : undefined,
        } as MemoryPatch);
        return {
          state: { ...state, memory: nextMemory },
          code: 'OK',
          data: nextMemory,
        };
      },
    },
  },
];
