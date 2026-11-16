/** Defines agent tools for bee-colony care, pollination, and honey-related actions. */
import { forcedTreatmentCondemnsLot } from '../../engine/operational-rule-helpers.ts';
import { asRecord, type OrderedToolDefinition } from '../registry-types.ts';

// @lat: [[tool-plumbing#Tool plumbing#Bees and apiary]]
/** Shared bees tool entries constant used across bees calculations. */
export const beesToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 41,
    tool: {
      name: 'get_bee_treatment_guard',
      domain: 'bees',
      action: 'get_bee_guard',
      phase: '*',
      description: 'Return bee treatment guard result.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const condemns = forcedTreatmentCondemnsLot(input['supersOn'] === true);
        return { state, code: 'OK', data: { condemns } };
      },
    },
  },
];
