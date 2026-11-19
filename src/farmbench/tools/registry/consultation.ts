/** Agent tool for paid professional consultations with delayed replies. */
// @lat: [[information-programs#Professional consultations]]
import {
  consultationsFor,
  requestConsultation,
  SPECIALISTS,
} from '../../engine/consultation.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

/** Single entry point for the opt-in consultation domain. */
export const consultationToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 92.6,
    tool: {
      name: 'manage_consultation',
      domain: 'observe',
      action: 'manage_consultation',
      phase: 'M/A/E',
      description:
        'Paid specialist opinions with latency and confidence: book a consult with a graded brief (request), or read pending and resolved replies (status). Replies never publish hidden farm truth.',
      invoke: (state: FarmState, args: unknown): ToolInvocationResult => {
        const input = asRecord(args);
        const action = stringArgAny(input, 'action', 'verb');
        switch (action) {
          case 'request': {
            const specialistId = stringArgAny(
              input,
              'specialistId',
              'specialist_id',
            );
            const topic = stringArgAny(input, 'topic', 'subject');
            const brief = stringArgAny(input, 'brief', 'question');
            const result = requestConsultation(
              state,
              specialistId,
              topic,
              brief,
              state.clock,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    id: result.data.id,
                    costCents: result.data.costCents,
                    specialistId,
                    arrivalDay:
                      consultationsFor(result.state).at(-1)?.arrivalDay ?? null,
                  },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { specialistId },
                };
          }
          case 'status': {
            return {
              state,
              code: 'OK' as const,
              data: {
                specialists: Object.keys(SPECIALISTS),
                requests: consultationsFor(state).map((request) => ({
                  id: request.id,
                  specialistId: request.specialistId,
                  topic: request.topic,
                  brief: request.brief,
                  arrivalYearIndex: request.arrivalYearIndex,
                  arrivalDay: request.arrivalDay,
                  confidence: request.confidence ?? null,
                  suggestion: request.suggestion ?? null,
                  conflictOfInterest: request.conflictOfInterest,
                })),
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
