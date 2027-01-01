/** Event-attendance tools (split from `info-economy.ts` for the file-size gate). */
import {
  attendEvent,
  FARM_EVENT_OFFERS,
  farmEventOffer,
} from '../../engine/info-network.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';
import {
  addOwnerHours,
  MAX_OWNER_WORK_HOURS_PER_DAY,
  ownerHoursToday,
  payCash,
  readInfo,
  withInfo,
} from './info-common.ts';

// @lat: [[tool-plumbing#Tool plumbing#System tool groups#Information economy]]
/** Shared info events tool entries constant used across info events calculations. */
export const infoEventsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 85,
    tool: {
      name: 'attend_event',
      domain: 'observe',
      action: 'attend_event',
      phase: '*',
      description:
        'Attend a published workshop, training or clinic. Consumes owner hours and a fee, and grants a permanent knowledge flag that tightens the published error band of advice from the matching advice source kinds (e.g. extension/agronomist); it does not change field risk rates or settlement prices.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        // The handler is the id authority: it accepts the three spellings it
        // reads and answers an unknown id with UNKNOWN_ID plus the published
        // list. An enum here rejected unknown ids as VALIDATION_ERROR first.
        properties: {
          eventId: { type: 'string' },
          event: { type: 'string' },
          event_id: { type: 'string' },
        },
        allOf: [
          {
            anyOf: [
              {
                properties: { eventId: { type: 'string' } },
                required: ['eventId'],
              },
              {
                properties: { event: { type: 'string' } },
                required: ['event'],
              },
              {
                properties: { event_id: { type: 'string' } },
                required: ['event_id'],
              },
            ],
          },
        ],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const eventId = stringArgAny(input, 'eventId', 'event', 'event_id');
        let offer: ReturnType<typeof farmEventOffer>;
        try {
          offer = farmEventOffer(eventId);
        } catch {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: {
              eventId,
              available: FARM_EVENT_OFFERS.map((entry) => entry.eventId),
            },
          };
        }
        const info = readInfo(state);
        if ((info.knowledgeFlags ?? []).includes(offer.flagId ?? '')) {
          return {
            state,
            code: 'ALREADY_ATTENDED',
            data: { eventId, flagId: offer.flagId },
          };
        }
        const result = attendEvent(offer, {
          ownerHoursAvailable:
            MAX_OWNER_WORK_HOURS_PER_DAY - ownerHoursToday(state),
          cashCents: state.finance.cashCents,
          currentPhase: state.clock.phase,
        });
        if (!result.ok) {
          return { state, code: result.code, data: { detail: result.detail } };
        }
        const paid = payCash(
          state,
          result.attendance.feeCents,
          `Event attendance: ${eventId}`,
        );
        const flags =
          result.attendance.flagId === null
            ? (info.knowledgeFlags ?? [])
            : [...(info.knowledgeFlags ?? []), result.attendance.flagId];
        const attendanceRecord = {
          eventId: offer.eventId,
          flagId: result.attendance.flagId,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          phase: state.clock.phase,
        };
        const attendance = [...(info.attendance ?? []), attendanceRecord];
        return {
          state: withInfo(
            addOwnerHours(paid, result.attendance.ownerHoursCost),
            { ...info, knowledgeFlags: flags, attendance },
          ),
          code: 'OK',
          data: {
            attendance: result.attendance,
            attendanceRecord,
            attendanceHistory: attendance,
            knowledgeFlags: flags,
          },
        };
      },
    },
  },
];
