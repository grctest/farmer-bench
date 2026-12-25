/** Agent tool for paid professional consultations with delayed replies. */
import {
  applyNutritionistAdvice,
  cancelConsultation,
  consultationsFor,
  consultEnablingTool,
  cropConsultantStanding,
  MAX_CONSULTATIONS,
  MAX_CONSULTS_PER_SPECIALIST,
  nutritionistConsultStanding,
  requestConsultation,
  resolveSecondOpinion,
  SPECIALIST_TOPICS,
  SPECIALISTS,
  vetConsultStanding,
} from '../../engine/consultation.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

// @lat: [[information-programs#Information, programs, and insurance#Professional consultations]]
/**
 * Names that redirect to the single consultation tool without a second
 * registry entry. Purpose: agents following the design docs' `request_consultation`
 * name reach the same book/status handler. Owner: consultation domain. Sync:
 * redirects must target a registered, provider-visible tool name.
 */
export const CONSULTATION_TOOL_ALIASES: Readonly<Record<string, string>> = {
  request_consultation: 'manage_consultation',
};

/**
 * Brief/question aliases for `consult_union_rep`. Each required branch
 * re-declares its property so strict Ajv can compile the schema.
 */
const UNION_REP_BRIEF_PROPERTIES = {
  brief: { type: 'string' },
  question: { type: 'string' },
} as const;

const UNION_REP_BRIEF_ANY_OF = {
  anyOf: [
    {
      required: ['brief'],
      properties: { brief: UNION_REP_BRIEF_PROPERTIES.brief },
    },
    {
      required: ['question'],
      properties: { question: UNION_REP_BRIEF_PROPERTIES.question },
    },
  ],
} as const;

