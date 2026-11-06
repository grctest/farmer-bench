/** Defines agent tools for inspecting and managing livestock herds. */
import { manageLivestock } from '../registry-livestock.ts';
import type { OrderedToolDefinition } from '../registry-types.ts';

export const livestockToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 81,
    tool: {
      name: 'manage_livestock',
      domain: 'livestock',
      action: 'manage',
      phase: 'M/A/E',
      description:
        'Livestock enterprise management; requires livestock ownership.',
      prerequisite: 'livestock',
      invoke: (state, args, context) => manageLivestock(state, args, context),
    },
  },
];
