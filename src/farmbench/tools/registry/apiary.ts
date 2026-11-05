import { manageBees } from '../registry-livestock.ts';
import type { OrderedToolDefinition } from '../registry-types.ts';

export const apiaryToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 82,
    tool: {
      name: 'manage_bees',
      domain: 'apiary',
      action: 'manage',
      phase: 'M/A/E',
      description:
        'Inspect the apiary or establish a colony using catalog pricing.',
      invoke: (state, args, context) => manageBees(state, args, context),
    },
  },
];
