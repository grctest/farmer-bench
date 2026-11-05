import { dryingCostCents, safeStorageMoisture } from '../../engine/drying.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
} from '../registry-types.ts';

export const storageToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 25,
    tool: {
      name: 'manage_storage',
      domain: 'storage',
      action: 'manage',
      phase: 'M/A/E',
      description: 'Estimate drying cost and storage safety.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const bushels = numberArg(input, 'bushels', 0);
        const moisture = numberArg(input, 'moisturePct', 0);
        const maxMoisture = numberArg(input, 'maxMoisturePct', 15);
        const cost = dryingCostCents(
          bushels,
          numberArg(input, 'rateCentsPerBu', 8),
        );
        return {
          state,
          code: safeStorageMoisture(moisture, maxMoisture)
            ? 'OK'
            : 'UNSAFE_STORAGE',
          data: {
            dryingCostCents: cost,
            safe: safeStorageMoisture(moisture, maxMoisture),
          },
        };
      },
    },
  },
];
