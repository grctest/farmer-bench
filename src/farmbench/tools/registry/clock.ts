/** Defines agent tools that advance or reflect on the simulation clock. */
import type { OrderedToolDefinition } from '../registry-types.ts';

export const clockToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 78,
    tool: {
      name: 'end_phase',
      domain: 'clock',
      action: 'end_phase',
      phase: '*',
      description:
        'End the current phase and advance the simulation clock; reflect=true requests a Reflection window.',
      invoke: (state, args) => {
        const input =
          args !== null && typeof args === 'object'
            ? (args as Record<string, unknown>)
            : {};
        if (
          Object.hasOwn(input, 'reflect') &&
          typeof input.reflect !== 'boolean'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'reflect', expected: 'boolean' },
          };
        }
        return {
          state,
          code: 'OK',
          data: { phase: state.clock.phase, day: state.clock.day },
        };
      },
    },
  },
  {
    order: 79,
    tool: {
      name: 'end_day',
      domain: 'clock',
      action: 'end_day',
      phase: '*',
      description: 'Advance the simulation until the next morning.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: { phase: state.clock.phase, day: state.clock.day },
      }),
    },
  },
  {
    order: 80,
    tool: {
      name: 'reflect',
      domain: 'clock',
      action: 'reflect',
      phase: 'R',
      description: 'Consume one reflection round.',
      invoke: (state) => ({ state, code: 'OK', data: { reflection: true } }),
    },
  },
];
