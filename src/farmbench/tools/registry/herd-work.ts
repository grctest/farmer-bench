/** Agent tool for mustered herd-work days and the vaccine cold chain. */
// @lat: [[livestock-systems#Herd-work days]]

import type { HerdWorkKind } from '../../engine/herd-work.ts';
import {
  HERD_WORK_KINDS,
  herdWorkAlerts,
  herdWorkFor,
  runDrenchDecision,
  runHoofTrimSession,
  runWeighSession,
  scheduleHerdWorkDay,
  vaccineEfficacy,
} from '../../engine/herd-work.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

/** Single entry point for the opt-in herd-work domain. */
export const herdWorkToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 116.1,
    tool: {
      name: 'manage_herd_work',
      domain: 'livestock',
      action: 'manage_herd_work',
      phase: 'M/A/E',
      description:
        'Mustered herd work: schedule a trim/weigh/drench session, complete a trim, weigh or drench decision (drench reports withdrawal ticks and residue-tested products it gates), or read sessions, resistance and vaccine efficacy.',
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
          case 'schedule': {
            const herdId = stringArgAny(input, 'herdId', 'herd_id');
            const kind = stringArgAny(input, 'kind');
            if (!(kind in HERD_WORK_KINDS)) {
              return { state, code: 'VALIDATION_ERROR', data: { kind } };
            }
            const day = numberArg(input, 'day', state.clock.day);
            const result = scheduleHerdWorkDay(
              state,
              herdId,
              kind as HerdWorkKind,
              day,
              state.clock,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { id: result.data.id },
                }
              : { state: result.state, code: result.code, data: { herdId } };
          }
          case 'weigh': {
            const sessionId = stringArgAny(input, 'sessionId', 'session_id');
            const result = runWeighSession(state, sessionId, seed);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { ...result.data, id: sessionId },
                }
              : { state: result.state, code: result.code, data: { sessionId } };
          }
          case 'trim': {
            const sessionId = stringArgAny(input, 'sessionId', 'session_id');
            const result = runHoofTrimSession(state, sessionId);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { ...result.data, id: sessionId },
                }
              : { state: result.state, code: result.code, data: { sessionId } };
          }
          case 'drench': {
            const sessionId = stringArgAny(input, 'sessionId', 'session_id');
            const product = stringArgAny(input, 'product', 'product_id');
            const fecEpg = numberArg(input, 'fecEpg', 0);
            const daysSinceFec = numberArg(input, 'daysSinceFec', 99);
            const result = runDrenchDecision(
              state,
              sessionId,
              product,
              fecEpg,
              daysSinceFec,
              state.clock,
              seed,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { ...result.data, id: sessionId },
                }
              : { state: result.state, code: result.code, data: { sessionId } };
          }
          case 'status': {
            const work = herdWorkFor(state);
            return {
              state,
              code: 'OK' as const,
              data: {
                sessions: work.sessions,
                drenchResistance: work.drenchResistance,
                fridgeTempC: work.fridgeTempC,
                fridgeExcursions: work.fridgeExcursions,
                vaccineEfficacy: vaccineEfficacy(state),
                alerts: herdWorkAlerts(state).map((alert) => alert.id),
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
