/** Defines agent tools for applying to and managing farm support programs. */
import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

export const programsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 24,
    tool: {
      name: 'apply_grant',
      domain: 'programs',
      action: 'apply',
      phase: 'M/A/E',
      description: 'Apply for a program grant.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const programId = stringArg(input, 'programId');
        const applications = [
          ...(state.programsState?.applications ?? []),
          programId,
        ];
        const funds = { ...(state.programsState?.funds ?? {}) };
        return {
          state: { ...state, programsState: { applications, funds } },
          code: 'OK',
          data: { programId, status: 'submitted' },
        };
      },
    },
  },
];
