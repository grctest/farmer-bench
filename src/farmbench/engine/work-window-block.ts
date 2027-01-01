/**
 * Field work-window refusal shared by field tools and contractor hires.
 * Purpose: one verdict (trafficability, active events, weather window) for any
 * tool that puts machinery on a field, so a paid contractor pass cannot enter
 * a field the farm's own tools would refuse.
 */

import { isEventActive } from './events.ts';
import { fieldWorkable } from './tile-drainage.ts';
import {
  assessWorkWindow,
  trafficabilityEnablingTool,
  WORK_WINDOW_CLOSED,
  workWindowGate,
} from './work-windows.ts';

/**
 * Closed work-window refusal for one field operation, or null when the window
 * is open. `trafficOverride` mirrors the harvest/spray override: a caller's
 * explicit acknowledgement makes the trafficability leg pass, never the
 * weather or event legs.
 */
export function workWindowBlock(
  state: Parameters<typeof assessWorkWindow>[0],
  fieldId: string,
  operation: 'spray' | 'harvest' | 'till',
  trafficOverride = false,
): { readonly code: string; readonly data: Record<string, unknown> } | null {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) return null;
  const trafficable =
    trafficOverride ||
    fieldWorkable(
      field,
      state.clock.day,
      isEventActive(state.events, 'flood', state.clock.ticks),
    );
  const windowOptions = {
    sprayTrafficable: trafficable,
    activeEvents: state.events,
    completedTick: state.clock.ticks,
    trafficEnablingTool: trafficabilityEnablingTool(field),
  };
  const windowOperation: 'spray' | 'harvest' | 'outdoor' =
    operation === 'till' ? 'outdoor' : operation;
  const verdict = assessWorkWindow(state, trafficable, windowOptions)[
    windowOperation
  ];
  if (verdict.status !== 'closed') return null;
  const gate = workWindowGate(
    state,
    windowOperation,
    trafficable,
    windowOptions,
  );
  return {
    code: 'PRECONDITION_FAILED',
    data: {
      fieldId,
      operation,
      code: WORK_WINDOW_CLOSED,
      reason: verdict.code,
      reasons: verdict.reasons,
      ...(verdict.blockingCause === undefined
        ? {}
        : { blockingCause: verdict.blockingCause }),
      enablingTool: verdict.enablingTool,
      day: gate.day,
      restartDelayHours: gate.restartDelayHours,
    },
  };
}