/** Single entry point for the opt-in consultation domain. */
export const consultationToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 92.6,
    tool: {
      name: 'manage_consultation',
      domain: 'observe',
      action: 'manage_consultation',
      phase: 'M/A/E',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: { type: 'string' },
          verb: { type: 'string' },
          specialistId: { type: 'string' },
          specialist_id: { type: 'string' },
          topic: { type: 'string' },
          subject: { type: 'string' },
          brief: { type: 'string' },
          question: { type: 'string' },
          id: { type: 'string' },
          requestId: { type: 'string' },
          secondId: { type: 'string' },
          secondConsultationId: { type: 'string' },
          requestKey: { type: 'string' },
          key: { type: 'string' },
          consultationId: { type: 'string' },
        },
        allOf: [
          {
            anyOf: [
              {
                properties: { action: { type: 'string' } },
                required: ['action'],
              },
              {
                properties: { verb: { type: 'string' } },
                required: ['verb'],
              },
            ],
          },
          {
            anyOf: [
              {
                not: {
                  anyOf: [
                    {
                      properties: {
                        action: { type: 'string', const: 'request' },
                      },
                      required: ['action'],
                    },
                    {
                      properties: {
                        verb: { type: 'string', const: 'request' },
                      },
                      required: ['verb'],
                    },
                  ],
                },
              },
              {
                allOf: [
                  {
                    anyOf: [
                      {
                        properties: { specialistId: { type: 'string' } },
                        required: ['specialistId'],
                      },
                      {
                        properties: { specialist_id: { type: 'string' } },
                        required: ['specialist_id'],
                      },
                    ],
                  },
                  {
                    anyOf: [
                      {
                        properties: { topic: { type: 'string' } },
                        required: ['topic'],
                      },
                      {
                        properties: { subject: { type: 'string' } },
                        required: ['subject'],
                      },
                    ],
                  },
                  {
                    anyOf: [
                      {
                        properties: { brief: { type: 'string' } },
                        required: ['brief'],
                      },
                      {
                        properties: { question: { type: 'string' } },
                        required: ['question'],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      description:
        'Paid specialist opinions with latency and confidence: book a consult with a graded brief (request), read pending and resolved replies with the shared 24-per-year and 6-per-specialist-per-year budget plus lifetime retained use (status), or cancel an unreplied request before arrival for a full refund (cancel; once the reply is due the fee is forfeited). Fees, lags, accuracy, bias, conflict and topics are listed in status. Lawyer: 30000c, 6-day lag, 0.84 accuracy, 0.03 bias, no conflict, contract topic only. Accountant: 20000c, 5-day lag, 0.88 accuracy, 0.02 bias, finance topic only. Lawyer is no-conflict and standing-neutral: advice never changes reputation or lien standing, but an adverse contract review can hold a sale until rebooked. Crop: 15000c, 3-day lag, 0.86 accuracy, 0.12 disclosed bias; resolve_second_opinion clears a conflict-verification spray hold. Union rep: 5000c, 1-day lag, 0.80 accuracy, 0.06 bias, no conflict, labour topic only; its advice gates payroll. Nutritionist: 12000c, 2-day lag, 0.82 accuracy, 0.10 disclosed bias, nutrition topic only; apply_advice with consultationId turns a resolved reply into a bounded, state-priced ration/mineral change (copper-gated). Replies are advisory and never publish hidden farm truth.',
      invoke: (
        state: FarmState,
        args: unknown,
        context?: { readonly seed?: string },
      ): ToolInvocationResult => {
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
            const requestKey = stringArgAny(input, 'requestKey', 'key');
            const result = requestConsultation(
              state,
              specialistId,
              topic,
              brief,
              state.clock,
              requestKey.length > 0 ? requestKey : undefined,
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
                      consultationsFor(result.state).find(
                        (item) => item.id === result.data.id,
                      )?.arrivalDay ?? null,
                  },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { specialistId },
                };
          }
          case 'status': {
            const requests = consultationsFor(state);
            const yearRequests = requests.filter(
              (request) => request.requestedYearIndex === state.clock.yearIndex,
            );
            const perSpecialistUsed: Record<string, number> = {};
            const perSpecialistUsedLifetime: Record<string, number> = {};
            for (const request of requests) {
              perSpecialistUsedLifetime[request.specialistId] =
                (perSpecialistUsedLifetime[request.specialistId] ?? 0) + 1;
              if (request.requestedYearIndex === state.clock.yearIndex) {
                perSpecialistUsed[request.specialistId] =
                  (perSpecialistUsed[request.specialistId] ?? 0) + 1;
              }
            }
            const specialists = Object.entries(SPECIALISTS).map(
              ([id, specialist]) => ({
                id,
                label: specialist.label,
                costCents: specialist.costCents,
                lagDays: specialist.lagDays,
                accuracy: specialist.accuracy,
                bias: specialist.bias,
                conflict: specialist.conflict,
                topics: SPECIALIST_TOPICS[id as keyof typeof SPECIALISTS],
              }),
            );
            return {
              state,
              code: 'OK' as const,
              data: {
                specialists,
                budgetYearIndex: state.clock.yearIndex,
                requestsUsed: yearRequests.length,
                requestsMax: MAX_CONSULTATIONS,
                requestsUsedLifetime: requests.length,
                perSpecialistUsed,
                perSpecialistUsedLifetime,
                maxPerSpecialist: MAX_CONSULTS_PER_SPECIALIST,
                vetStanding: vetConsultStanding(state),
                cropConsultantStanding: cropConsultantStanding(state),
                nutritionistStanding: nutritionistConsultStanding(state),
                requests: requests.map((request) => ({
                  id: request.id,
                  specialistId: request.specialistId,
                  topic: request.topic,
                  brief: request.brief,
                  arrivalYearIndex: request.arrivalYearIndex,
                  arrivalDay: request.arrivalDay,
                  briefQuality: request.briefQuality,
                  costCents: request.costCents,
                  confidence: request.confidence ?? null,
                  suggestion: request.suggestion ?? null,
                  enablingTool: consultEnablingTool(request),
                  conflictOfInterest: request.conflictOfInterest,
                  conflictNoted: request.conflictNoted ?? false,
                  adviceApplied: request.adviceApplied ?? false,
                  expiresYearIndex: request.expiresYearIndex ?? null,
                  expiresDay: request.expiresDay ?? null,
                  contractReview: request.contractReview ?? null,
                  requestKey: request.requestKey ?? null,
                  deliverable: request.deliverable ?? null,
                  taxDeliverables: request.taxDeliverables ?? [],
                  secondOpinion: request.secondOpinion ?? null,
                })),
              },
            };
          }
          case 'apply_advice': {
            const consultationId = stringArgAny(
              input,
              'consultationId',
              'id',
              'requestId',
            );
            const result = applyNutritionistAdvice(state, consultationId);
            return result.ok
              ? { state: result.state, code: 'OK' as const, data: result.data }
              : {
                  state: result.state,
                  code: result.code,
                  data: { ...(result.data ?? {}), consultationId },
                };
          }
          case 'cancel': {
            const id = stringArgAny(
              input,
              'id',
              'requestId',
              'consultationId',
            );
            const result = cancelConsultation(state, id);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    id,
                    refundCents:
                      typeof result.data?.['costCents'] === 'number'
                        ? result.data['costCents']
                        : 0,
                  },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { id },
                };
          }
          case 'resolve_second_opinion': {
            const id = stringArgAny(
              input,
              'id',
              'requestId',
              'consultationId',
            );
            const secondId = stringArgAny(
              input,
              'secondId',
              'secondConsultationId',
            );
            const result = resolveSecondOpinion(
              state,
              id,
              state.clock,
              context?.seed ?? 'farmbench',
              secondId.length > 0 ? secondId : undefined,
            );
            if (!result.ok) {
              return {
                state: result.state,
                code: result.code,
                data: { id },
              };
            }
            const opinion = consultationsFor(result.state).find(
              (request) => request.id === id,
            )?.secondOpinion;
            return {
              state: result.state,
              code: 'OK' as const,
              data: {
                id,
                cleared: opinion?.cleared ?? false,
                confidence: opinion?.confidence ?? null,
                sourceIds: opinion?.sourceIds ?? [],
                reconciled: opinion?.reconciled ?? false,
              },
            };
          }
          default:
            return { state, code: 'VALIDATION_ERROR', data: { action } };
        }
      },
    },
  },
  {
    order: 92.65,
    tool: {
      name: 'consult_union_rep',
      domain: 'observe',
      action: 'consult_union_rep',
      phase: 'M/A/E',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ...UNION_REP_BRIEF_PROPERTIES,
          requestKey: { type: 'string' },
          key: { type: 'string' },
          letterId: { type: 'string' },
        },
        ...UNION_REP_BRIEF_ANY_OF,
      },
      description:
        'Direct booking of the union representative for a labour grievance. Reads brief/question and books the same paid, state-priced union_rep consultation as manage_consultation request (5000c, 1-day lag, labour topic); requestKey dedupes a routed letter. The reply gates payroll and is advisory, never hidden farm truth.',
      invoke: (state: FarmState, args: unknown): ToolInvocationResult => {
        const input = asRecord(args);
        const brief = stringArgAny(input, 'brief', 'question');
        const requestKey = stringArgAny(input, 'requestKey', 'key', 'letterId');
        const result = requestConsultation(
          state,
          'union_rep',
          'labour',
          brief,
          state.clock,
          requestKey.length > 0 ? requestKey : undefined,
        );
        return result.ok
          ? {
              state: result.state,
              code: 'OK' as const,
              data: {
                id: result.data.id,
                costCents: result.data.costCents,
                specialistId: 'union_rep',
                topic: 'labour',
                arrivalDay:
                  consultationsFor(result.state).find(
                    (item) => item.id === result.data.id,
                  )?.arrivalDay ?? null,
              },
            }
          : {
              state: result.state,
              code: result.code,
              data: { specialistId: 'union_rep', topic: 'labour' },
            };
      },
    },
  },
];

