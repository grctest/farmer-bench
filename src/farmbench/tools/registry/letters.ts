/** Agent mail tool: seasonal arrival, light triage and routing. */
// @lat: [[information-programs#Physical letters and light triage]]
import { requestConsultation } from '../../engine/consultation.ts';
import { testForageLot } from '../../engine/forage.ts';
import { infoDate } from '../../engine/info-state.ts';
import {
  flagLetter,
  LETTER_REQUIRED_ACTION_ARGS,
  LETTER_TEMPLATES,
  type LetterActionDispatcher,
  type LetterDispatchRequest,
  letterExpiry,
  letterFresh,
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

/**
 * Builds the dispatcher `routeLetter` needs so a routed letter actually invokes
 * the engine action its template requires. Required actions map to the
 * already-registered engine implementations rather than to new tool names.
 */
const LETTER_ACTION_KEY = 'action';
const LETTER_LOT_KEY = 'lotId';

function letterDispatcher(state: FarmState): LetterActionDispatcher {
  return (request: LetterDispatchRequest) => {
    const action = String(request.args[LETTER_ACTION_KEY] ?? 'none');
    if (action === 'test_forage') {
      const lotId = String(request.args[LETTER_LOT_KEY] ?? '');
      const result = testForageLot(state, lotId, state.clock);
      return {
        state: result.ok ? result.state : state,
        ok: result.ok,
        ...(result.ok ? {} : { code: result.code }),
      };
    }
    if (action === 'consult_union_rep') {
      const result = requestConsultation(
        state,
        'union_rep',
        'labour',
        'Union notice requires representation at the grievance meeting',
        state.clock,
        typeof request.args['letterId'] === 'string'
          ? request.args['letterId']
          : undefined,
      );
      return {
        state: result.ok ? result.state : state,
        ok: result.ok,
        ...(result.ok ? {} : { code: result.code }),
      };
    }
    return {
      state,
      ok: false,
      code: 'UNSUPPORTED_LETTER_ACTION',
    };
  };
}

/** Single entry point for the opt-in physical mail domain. */
export const lettersToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 92.1,
    tool: {
      name: 'manage_mail',
      domain: 'observe',
      action: 'manage_mail',
      phase: 'M/A/E',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: { type: 'string' },
          verb: { type: 'string' },
          letterId: { type: 'string' },
          letter_id: { type: 'string' },
          toolName: { type: 'string' },
          tool_name: { type: 'string' },
          count: { type: 'integer', minimum: 1 },
          flagged: { type: 'boolean' },
        },
      },
      description:
        'Bounded physical mail: generate a seasonal batch (receive), read the compact list (list), open one arrived letter (open), flag priority (flag), and route an opened letter to the registered tool named by its requiredAction (route). Receive -> open -> route is required; open reports requiredAction, args and the prerequisite chain. A union_notice dispatches the union_rep consultation engine action directly, keyed by the letter id as requestKey, so it dedupes with consult_union_rep. No inbox, reply, thread or obligation extraction is created.',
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
            const today = infoDate(state.clock.yearIndex, state.clock.day);
            return {
              state,
              code: 'OK' as const,
              data: {
                letters: lettersFor(state).map((letter) => ({
                  id: letter.id,
                  arrivalDay: letter.arrivalDay,
                  dueDay: letter.dueDay,
                  expiresAt: letterExpiry(letter),
                  fresh: letterFresh(letter, today),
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
                    requiredAction: result.data.letter.requiredAction,
                    requiredActionArgs:
                      LETTER_REQUIRED_ACTION_ARGS[
                        result.data.letter.templateId
                      ] ?? {},
                    prerequisiteChain: 'receive -> open -> route',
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
            const result = routeLetter(
              state,
              letterId,
              toolName,
              letterDispatcher(state),
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    letterId,
                    routedTo: toolName,
                    matchesRequired:
                      toolName === result.data.letter.requiredAction,
                    dispatched: result.data.letter.dispatched ?? false,
                    late: result.data.late ?? false,
                  },
                }
              : {
                  state,
                  code: result.code,
                  data: {
                    letterId,
                    toolName,
                    ...(typeof result.data?.['code'] === 'string'
                      ? { dispatchCode: result.data['code'] }
                      : {}),
                  },
                };
          }
          default:
            return { state, code: 'VALIDATION_ERROR', data: { action } };
        }
      },
    },
  },
];
