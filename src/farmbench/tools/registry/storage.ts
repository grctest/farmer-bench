import { estimateDrying, safeStorageMoisture } from '../../engine/drying.ts';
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
        const estimate = estimateDrying(
          bushels,
          moisture,
          maxMoisture,
          numberArg(input, 'rateCentsPerBu', 8),
        );
        const bushelStorageCapacityBu = state.structures.reduce(
          (total, structure) => {
            if (structure.capacityUnit !== 'bu') return total;
            if (
              !Number.isFinite(structure.capacity) ||
              structure.capacity < 0
            ) {
              throw new RangeError(
                `structure ${structure.id} has invalid bushel capacity`,
              );
            }
            const capacity = total + structure.capacity;
            if (!Number.isFinite(capacity)) {
              throw new RangeError(
                'bushel storage capacity exceeds finite range',
              );
            }
            return capacity;
          },
          0,
        );
        const storedGrainBu = state.inventory.reduce(
          (total, lot) => (lot.unit === 'bu' ? total + lot.quantity : total),
          0,
        );
        if (!Number.isFinite(storedGrainBu) || storedGrainBu < 0) {
          throw new RangeError('stored grain quantity is invalid');
        }
        const availableStorageBu = Math.max(
          0,
          bushelStorageCapacityBu - storedGrainBu,
        );
        const capacityShortfallBu = Math.max(
          0,
          estimate.outputQuantityBu - availableStorageBu,
        );
        const fitsStorage = capacityShortfallBu === 0;
        const moistureSafe = safeStorageMoisture(moisture, maxMoisture);
        const safe = moistureSafe && fitsStorage;
        return {
          state,
          code: safe ? 'OK' : 'UNSAFE_STORAGE',
          data: {
            dryingCostCents: estimate.dryingCostCents,
            driedBushels: estimate.outputQuantityBu,
            shrinkBushels: estimate.shrinkBushels,
            moisturePointsRemoved: estimate.moisturePointsRemoved,
            targetMoisturePct: estimate.targetMoisturePct,
            dryingHours: estimate.dryingHours,
            fuelGallons: estimate.fuelGallons,
            bushelStorageCapacityBu,
            storedGrainBu,
            availableStorageBu,
            capacityShortfallBu,
            moistureSafe,
            fitsStorage,
            safe,
          },
        };
      },
    },
  },
];
