/** Defines agent tools for non-field operations and recurring farm services. */
import { wasteCollectionDue } from '../../engine/m7-remaining.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
} from '../registry-types.ts';

export const operationsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 40,
    tool: {
      name: 'get_waste_status',
      domain: 'operations',
      action: 'get_waste',
      phase: '*',
      description: 'Return waste collection status.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const due = wasteCollectionDue(
          numberArg(input, 'day', 0),
          numberArg(input, 'collectionDay', 0),
        );
        return { state, code: 'OK', data: { due } };
      },
    },
  },
  {
    order: 57,
    tool: {
      name: 'collect_waste',
      domain: 'operations',
      action: 'collect_waste',
      phase: 'M/A/E',
      description: 'Record waste collection.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const collected = input.collected === true;
        const next = {
          ...state,
          m7: {
            ...state.m7,
            waste: { lastCollectionDay: state.clock.day },
          },
        };
        return {
          state: next,
          code: 'OK',
          data: { collected, day: state.clock.day },
        };
      },
    },
  },
];
