/** Agent tool for a consolidated daily work-window read. */

import type { FarmState } from '../../engine/state/types.ts';
import {
  assessWorkWindow,
  effectiveWorkWindowSmokeIndex,
  enableWorkWindows,
  lightningWindowProbabilityForDay,
  SMOKE_MARGINAL_INDEX,
  SMOKE_RESTRICT_INDEX,
  workWindowAlerts,
} from '../../engine/work-windows.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

// @lat: [[weather#Weather and climate#Work windows]]
/** Single entry point for the opt-in work-window domain. */
export const workWindowToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 108.0,
    tool: {
      name: 'manage_work_windows',
      domain: 'observe',
      action: 'manage_work_windows',
      phase: 'M/A/E',
      description:
        'Weather work windows: opt into smoke/lightning day flags, or read the consolidated spray, harvest and outdoor windows for a field.',
      invoke: (
        state: FarmState,
        args: unknown,
        context?: { readonly seed?: string },
      ): ToolInvocationResult => {
        const input = asRecord(args);
        const action = stringArgAny(input, 'action', 'verb');
        switch (action) {
          case 'enable':
            return {
              state: enableWorkWindows(state, context?.seed ?? 'farmbench'),
              code: 'OK' as const,
              data: { enabled: true },
            };
          case 'read': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const field =
              fieldId.length === 0
                ? undefined
                : state.fields.find((item) => item.id === fieldId);
            const windows = assessWorkWindow(
              state,
              field?.trafficable ?? true,
              { activeEvents: state.events, completedTick: state.clock.ticks },
            );
            return {
              state,
              code: 'OK' as const,
              data: {
                day: state.clock.day,
                fieldId: field?.id ?? null,
                smokeIndex: effectiveWorkWindowSmokeIndex(
                  state,
                  state.clock.ticks,
                ),
                smokeRestrictIndex: SMOKE_RESTRICT_INDEX,
                smokeMarginalIndex: SMOKE_MARGINAL_INDEX,
                lightningProbability: lightningWindowProbabilityForDay(
                  state.clock.day,
                ),
                restartDelayHours:
                  state.extendedSystems?.workWindow?.today?.restartDelayHours ??
                  0,
                smokeBasis:
                  state.extendedSystems?.workWindow === undefined
                    ? 'work-window seam not enabled'
                    : 'work-window seam',
                windows,
                alerts: workWindowAlerts(state).map((alert) => alert.id),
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
