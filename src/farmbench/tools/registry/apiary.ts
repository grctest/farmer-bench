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
        'Inspect or establish colonies, split, feed, treat, or requeen from inventory, or harvest honey in Evening.',
      invoke: (state, args, context) => manageBees(state, args, context),
    },
  },
];
