/** Defines agent tools for inspecting active events and their effects. */
import type { OrderedToolDefinition } from '../registry-types.ts';

export const eventsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 5,
    tool: {
      name: 'get_events',
      domain: 'events',
      action: 'get_events',
      phase: '*',
      description: 'Return revealed event records and their affected systems.',
      invoke: (state) => ({ state, code: 'OK', data: state.events }),
    },
  },
];
