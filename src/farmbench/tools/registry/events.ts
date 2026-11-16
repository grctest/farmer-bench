/** Defines agent tools for inspecting active events and their effects. */
import {
  eventStage,
  summarizeEventBreadth,
} from '../../engine/events-breadth.ts';
import {
  chainSeasonStage,
  LIFECYCLE_CHAINS,
} from '../../engine/lifecycle-chains.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems]]
/** Shared events tool entries constant used across events calculations. */
export const eventsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 5,
    tool: {
      name: 'get_events',
      domain: 'events',
      action: 'get_events',
      phase: '*',
      description:
        'Return revealed event records. Use action=summary for staged, magnitudes and affected systems; action=chains for lifecycle-chain status; default returns the raw event list.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const action =
          stringArg(input, 'action') || stringArg(input, 'view') || 'list';
        if (action === 'summary' || action === 'stages') {
          const summaries = summarizeEventBreadth(
            state.events,
            state.clock.ticks,
          );
          return {
            state,
            code: 'OK',
            data: {
              events: summaries,
              count: summaries.length,
              active: summaries.filter(
                (row) => row.stage === 'onset' || row.stage === 'active',
              ).length,
            },
          };
        }
        if (action === 'chains' || action === 'chain_status') {
          return {
            state,
            code: 'OK',
            data: {
              chains: LIFECYCLE_CHAINS.map((chain) => ({
                ...chain,
                seasonStage: chainSeasonStage(chain, state.clock.day),
              })),
            },
          };
        }
        return {
          state,
          code: 'OK',
          data: state.events.map((event) => ({
            ...event,
            stage: eventStage(event, state.clock.ticks),
          })),
        };
      },
    },
  },
  {
    order: 5.1,
    tool: {
      name: 'get_events_summary',
      domain: 'events',
      action: 'summary',
      phase: '*',
      description:
        'Return objective event summaries with stage, magnitude and affected systems; never estimates causal impact.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: {
          events: summarizeEventBreadth(state.events, state.clock.ticks),
          count: state.events.length,
        },
      }),
    },
  },
];
