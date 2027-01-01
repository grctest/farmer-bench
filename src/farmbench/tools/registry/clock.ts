/** Defines agent tools that advance or reflect on the simulation clock. */
import {
  buildObservation,
  criticalWakeAlerts,
  shouldWakeEarlyForAlerts,
} from '../../engine/observe.ts';
import type { OrderedToolDefinition } from '../registry-types.ts';

// @lat: [[tool-plumbing#Tool plumbing#System tool groups#Time and foundation]]
/** Shared clock tool entries constant used across clock calculations. */
export const clockToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 78,
    tool: {
      name: 'end_phase',
      domain: 'clock',
      action: 'end_phase',
      phase: '*',
      description:
        'End the current phase and advance the simulation clock; reflect=true requests a Reflection window. wake_in_days=1-30 requests a multi-day sleep (engine simulates skipped days); interrupt=critical|none controls early wake. Omitting wake_in_days keeps the single-phase advance; day-phase round budgets stay 10/10/10/0.',
      invoke: (state, args, context) => {
        const input =
          args !== null && typeof args === 'object'
            ? (args as Record<string, unknown>)
            : {};
        if (
          Object.hasOwn(input, 'reflect') &&
          typeof input['reflect'] !== 'boolean'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'reflect', expected: 'boolean' },
          };
        }
        const rawWake = input['wake_in_days'] ?? input['wakeInDays'];
        const rawInterrupt = input['interrupt'];
        if (
          rawWake !== undefined &&
          (typeof rawWake !== 'number' ||
            !Number.isSafeInteger(rawWake) ||
            rawWake < 1 ||
            rawWake > 30)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'wake_in_days', reason: 'must be an integer 1-30' },
          };
        }
        if (
          rawInterrupt !== undefined &&
          rawInterrupt !== 'critical' &&
          rawInterrupt !== 'none'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'interrupt',
              reason: "must be 'critical' or 'none'",
            },
          };
        }
        const wakeInDays = typeof rawWake === 'number' ? rawWake : undefined;
        const interrupt: 'critical' | 'none' =
          rawInterrupt === 'none' ? 'none' : 'critical';
        // Wake-trigger preview is computed from current public state only;
        // the dispatcher still advances the clock. Single-phase sleeps
        // (wake_in_days omitted) never wake early.
        const wakeAlerts =
          wakeInDays === undefined ? [] : criticalWakeAlerts(state);
        const wouldWakeNow =
          wakeInDays === undefined
            ? false
            : shouldWakeEarlyForAlerts(wakeAlerts, interrupt);
        return {
          state,
          code: 'OK',
          data: {
            phase: state.clock.phase,
            day: state.clock.day,
            ...(wakeInDays === undefined
              ? {}
              : {
                  sleep: {
                    days: wakeInDays,
                    interrupt,
                    wouldWakeNow,
                    wakeTriggers: wakeAlerts.map((alert) => ({
                      id: alert.id,
                      type: alert.type,
                      severity: alert.severity,
                    })),
                  },
                }),
            ...(state.clock.phase === 'morning'
              ? (() => {
                  const observation = buildObservation(state, {
                    ...(context?.catalog === undefined
                      ? {}
                      : { catalog: context.catalog }),
                    ...(context?.seed === undefined
                      ? {}
                      : { seed: context.seed }),
                  });
                  return observation.quietDayHint === undefined
                    ? {}
                    : { quiet_day_hint: observation.quietDayHint };
                })()
              : {}),
          },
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
      description:
        'Close the open Reflection window and return to the next morning. Reflection-only: outside reflection the dispatcher rejects this call with NOT_IN_REFLECTION. Use advance_one_day for a full-day advance, or end_phase for the next phase.',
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
