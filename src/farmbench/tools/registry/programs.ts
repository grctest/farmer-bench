/** Defines agent tools for applying to and managing farm support programs. */
import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';

/** Provisional PLC reference prices (cents/unit) by crop. */
export const ARC_PLC_REFERENCE_CENTS: Readonly<Record<string, number>> = {
  corn: 370,
  soybean: 840,
  winter_wheat: 550,
};

/** ARC/PLC election deadline (day of crop year). Provisional. */
export const ARC_PLC_DEADLINE_DAY = 306;

export const programsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 24,
    tool: {
      name: 'apply_grant',
      domain: 'programs',
      action: 'apply',
      phase: 'M/A/E',
      description:
        'Apply for a program grant. program_id arc_plc records an ARC/PLC election (answers.election ARC|PLC, answers.crop); other ids are recorded as submitted.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const programId = stringArg(input, 'programId');
        if (programId !== 'arc_plc') {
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
        }
        const answers = (input.answers ?? input.Answers ?? {}) as Record<
          string,
          unknown
        >;
        const election = String(answers.election ?? '').toUpperCase();
        const crop = String(answers.crop ?? '');
        if (election !== 'ARC' && election !== 'PLC') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { election, reason: 'election must be ARC or PLC' },
          };
        }
        if (crop !== 'corn' && crop !== 'soybean' && crop !== 'winter_wheat') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { crop, reason: 'crop has no base acres' },
          };
        }
        if (state.clock.day > ARC_PLC_DEADLINE_DAY) {
          return {
            state,
            code: 'DEADLINE_PASSED',
            data: { deadlineDay: ARC_PLC_DEADLINE_DAY },
          };
        }
        const key = `arc_plc:${election}:${crop}`;
        const applications = [...(state.programsState?.applications ?? [])];
        if (!applications.includes(key)) applications.push(key);
        return {
          state: {
            ...state,
            programsState: {
              applications,
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: { programId, election, crop, status: 'elected' },
        };
      },
    },
  },
];