const canonicalConsultationTool = consultationToolEntries.find(
  (entry) => entry.tool.name === 'manage_consultation',
)?.tool;
if (canonicalConsultationTool === undefined) {
  throw new Error('missing canonical consultation tool');
}

/**
 * Request-only schema for the `request_consultation` alias: the alias already
 * forces `action=request`, so it must not require the caller to repeat an
 * action/verb (NUT-L2).
 */
const requestConsultationSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    action: { type: 'string' },
    verb: { type: 'string' },
    specialistId: { type: 'string' },
    specialist_id: { type: 'string' },
    topic: { type: 'string' },
    subject: { type: 'string' },
    brief: { type: 'string' },
    question: { type: 'string' },
    requestKey: { type: 'string' },
    key: { type: 'string' },
  },
  allOf: [
    {
      anyOf: [
        {
          properties: { specialistId: { type: 'string' } },
          required: ['specialistId'],
        },
        {
          properties: { specialist_id: { type: 'string' } },
          required: ['specialist_id'],
        },
      ],
    },
    {
      anyOf: [
        {
          properties: { topic: { type: 'string' } },
          required: ['topic'],
        },
        {
          properties: { subject: { type: 'string' } },
          required: ['subject'],
        },
      ],
    },
    {
      anyOf: [
        {
          properties: { brief: { type: 'string' } },
          required: ['brief'],
        },
        {
          properties: { question: { type: 'string' } },
          required: ['question'],
        },
      ],
    },
  ],
};

/**
 * Provider-visible `request_consultation` alias. It delegates to the single
 * consultation handler with `action=request`, so it adds no second dispatcher
 * or ledger path.
 */
export const consultationAliasToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 92.61,
    tool: {
      ...canonicalConsultationTool,
      name: 'request_consultation',
      action: 'request',
      inputSchema: requestConsultationSchema,
      description:
        'Alias for manage_consultation with action=request: books the same paid, state-priced specialist consult with a graded brief. No separate dispatcher or ledger effect; status and cancellation remain on manage_consultation.',
      invoke: (state, args, context) =>
        canonicalConsultationTool.invoke(
          state,
          { ...asRecord(args), action: 'request' },
          context,
        ),
    },
  },
];
