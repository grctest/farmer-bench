/** Agent mail tool: seasonal arrival, light triage and routing. */
// @lat: [[information-programs#Physical letters and light triage]]
import {
  flagLetter,
  LETTER_TEMPLATES,
  lettersAlerts,
  lettersFor,
  openLetter,
  receiveLetters,
  routeLetter,
} from '../../engine/letters.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

/** Single entry point for the opt-in physical mail domain. */
export const lettersToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 92.1,
    tool: {
      name: 'manage_mail',
      domain: 'observe',
      action: 'manage_mail',
      phase: 'M/A/E',
      description:
        'Bounded physical mail: generate a seasonal batch (receive), read the compact list (list), open one arrived letter (open), flag priority (flag), and record which existing tool should handle an opened letter (route). No inbox, reply, thread or obligation extraction is created.',
      invoke: (
        state: FarmState,
        args: unknown,
        context?: { seed?: string },
      ): ToolInvocationResult => {
        const input = asRecord(args);
        const action = stringArgAny(input, 'action', 'verb');
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        switch (action) {
          case 'receive': {
            const count = numberArg(input, 'count', 3);
            const result = receiveLetters(state, seed, count);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    count: lettersFor(result.state).length,
                    arrivals: lettersFor(result.state).map((letter) => ({
                      id: letter.id,
                      day: letter.arrivalDay,
                      subject: letter.subject,
                    })),
                  },
                }
              : { state, code: result.code, data: {} };
          }
          case 'list': {
            return {
              state,
              code: 'OK' as const,
              data: {
                letters: lettersFor(state).map((letter) => ({
                  id: letter.id,
                  arrivalDay: letter.arrivalDay,
                  dueDay: letter.dueDay,
                  subject: letter.subject,
                  opened: letter.opened,
                  flagged: letter.flagged,
                  routedTo: letter.routedTo ?? null,
                })),
                alerts: lettersAlerts(state).length,
              },
            };
          }
          case 'open': {
            const letterId = stringArgAny(input, 'letterId', 'letter_id');
            const result = openLetter(state, letterId);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    letter: result.data.letter,
                    template: LETTER_TEMPLATES[result.data.letter.templateId],
                  },
                }
              : { state, code: result.code, data: { letterId } };
          }
          case 'flag': {
            const letterId = stringArgAny(input, 'letterId', 'letter_id');
            const flagged = input['flagged'] !== false;
            const result = flagLetter(state, letterId, flagged);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { letterId, flagged },
                }
              : { state, code: result.code, data: { letterId } };
          }
          case 'route': {
            const letterId = stringArgAny(input, 'letterId', 'letter_id');
            const toolName = stringArgAny(input, 'toolName', 'tool_name');
            const result = routeLetter(state, letterId, toolName);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    letterId,
                    routedTo: toolName,
                    matchesRequired:
                      toolName === result.data.letter.requiredAction,
                  },
                }
              : { state, code: result.code, data: { letterId, toolName } };
          }
          default:
            return { state, code: 'VALIDATION_ERROR', data: { action } };
        }
      },
    },
  },
];
