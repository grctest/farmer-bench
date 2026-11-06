/** Defines agent tools for transporting, storing, and moving farm inventory. */
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
} from '../registry-types.ts';
import { createOperationWorkOrder } from '../registry-work-orders.ts';

export const logisticsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 18,
    tool: {
      name: 'haul_load',
      domain: 'logistics',
      action: 'haul',
      phase: 'M/A/E',
      description: 'Create a hauling work order.',
      invoke: (state, args) => createOperationWorkOrder(state, 'haul', args),
    },
  },
  {
    order: 53,
    tool: {
      name: 'schedule_delivery',
      domain: 'logistics',
      action: 'schedule_delivery',
      phase: 'M/A/E',
      description: 'Schedule a delivery.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const item = {
          id: `DELIVERY-${state.scheduled.length + 1}`,
          dueDay: numberArg(input, 'deliveryDay', state.clock.day),
          kind: 'delivery',
          amountCents: null,
        };
        return {
          state: { ...state, scheduled: [...state.scheduled, item] },
          code: 'OK',
          data: item,
        };
      },
    },
  },
  {
    order: 67,
    tool: {
      name: 'schedule_delivery',
      domain: 'logistics',
      action: 'schedule_delivery',
      phase: 'M/A/E',
      description: 'Schedule a delivery.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const item = {
          id: `DELIVERY-${state.scheduled.length + 1}`,
          dueDay: numberArg(input, 'deliveryDay', state.clock.day),
          kind: 'delivery',
          amountCents: null,
        };
        return {
          state: { ...state, scheduled: [...state.scheduled, item] },
          code: 'OK',
          data: item,
        };
      },
    },
  },
];
