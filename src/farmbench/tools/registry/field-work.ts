/** Defines agent tools for field operations and crop work-order management. */
import type { OrderedToolDefinition } from '../registry-types.ts';
import {
  createFertilizerWorkOrder,
  createHarvestWorkOrder,
  createOperationWorkOrder,
  createPlantingWorkOrder,
} from '../registry-work-orders.ts';

export const fieldWorkToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 11,
    tool: {
      name: 'plant_field',
      domain: 'field_work',
      action: 'plant',
      phase: '*',
      description:
        'Create a full-field planting work order. seed_units is total seed in the first catalog rate unit; machine_id and operator may activate it immediately.',
      invoke: (state, args, context) =>
        createPlantingWorkOrder(state, args, context),
    },
  },
  {
    order: 15,
    tool: {
      name: 'spray_field',
      domain: 'field_work',
      action: 'spray',
      phase: 'M/A/E',
      description: 'Create a spraying work order.',
      invoke: (state, args) => createOperationWorkOrder(state, 'spray', args),
    },
  },
  {
    order: 16,
    tool: {
      name: 'fertilise_field',
      domain: 'field_work',
      action: 'fertilize',
      phase: 'M/A/E',
      description:
        'Create a fertilizer work order using product_id and rate_lb_ac. Product must already be in inventory; acres defaults to the whole field. Fertilizer catalog units are on the named nutrient basis (N, P2O5, or K2O).',
      invoke: (state, args, context) =>
        createFertilizerWorkOrder(state, args, context),
    },
  },
  {
    order: 17,
    tool: {
      name: 'harvest_field',
      domain: 'field_work',
      action: 'harvest',
      phase: '*',
      description: 'Create a full-field harvest work order for a mature crop.',
      invoke: (state, args, context) =>
        createHarvestWorkOrder(state, args, context),
    },
  },
];
